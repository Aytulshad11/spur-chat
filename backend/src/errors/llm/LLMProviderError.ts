import { LLMError } from './LLMError';

// OpenAI 5xx or any unexpected error from the provider SDK.
// 502 Bad Gateway — the upstream provider returned an error response.
export class LLMProviderError extends LLMError {
  constructor(message = 'The AI service is temporarily unavailable. Please try again.') {
    super(message, 'LLM_PROVIDER_ERROR', 502);
  }
}
