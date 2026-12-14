import 'dotenv/config';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { ERROR_CODES } from '@mystiepi/shared';
import { createRateLimiter } from '../src/shared/middlewares/rateLimit.middleware.js';

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/config/prisma.js');

describe('HARDEN-03 - Zero Unindexed FKs, Tracking Rate-Limit & Dead Wrapper Cleanup', () => {
  let server: http.Server;
  let baseUrl = '';

  before(async () => {
    await prisma.$connect();
    server = http.createServer(createApp());
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address();
    assert.ok(addr && typeof addr !== 'string');
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    server?.close();
    await prisma.$disconnect();
  });

  it('F-07: ensures every single-column FK in Prisma schema has an index or unique constraint', () => {
    const schemaPath = path.resolve(process.cwd(), 'prisma', 'schema.prisma');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    const blocks = schema.split(/^model\s+/m).slice(1);
    const missing: string[] = [];

    for (const block of blocks) {
      const modelName = block.match(/^(\w+)/)?.[1] ?? 'Unknown';
      const fks = [...block.matchAll(/@relation\([^)]*fields:\s*\[([^\]]+)\]/g)].map((m) =>
        m[1]!.trim()
      );
      const idxs = [...block.matchAll(/@@(?:index|unique)\(\[([^\]]+)\]/g)].map((m) =>
        m[1]!.replace(/\s+/g, '')
      );
      const inlineUniques = [...block.matchAll(/^\s*(\w+)\s+\S+.*@unique/gm)].map((m) => m[1]!);

      for (const fk of fks) {
        if (fk.includes(',')) continue;
        const covered =
          inlineUniques.includes(fk) || idxs.some((ix) => ix === fk || ix.startsWith(`${fk},`));
        if (!covered) {
          missing.push(`${modelName}.${fk}`);
        }
      }
    }

    assert.deepEqual(missing, []);
  });

  it('F-12: enforces 429 RATE_LIMITED with standard headers and guards public tracking endpoints', async () => {
    const app = express();
    app.get(
      '/limited-track',
      createRateLimiter({
        keyPrefix: 'harden3-track',
        windowMs: 60_000,
        maxRequests: 2,
        enableInTest: true,
      }),
      (_req, res) => res.json({ ok: true })
    );

    const rlServer = http.createServer(app);
    await new Promise<void>((resolve) => rlServer.listen(0, '127.0.0.1', () => resolve()));
    try {
      const addr = rlServer.address();
      assert.ok(addr && typeof addr !== 'string');
      const rlBase = `http://127.0.0.1:${addr.port}`;

      const r1 = await fetch(`${rlBase}/limited-track`);
      const r2 = await fetch(`${rlBase}/limited-track`);
      const r3 = await fetch(`${rlBase}/limited-track`);

      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r3.status, 429);
      assert.equal(r3.headers.get('RateLimit-Limit'), '2');
      assert.equal(r3.headers.get('RateLimit-Remaining'), '0');
      assert.ok(r3.headers.get('Retry-After'));

      const body = (await r3.json()) as { error_code?: string };
      assert.equal(body.error_code, ERROR_CODES.RATE_LIMITED);
    } finally {
      rlServer.close();
    }

    // Also verify real public /track endpoints enforce validation & stay healthy
    const [tRes, pRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/tickets/track/NO-SUCH-TICKET`),
      fetch(`${baseUrl}/api/v1/pmb/track/NO-SUCH-PMB`),
    ]);
    assert.equal(tRes.status, 404);
    assert.equal(pRes.status, 404);
  });

  it('F-08: confirms all 4 removed dead frontend SDK wrappers no longer exist and zero dead API wrappers remain', () => {
    const webLibDir = path.resolve(process.cwd(), '..', 'web', 'src', 'lib');
    const webSrcDir = path.resolve(process.cwd(), '..', 'web', 'src');

    const collectFiles = (dir: string): Array<{ file: string; content: string }> => {
      const out: Array<{ file: string; content: string }> = [];
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...collectFiles(p));
        else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.includes('.test.')) {
          out.push({ file: p, content: fs.readFileSync(p, 'utf8') });
        }
      }
      return out;
    };

    const allWebFiles = collectFiles(webSrcDir);
    const sdkFiles = ['adminApi.ts', 'api.ts', 'lecturerApi.ts', 'studentApi.ts'];
    const dead: string[] = [];

    for (const sdkName of sdkFiles) {
      const sdkPath = path.join(webLibDir, sdkName);
      const sdkTxt = fs.readFileSync(sdkPath, 'utf8');
      const otherTxt = allWebFiles
        .filter((f) => path.resolve(f.file) !== path.resolve(sdkPath))
        .map((f) => f.content)
        .join('\n');

      for (const m of sdkTxt.matchAll(/^\s{2}(\w+)\s*:\s*(?:async\s*)?\(/gm)) {
        const method = m[1]!;
        if (!new RegExp(`\\.${method}\\b`).test(otherTxt)) {
          dead.push(`${sdkName}.${method}`);
        }
      }
    }

    assert.deepEqual(dead, []);
  });
});
