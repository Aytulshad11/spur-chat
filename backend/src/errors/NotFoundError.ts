import { AppError } from './AppError';

// The code is caller-supplied so the same class covers any not-found case
// without hard-wiring a domain concept (e.g. CONVERSATION_NOT_FOUND) into
// shared infrastructure. Usage:
//   throw new NotFoundError('Conversation not found', 'CONVERSATION_NOT_FOUND')
export class NotFoundError extends AppError {
  constructor(message: string, code: string) {
    super(message, code, 404);
  }
}
