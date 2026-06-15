import { type Request, type Response, type NextFunction, type RequestHandler } from 'express';
import { type ZodSchema } from 'zod';
import { ValidationError } from '@/errors/ValidationError';

// ─────────────────────────────────────────────────────────────────────────────
// Validation middleware factory.
//
// Returns a RequestHandler that runs a Zod schema against req.body or
// req.params. On failure, calls next(ValidationError) with flattened field
// errors — the global error handler converts this to a 400 response.
// On success, the validated and transformed data (e.g. trimmed strings from
// z.string().trim()) replaces the original so downstream code trusts it.
//
// Usage:
//   router.post('/', validate(SendMessageSchema), controller.sendMessage)
//   router.get('/:sessionId', validate(SessionIdParamSchema, 'params'), ...)
//
// Amendment: sessionId validated with z.string().cuid() in Phase 3 validators,
// not with a hand-rolled regex — Zod owns the cuid format definition.
// ─────────────────────────────────────────────────────────────────────────────

type ValidationTarget = 'body' | 'params';

export const validate = (
  schema: ZodSchema,
  target: ValidationTarget = 'body',
): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors as Record<string, string[]>;
      // Surface the first field-level message as the top-level error message;
      // field details are preserved in ValidationError.fields for logging.
      const firstMessage = Object.values(fieldErrors)[0]?.[0] ?? 'Validation failed';
      next(new ValidationError(firstMessage, fieldErrors));
      return;
    }

    // Replace with validated + transformed data.
    if (target === 'body') {
      req.body = result.data;
    } else {
      // Merge validated params — Zod strips unknown keys so this is equivalent
      // to replacing the object without re-assigning the ParamsDictionary ref.
      Object.assign(req.params, result.data as Record<string, string>);
    }

    next();
  };
