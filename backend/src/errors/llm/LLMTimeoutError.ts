import { LLMError } from './LLMError';

// AbortController signal fired after OPENAI_TIMEOUT_MS (default 30s).
// 504 Gateway Timeout — the upstream provider did not respond in time.
export class LLMTimeoutError extends LLMError {
  constructor(message = 'The AI service did not respond in time. Please try again.') {
    super(message, 'LLM_TIMEOUT', 504);
  }
}
