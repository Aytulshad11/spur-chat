import { type Request, type Response, type NextFunction, type RequestHandler } from 'express';
import { randomUUID } from 'crypto';

// ─────────────────────────────────────────────────────────────────────────────
// Correlation ID middleware.
//
// Reads X-Request-ID from incoming headers. If present and valid, reuses it
// (supports distributed tracing where a caller stamps the request). Otherwise
// generates a new UUID.
//
// Validation prevents log injection: an attacker could craft a header like
//   X-Request-ID: foo\n[ERROR] fake log entry
// Accepting only alphanumeric + hyphens (max 64 chars) neutralises this.
//
// The ID is attached to req.correlationId (typed via src/types/express.d.ts)
// and echoed back in the response header so clients can correlate requests
// with server log entries.
// ─────────────────────────────────────────────────────────────────────────────

const HEADER = 'x-request-id';
const SAFE_ID = /^[a-zA-Z0-9-]{1,64}$/;

export const correlationIdMiddleware: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  const incoming = req.headers[HEADER];
  const raw = Array.isArray(incoming) ? incoming[0] : incoming;

  const correlationId =
    typeof raw === 'string' && SAFE_ID.test(raw) ? raw : randomUUID();

  req.correlationId = correlationId;
  res.setHeader(HEADER, correlationId);

  next();
};
