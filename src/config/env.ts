import 'server-only';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),
  GEMINI_API_KEY: z.string().default(''),
  GEMINI_DETECT_MODEL: z.string().min(1).default('gemini-3.5-flash-lite'),
  GEMINI_HUMANIZE_MODEL: z.string().min(1).default('gemini-3.8-flash'),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
});

const parsed = envSchema.safeParse({
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_DETECT_MODEL: process.env.GEMINI_DETECT_MODEL,
  GEMINI_HUMANIZE_MODEL: process.env.GEMINI_HUMANIZE_MODEL,
  NODE_ENV: process.env.NODE_ENV,
});

if (!parsed.success) {
  console.error(
    'Invalid environment variables:',
    parsed.error.flatten().fieldErrors,
  );
  throw new Error('Invalid environment variables');
}

export const env = parsed.data;
export type Env = z.infer<typeof envSchema>;
