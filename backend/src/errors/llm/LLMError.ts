import { AppError } from '../AppError';

// Base class for all LLM provider errors.
// Concrete subclasses map specific OpenAI failure modes to HTTP codes and
// error codes that the client can act on (retry, display, log).
export class LLMError extends AppError {
  constructor(message: string, code: string, statusCode: number) {
    super(message, code, statusCode);
  }
}
