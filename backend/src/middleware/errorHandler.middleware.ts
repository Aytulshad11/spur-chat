import { type Request, type Response, type NextFunction } from 'express';
import { AppError } from '@/errors/AppError';
import { ValidationError } from '@/errors/ValidationError';
import { logger } from '@/utils/logger';
import { apiResponse } from '@/utils/apiResponse';

// ─────────────────────────────────────────────────────────────────────────────
// Global error handler.
//
// Must be registered as the LAST middleware in app.ts with exactly 4 parameters
// — Express identifies error handlers by arity, not by convention.
//
// Decision tree:
//   ValidationError   → warn log with field details → 400 VALIDATION_ERROR
//   AppError (oper.)  → warn log                    → mapped code + statusCode
//   anything else     → error log with full stack   → 500 INTERNAL_ERROR
//
// Stack traces never reach the client — only the logs.
// ─────────────────────────────────────────────────────────────────────────────

export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  // _next is required for Express to recognise this as an error handler.
  // Removing it silently demotes the function to a regular middleware.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void => {
  if (err instanceof ValidationError) {
    logger.warn(
      {
        correlationId: req.correlationId,
        errorCode: err.code,
        fields: err.fields,
      },
      err.message,
    );
    apiResponse.error(res, err.code, err.message, err.statusCode);
    return;
  }

  if (err instanceof AppError && err.isOperational) {
    logger.warn(
      {
        correlationId: req.correlationId,
        errorCode: err.code,
      },
      err.message,
    );
    apiResponse.error(res, err.code, err.message, err.statusCode);
    return;
  }

  // Unknown error — programming bug or unhandled rejection.
  // Log everything; tell the client nothing useful.
  logger.error(
    {
      correlationId: req.correlationId,
      err,
    },
    'Unhandled error',
  );
  apiResponse.error(res, 'INTERNAL_ERROR', 'An unexpected error occurred.', 500);
};
