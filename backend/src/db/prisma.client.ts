import { PrismaClient } from '@prisma/client';

// ─────────────────────────────────────────────────────────────────────────────
// Prisma client singleton.
//
// The global guard prevents multiple PrismaClient instances from being created
// during development hot-reloads. Without it, each file-change restart would
// open a new connection pool without closing the previous one, exhausting
// the database's connection limit.
//
// In production this guard is a no-op (process never hot-reloads).
// ─────────────────────────────────────────────────────────────────────────────

type GlobalWithPrisma = typeof globalThis & {
  __prisma?: PrismaClient;
};

const globalWithPrisma = globalThis as GlobalWithPrisma;

const createClient = (): PrismaClient =>
  new PrismaClient({
    log: process.env['NODE_ENV'] === 'development' ? ['warn', 'error'] : ['error'],
  });

export const prisma: PrismaClient = globalWithPrisma.__prisma ?? createClient();

if (process.env['NODE_ENV'] !== 'production') {
  globalWithPrisma.__prisma = prisma;
}
