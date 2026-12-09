import mongoose from 'mongoose';
import { env } from './env';

let memoryServer: { stop: () => Promise<boolean | void>; getUri: () => string } | null = null;

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  let uri = env.MONGODB_URI;

  if (env.isTest || env.USE_IN_MEMORY_DB || !uri) {
    if (env.isProd) {
      throw new Error('MONGODB_URI is required in production');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const server = await MongoMemoryServer.create();
    memoryServer = server;
    uri = server.getUri();
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    autoIndex: !env.isProd,
  });
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
