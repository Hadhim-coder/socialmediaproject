import http from 'http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { disconnectCache, getCacheClient } from './config/redis';
import { attachSocketServer } from './realtime/socket';
import { seedDemoData } from './seed/demoData';

async function bootstrap() {
  await connectDatabase();
  await getCacheClient();

  if (!env.isProd) {
    const summary = await seedDemoData();
    console.info('VYBE demo data ready:', summary);
  }

  const app = createApp();
  const httpServer = http.createServer(app);
  attachSocketServer(httpServer);

  httpServer.listen(env.PORT, () => {
    console.info(`VYBE API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    console.info(`${signal} received, shutting down VYBE API...`);
    httpServer.close(async () => {
      await disconnectCache();
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  console.error('Failed to start VYBE API:', error);
  process.exit(1);
});
