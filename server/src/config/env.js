import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env reliably even if started from the repository root.
// Real environment variables (e.g. Render dashboard) always take precedence.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: isTest
    ? z.string().optional().default('')
    : z.string().min(1, 'MONGODB_URI is required in environment variables'),
  JWT_SECRET: isTest
    ? z.string().min(16).optional().default('test-only-jwt-secret-key-min-32-chars')
    : z.string().min(16, 'JWT_SECRET must be at least 16 characters long'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().max(20).default(2),
});

let cachedEnv = null;

export function loadEnv() {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}\n\nCheck server/.env.example for required variables.`);
  }

  cachedEnv = {
    ...parsed.data,
    allowedOrigins: parsed.data.CLIENT_URL.split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    maxUploadBytes: Math.floor(parsed.data.MAX_UPLOAD_SIZE_MB * 1024 * 1024),
  };

  return cachedEnv;
}

export function getEnv() {
  return loadEnv();
}
