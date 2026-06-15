import OpenAI from 'openai';
import {
  LLMAuthError,
  LLMProviderError,
  LLMRateLimitError,
  LLMTimeoutError,
} from '@/errors';
import type { ILLMProvider, LLMMessage, LLMResponse } from './interfaces/ILLMProvider';
import type { LLMConfig } from '@/config';

// Owns all OpenAI SDK error → domain LLMError translation.
// Non-SDK errors (programming bugs, unknown throws) are re-thrown unchanged
// so the global handler classifies them as INTERNAL_ERROR.
const throwMappedError = (err: unknown): never => {
  if (err instanceof OpenAI.RateLimitError) {
    throw new LLMRateLimitError();
  }
  if (err instanceof OpenAI.AuthenticationError) {
    throw new LLMAuthError();
  }
  // AbortController fires 'AbortError' when the timeout signal fires
  if (err instanceof Error && err.name === 'AbortError') {
    throw new LLMTimeoutError();
  }
  if (err instanceof OpenAI.APIConnectionTimeoutError) {
    throw new LLMTimeoutError();
  }
  if (err instanceof OpenAI.APIError) {
    throw new LLMProviderError();
  }
  throw err instanceof Error ? err : new Error(String(err));
};

// Maps a provider-agnostic LLMMessage to the correct OpenAI discriminated union
// type. The explicit narrowing on `role` is required — a union literal
// { role: 'user' | 'assistant' } is not directly assignable to the SDK type.
const toOpenAIMessage = (msg: LLMMessage): OpenAI.ChatCompletionMessageParam => {
  if (msg.role === 'user') {
    return { role: 'user', content: msg.content };
  }
  return { role: 'assistant', content: msg.content };
};

export class OpenAIProvider implements ILLMProvider {
  private readonly openai: OpenAI;

  constructor(private readonly config: LLMConfig) {
    this.openai = new OpenAI({ apiKey: config.apiKey });
  }

  async chat(history: LLMMessage[], systemPrompt: string): Promise<LLMResponse> {
    const messages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...history.map(toOpenAIMessage),
    ];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      const response = await this.openai.chat.completions.create(
        {
          model: this.config.model,
          messages,
          max_tokens: this.config.maxTokens,
          temperature: this.config.temperature,
        },
        { signal: controller.signal },
      );

      const text = response.choices[0]?.message?.content;
      if (!text) {
        throw new LLMProviderError('OpenAI returned an empty response.');
      }

      const usage = response.usage;
      return {
        text,
        usage: {
          promptTokens: usage?.prompt_tokens ?? 0,
          completionTokens: usage?.completion_tokens ?? 0,
          totalTokens: usage?.total_tokens ?? 0,
        },
      };
    } catch (err) {
      return throwMappedError(err);
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
