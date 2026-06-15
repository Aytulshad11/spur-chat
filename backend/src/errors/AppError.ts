// ─────────────────────────────────────────────────────────────────────────────
// Base application error.
//
// All domain-specific errors extend this class. The global error handler uses
// `instanceof AppError` to distinguish expected, operational failures (rate
// limits, not-found, validation) from genuine programming bugs.
//
// isOperational = true  → log at warn, return code + message to client
// isOperational = false → log at error with stack, return INTERNAL_ERROR
// ─────────────────────────────────────────────────────────────────────────────

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    code: string,
    statusCode: number,
    isOperational = true,
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    // Maintain correct prototype chain when transpiled to ES5
    Object.setPrototypeOf(this, new.target.prototype);

    // Capture a clean stack trace pointing to the throw site, not this constructor
    Error.captureStackTrace(this, this.constructor);
  }
}
