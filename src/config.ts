import 'dotenv/config';
import { z } from 'zod';
import { APP_TIME_ZONE } from './lib/months.js';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  TZ: z.literal(APP_TIME_ZONE).default(APP_TIME_ZONE),
});

const env = envSchema.parse(process.env);
process.env.TZ = APP_TIME_ZONE;

export const config = {
  databaseUrl: env.DATABASE_URL,
  host: env.HOST,
  port: env.PORT,
  logLevel: env.LOG_LEVEL,
  nodeEnv: env.NODE_ENV,
  timeZone: APP_TIME_ZONE,
} as const;
