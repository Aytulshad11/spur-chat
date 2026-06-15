import { AppError } from './AppError';

// Carries optional per-field error details from Zod's flatten() output,
// used by the error handler to include field context in logs.
export class ValidationError extends AppError {
  public readonly fields?: Record<string, string[]>;

  constructor(message: string, fields?: Record<string, string[]>) {
    super(message, 'VALIDATION_ERROR', 400);
    this.fields = fields;
  }
}
