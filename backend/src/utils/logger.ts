import pino, { type LoggerOptions } from 'pino';
import { env } from '@/config/env';

// ─────────────────────────────────────────────────────────────────────────────
// Structured logger.
//
// Development: pino-pretty formats output for human readability.
// Production:  raw JSON — suitable for log aggregation (Datadog, CloudWatch).
//
// Usage:
//   logger.info({ correlationId, durationMs }, 'request completed')
//   logger.error({ err, correlationId }, 'unhandled error')
// ─────────────────────────────────────────────────────────────────────────────

const isDev = env.NODE_ENV !== 'production';

const options: LoggerOptions = {
  level: isDev ? 'debug' : 'info',
};

if (isDev) {
  options.transport = {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'SYS:HH:MM:ss',
      ignore: 'pid,hostname',
      messageFormat: '{msg}',
    },
  };
}

export const logger = pino(options);
