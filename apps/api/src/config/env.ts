import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:8081,http://localhost:19006'),
  MONGODB_URI: z.string().optional(),
  USE_IN_MEMORY_DB: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  REDIS_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('vybe_dev_access_secret_change_in_production_32chars'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('vybe_dev_refresh_secret_change_in_production_32chars'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
  ENABLE_DEV_OTP: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  APPLE_BUNDLE_ID: z.string().default('com.vybe.app'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment variables');
}

export const env = {
  ...parsed.data,
  get isProd() {
    return (process.env.NODE_ENV || parsed.data.NODE_ENV) === 'production';
  },
  get isTest() {
    return (process.env.NODE_ENV || parsed.data.NODE_ENV) === 'test';
  },
  get shouldExposeDevOtp() {
    const nodeEnv = process.env.NODE_ENV || parsed.data.NODE_ENV;
    return nodeEnv !== 'production' && (parsed.data.ENABLE_DEV_OTP || nodeEnv === 'test');
  },
};
