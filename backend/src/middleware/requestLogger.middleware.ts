import { type Request, type Response, type NextFunction, type RequestHandler } from 'express';
import { logger } from '@/utils/logger';

// ─────────────────────────────────────────────────────────────────────────────
// Request logger middleware.
//
// Logs two events per request:
//   1. On request arrival:  method, url, ip, correlationId
//   2. On response finish:  same fields + statusCode, durationMs
//
// Uses res.on('finish') rather than res.on('close') so the log fires after
// headers are flushed, giving an accurate status code even for error responses.
//
// Must run after correlationId middleware — req.correlationId must exist.
// ─────────────────────────────────────────────────────────────────────────────

export const requestLoggerMiddleware: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const startMs = Date.now();

  logger.info(
    {
      correlationId: req.correlationId,
      method: req.method,
      url: req.url,
      ip: req.ip,
    },
    'request received',
  );

  res.on('finish', () => {
    logger.info(
      {
        correlationId: req.correlationId,
        method: req.method,
        url: req.url,
        statusCode: res.statusCode,
        durationMs: Date.now() - startMs,
      },
      'request completed',
    );
  });

  next();
};
