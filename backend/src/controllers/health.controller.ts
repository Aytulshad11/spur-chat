import { type Request, type Response, type NextFunction } from 'express';
import { prisma } from '@/db/prisma.client';
import { apiResponse } from '@/utils/apiResponse';

// ─────────────────────────────────────────────────────────────────────────────
// Health controller.
//
// Executes a cheap DB ping (SELECT 1) so a degraded database connection is
// surfaced here rather than silently failing on the first user request.
// Uptime is reported in seconds for operational dashboards.
// ─────────────────────────────────────────────────────────────────────────────

export class HealthController {
  async check(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await prisma.$queryRaw`SELECT 1`;

      apiResponse.success(res, {
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        db: 'ok',
      });
    } catch (err) {
      next(err);
    }
  }
}
