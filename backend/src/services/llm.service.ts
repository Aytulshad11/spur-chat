import { logger } from '@/utils/logger';
import type { ILLMProvider, LLMMessage } from '@/llm/interfaces/ILLMProvider';

// Provider-agnostic LLM call layer.
//
// Responsibilities:
//   - Delegate the actual API call to the injected ILLMProvider.
//   - Measure wall-clock duration around the provider call.
//   - Emit a structured log entry with token usage and duration.
//
// Does NOT own: prompt construction, history assembly, error translation.
// Those belong to the caller (ChatService) and the provider (OpenAIProvider).
export class LLMService {
  constructor(
    private readonly provider: ILLMProvider,
    private readonly model: string,
  ) {}

  async chat(
    history: LLMMessage[],
    systemPrompt: string,
    correlationId: string,
  ): Promise<string> {
    const startMs = Date.now();

    const result = await this.provider.chat(history, systemPrompt);

    logger.info(
      {
        correlationId,
        model: this.model,
        promptTokens: result.usage.promptTokens,
        completionTokens: result.usage.completionTokens,
        totalTokens: result.usage.totalTokens,
        durationMs: Date.now() - startMs,
      },
      'llm call completed',
    );

    return result.text;
  }
}
