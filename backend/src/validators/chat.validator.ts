import { z } from 'zod';

// ─────────────────────────────────────────────────────────────────────────────
// Zod schemas for the chat API endpoints.
//
// Amendment 2 applied: session ID validation uses z.string().cuid() — Zod
// owns the cuid format definition. Hand-rolling a regex would duplicate logic
// that Zod already encodes and tests.
//
// .trim() is applied to the message field as a belt-and-suspenders measure.
// The sanitize middleware already trims all body strings before this schema
// runs. Adding .trim() here ensures the schema is self-consistent when used
// directly (e.g. in unit tests) without the middleware stack.
// ─────────────────────────────────────────────────────────────────────────────

export const SendMessageSchema = z
  .object({
    message: z
      .string({ required_error: 'message is required' })
      .trim()
      .min(1, 'Message cannot be empty')
      .max(2000, 'Message exceeds the 2000 character limit'),
    sessionId: z
      .string()
      .cuid({ message: 'Invalid session ID' })
      .optional(),
  })
  .strict(); // reject unknown fields at the top level

export const SessionIdParamSchema = z
  .object({
    sessionId: z.string().cuid({ message: 'Invalid session ID' }),
  })
  .strict();

// Inferred types are re-exported so callers use the same shape
// as what the validated request body will actually contain.
export type SendMessageInput = z.infer<typeof SendMessageSchema>;
export type SessionIdParamInput = z.infer<typeof SessionIdParamSchema>;
