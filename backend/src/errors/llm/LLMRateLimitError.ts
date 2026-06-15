import { LLMError } from './LLMError';

// OpenAI HTTP 429. Returned as 429 to the client so the UI can show a
// "try again in a moment" message rather than a generic failure.
export class LLMRateLimitError extends LLMError {
  constructor(message = 'The AI service is busy. Please try again in a moment.') {
    super(message, 'LLM_RATE_LIMIT', 429);
  }
}
