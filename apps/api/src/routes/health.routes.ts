import { Router } from 'express';
import mongoose from 'mongoose';
import { sendSuccess } from '../utils/response';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  return sendSuccess(res, {
    service: 'vybe-api',
    status: dbReady ? 'healthy' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});
