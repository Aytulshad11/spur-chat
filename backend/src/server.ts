// ─────────────────────────────────────────────────────────────────────────────
// IMPORTANT: dotenv/config MUST be the first import in this file.
//
// In CommonJS, require() calls execute in source order. This import loads
// .env into process.env before any other module is evaluated. Any transitive
// import of src/config/env.ts will therefore see the populated environment.
// ─────────────────────────────────────────────────────────────────────────────
import 'dotenv/config';

import { type Server } from 'http';
import { createApp } from '@/app';
import { config } from '@/config';
import { prisma } from '@/db/prisma.client';
import { logger } from '@/utils/logger';

const start = async (): Promise<void> => {
  // Fail fast if the database is unreachable.
  // Prisma connects lazily on first query — explicit connect surfaces the error
  // at startup rather than on the first user request.
  await prisma.$connect();
  logger.info('Database connected');

  const app = createApp();

  const server: Server = app.listen(config.server.port, () => {
    logger.info(
      { port: config.server.port, env: config.server.nodeEnv },
      'Server started',
    );
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, 'Shutdown signal received');
    server.close(async () => {
      await prisma.$disconnect();
      logger.info('Server closed — process exiting');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
};

start().catch((err: unknown) => {
  // Use console.error here — logger may not be initialised if config failed.
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
