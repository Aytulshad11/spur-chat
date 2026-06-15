// Augments the open Express.Request interface that @types/express-serve-static-core
// explicitly exposes for application-specific declaration merging:
//
//   declare global {
//     namespace Express {
//       interface Request {}   ← intentionally open for exactly this pattern
//     }
//   }
//
// The concrete express.Request type (in express-serve-static-core) extends
// Express.Request, so any property added here becomes available on every
// Express Request without touching the library types.
//
// `export {}` is required to make this file a TypeScript *module* (not a script).
// Without it `declare global` is a top-level declaration and the augmentation
// is interpreted as a replacement ambient module, stripping all real Express types.

export {};

declare global {
  namespace Express {
    interface Request {
      // Attached by correlationId.middleware before any route handler runs.
      correlationId: string;
    }
  }
}
