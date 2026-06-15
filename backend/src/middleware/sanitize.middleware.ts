import { type Request, type Response, type NextFunction, type RequestHandler } from 'express';

// ─────────────────────────────────────────────────────────────────────────────
// Input sanitization middleware.
//
// Responsibility: trim leading/trailing whitespace from all string values in
// req.body before the Zod validator runs. This prevents a message like
// "  hello  " from being stored with surrounding whitespace, and ensures
// Zod's min(1) check correctly rejects "   " (which trims to "").
//
// What this middleware intentionally does NOT do:
//   - Reject strings based on content (e.g. <script> patterns)
//   - HTML-encode or escape characters
//   - Strip tags or markdown
//
// Rationale: React escapes rendered output by default — stored XSS is not a
// real threat in a single-user chat where the sender is also the only reader.
// Content-based rejection at this layer is policy, not security; it belongs
// in the validator (Zod) with a clear error message, not silently in a
// sanitizer. The Zod schema is the right place to express content constraints.
// ─────────────────────────────────────────────────────────────────────────────

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonObject | JsonArray;
type JsonObject = { [key: string]: JsonValue };
type JsonArray = JsonValue[];

const trimStrings = (value: JsonValue): JsonValue => {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (Array.isArray(value)) {
    return value.map(trimStrings);
  }
  if (value !== null && typeof value === 'object') {
    const trimmed: JsonObject = {};
    for (const [key, val] of Object.entries(value)) {
      trimmed[key] = trimStrings(val);
    }
    return trimmed;
  }
  return value;
};

export const sanitizeMiddleware: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (req.body !== null && req.body !== undefined && typeof req.body === 'object') {
    req.body = trimStrings(req.body as JsonValue);
  }
  next();
};
