import http from 'node:http';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { createApp } from './app.js';
import { logEvent } from './shared/utils/logger.js';
import { initSocketServer } from './sockets/socket.server.js';

async function bootstrap() {
  await prisma.$connect();

  const app = createApp();
  const server = http.createServer(app);
  const io = initSocketServer(server);

  server.listen(env.PORT, () => {
    logEvent('info', 'api', 'server_listening', {
      port: env.PORT,
      env: env.NODE_ENV,
      storageProvider: env.STORAGE_PROVIDER,
    });
  });

  const shutdown = async () => {
    logEvent('info', 'api', 'server_stopping');
    io.close();
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  logEvent('error', 'api', 'bootstrap_failed', {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
