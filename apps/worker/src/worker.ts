import 'dotenv/config';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '@mystiepi/api/prisma';
import {
  autoMarkAlphaForExpiredSessions,
  autoSubmitExpiredAttempts,
  expireOverdueTransactions,
  logEvent,
  pruneExpiredRefreshTokens,
  pruneOrphanStorageFiles,
} from '@mystiepi/api/worker-jobs';

const POLL_INTERVAL_MS = 60_000;
const HEARTBEAT_PATH =
  process.env.WORKER_HEARTBEAT_FILE || path.join(os.tmpdir(), 'mystiepi-worker-heartbeat');
let isProcessing = false;

export interface WorkerTickResult {
  totalProcessed: number;
  jobs: Record<string, number | 'error'>;
}

async function writeHeartbeat(): Promise<void> {
  try {
    await fs.writeFile(HEARTBEAT_PATH, new Date().toISOString(), 'utf8');
  } catch {
    // Heartbeat write should never abort worker tick
  }
}

export async function runWorkerTick(): Promise<number> {
  const detail = await runWorkerTickDetailed();
  return detail.totalProcessed;
}

export async function runWorkerTickDetailed(): Promise<WorkerTickResult> {
  if (isProcessing) {
    return { totalProcessed: 0, jobs: {} };
  }
  isProcessing = true;
  const jobs: Record<string, number | 'error'> = {};
  let totalProcessed = 0;

  try {
    const definitions: Array<{ name: string; run: () => Promise<number> }> = [
      { name: 'autoSubmitExpiredAttempts', run: () => autoSubmitExpiredAttempts() },
      { name: 'autoMarkAlphaForExpiredSessions', run: () => autoMarkAlphaForExpiredSessions() },
      { name: 'expireOverdueTransactions', run: () => expireOverdueTransactions() },
      { name: 'pruneExpiredRefreshTokens', run: () => pruneExpiredRefreshTokens() },
      { name: 'pruneOrphanStorageFiles', run: () => pruneOrphanStorageFiles() },
    ];

    const settled = await Promise.allSettled(definitions.map((d) => d.run()));
    settled.forEach((outcome, index) => {
      const jobName = definitions[index]!.name;
      if (outcome.status === 'fulfilled') {
        jobs[jobName] = outcome.value;
        totalProcessed += outcome.value;
      } else {
        jobs[jobName] = 'error';
        logEvent('error', 'worker', 'job_failed', {
          job: jobName,
          error: outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason),
        });
      }
    });

    if (totalProcessed > 0) {
      logEvent('info', 'worker', 'tick_processed', { totalProcessed, jobs });
    }
    await writeHeartbeat();
    return { totalProcessed, jobs };
  } finally {
    isProcessing = false;
  }
}

async function startWorker(): Promise<void> {
  logEvent('info', 'worker', 'worker_started', {
    pollIntervalMs: POLL_INTERVAL_MS,
    heartbeatPath: HEARTBEAT_PATH,
  });
  await runWorkerTick();

  const timer = setInterval(() => {
    void runWorkerTick();
  }, POLL_INTERVAL_MS);

  const shutdown = async (signal: string) => {
    logEvent('info', 'worker', 'worker_stopping', { signal });
    clearInterval(timer);
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

const isDirectEntry =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectEntry && process.env.NODE_ENV !== 'test') {
  void startWorker();
}
