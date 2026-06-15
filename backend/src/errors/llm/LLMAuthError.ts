import { LLMError } from './LLMError';

// OpenAI HTTP 401. Surfaced as 502 — the client made a valid request;
// the misconfiguration is on the server side (bad/missing API key).
export class LLMAuthError extends LLMError {
  constructor(message = 'AI service authentication failed. Please contact support.') {
    super(message, 'LLM_AUTH_ERROR', 502);
  }
}
