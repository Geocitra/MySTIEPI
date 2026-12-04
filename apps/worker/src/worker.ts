import 'dotenv/config';
import { prisma } from '@mystiepi/api/prisma';
import { autoSubmitExpiredAttempts } from '@mystiepi/api/exam-service';
import { autoMarkAlphaForExpiredSessions } from '@mystiepi/api/learning-service';

const POLL_INTERVAL_MS = 60_000;
let isProcessing = false;

export async function runWorkerTick(): Promise<number> {
  if (isProcessing) return 0;
  isProcessing = true;
  try {
    const [examCount, alphaCount] = await Promise.all([
      autoSubmitExpiredAttempts(),
      autoMarkAlphaForExpiredSessions(),
    ]);
    if (examCount > 0) {
      console.log(`⏱️ [Worker] Auto-submitted ${examCount} expired exam attempt(s).`);
    }
    if (alphaCount > 0) {
      console.log(`📋 [Worker] Auto-marked ${alphaCount} alpha attendance record(s).`);
    }
    return examCount + alphaCount;
  } finally {
    isProcessing = false;
  }
}

async function bootstrap() {
  await prisma.$connect();
  console.log('🛠️ MySTIEPI Background Worker aktif (interval: 60s)');

  await runWorkerTick();
  const timer = setInterval(() => {
    void runWorkerTick().catch((err) => {
      console.error('❌ [Worker] Error pada tick:', err);
    });
  }, POLL_INTERVAL_MS);

  const shutdown = async () => {
    console.log('Mematikan MySTIEPI Background Worker...');
    clearInterval(timer);
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

const isDirectRun = process.argv[1]?.endsWith('worker.ts') || process.argv[1]?.endsWith('worker.js');
if (isDirectRun) {
  bootstrap().catch((err) => {
    console.error('❌ Gagal menjalankan worker:', err);
    process.exit(1);
  });
}
