import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// Raw environment schema.
//
// This module is evaluated once at process startup, after dotenv/config has
// loaded .env into process.env. If any required variable is absent or invalid,
// we log the specific failures and exit immediately — a missing API key or
// database URL must never silently produce a degraded runtime.
// ─────────────────────────────────────────────────────────────────────────────

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  // OpenAI
  OPENAI_API_KEY: z.string().min(1, 'OPENAI_API_KEY is required'),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  OPENAI_MAX_TOKENS: z.coerce.number().int().positive().default(512),
  OPENAI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.7),
  OPENAI_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),

  // LLM context
  LLM_CONTEXT_MESSAGES: z.coerce.number().int().positive().default(20),

  // Rate limiting — applied to POST /api/v1/chat per IP
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),

  // Security
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
});

export type Env = z.infer<typeof envSchema>;

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('[config] Invalid environment variables:');
  for (const [field, errors] of Object.entries(result.error.flatten().fieldErrors)) {
    console.error(`  ${field}: ${(errors as string[]).join(', ')}`);
  }
  process.exit(1);
}

export const env: Env = result.data;
