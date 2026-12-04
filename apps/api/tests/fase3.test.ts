import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  AiStudyQuerySchema,
  ERROR_CODES,
  SendChatMessageSchema,
} from '@mystiepi/shared';
import { createApp } from '../src/app.js';
import { buildPrivateRoomKey } from '../src/modules/communication/communication.service.js';
import { extractBearerToken, initSocketServer } from '../src/sockets/socket.server.js';

describe('Fase 3 - Communication & AI Contracts', () => {
  it('rejects SendChatMessageSchema when both message and attachment_url are empty', () => {
    const bad = SendChatMessageSchema.safeParse({});
    assert.equal(bad.success, false);

    const okText = SendChatMessageSchema.safeParse({ message: 'Halo dosen' });
    assert.equal(okText.success, true);

    const okAttachment = SendChatMessageSchema.safeParse({
      attachment_url: '/storage/slide.pdf',
    });
    assert.equal(okAttachment.success, true);
  });

  it('validates AiStudyQuerySchema', () => {
    const ok = AiStudyQuerySchema.safeParse({
      kelas_id: '550e8400-e29b-41d4-a716-446655440000',
      prompt: 'Jelaskan rasio LDR perbankan syariah',
    });
    assert.equal(ok.success, true);
  });

  it('builds symmetric private room keys regardless of user ID order', () => {
    const a = '11111111-1111-1111-1111-111111111111';
    const b = '22222222-2222-2222-2222-222222222222';
    assert.equal(buildPrivateRoomKey(a, b), buildPrivateRoomKey(b, a));
  });

  it('extracts bearer token cleanly', () => {
    assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
    assert.equal(extractBearerToken('rawtoken'), 'rawtoken');
    assert.equal(extractBearerToken(undefined), null);
  });
});

describe('Fase 3 - Route & Socket Security', () => {
  it('blocks unauthenticated access to communication, live-sessions, and AI routes', async () => {
    const app = createApp();
    const server = http.createServer(app);
    const io = initSocketServer(server);

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = server.address();
      assert.ok(addr && typeof addr !== 'string');
      const base = `http://127.0.0.1:${addr.port}`;

      const commRes = await fetch(
        `${base}/api/v1/communication/private/550e8400-e29b-41d4-a716-446655440000`
      );
      assert.equal(commRes.status, 401);

      const liveRes = await fetch(
        `${base}/api/v1/live-sessions/550e8400-e29b-41d4-a716-446655440000/join`,
        { method: 'POST' }
      );
      assert.equal(liveRes.status, 401);

      const aiRes = await fetch(`${base}/api/v1/ai/study-assistant`, { method: 'POST' });
      assert.equal(aiRes.status, 401);
      const aiBody = (await aiRes.json()) as { error_code: string };
      assert.equal(aiBody.error_code, ERROR_CODES.UNAUTHORIZED);
    } finally {
      io.close();
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  });
});
