import http from 'node:http';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { createApp } from './app.js';
import { initSocketServer } from './sockets/socket.server.js';

async function bootstrap() {
  await prisma.$connect();

  const app = createApp();
  const server = http.createServer(app);
  const io = initSocketServer(server);

  server.listen(env.PORT, () => {
    console.log(`🚀 MySTIEPI API berjalan di http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async () => {
    console.log('Mematikan server MySTIEPI API...');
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
  console.error('❌ Gagal menjalankan MySTIEPI API:', err);
  process.exit(1);
});
