import { env } from './env';

// ─────────────────────────────────────────────────────────────────────────────
// Typed application configuration.
//
// The rest of the application imports `config` from this module — never
// `process.env` directly. This keeps the env → domain mapping in one place
// and makes the shape of each concern explicit.
// ─────────────────────────────────────────────────────────────────────────────

export interface ServerConfig {
  port: number;
  nodeEnv: string;
  isDev: boolean;
  frontendOrigin: string;
}

export interface DatabaseConfig {
  url: string;
}

export interface LLMConfig {
  apiKey: string;
  model: string;
  maxTokens: number;
  temperature: number;
  timeoutMs: number;
  contextMessages: number;
}

export interface RateConfig {
  windowMs: number;
  max: number;
}

export interface AppConfig {
  server: ServerConfig;
  database: DatabaseConfig;
  llm: LLMConfig;
  rate: RateConfig;
}

export const config: AppConfig = {
  server: {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    isDev: env.NODE_ENV !== 'production',
    frontendOrigin: env.FRONTEND_ORIGIN,
  },
  database: {
    url: env.DATABASE_URL,
  },
  llm: {
    apiKey: env.OPENAI_API_KEY,
    model: env.OPENAI_MODEL,
    maxTokens: env.OPENAI_MAX_TOKENS,
    temperature: env.OPENAI_TEMPERATURE,
    timeoutMs: env.OPENAI_TIMEOUT_MS,
    contextMessages: env.LLM_CONTEXT_MESSAGES,
  },
  rate: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
  },
};
