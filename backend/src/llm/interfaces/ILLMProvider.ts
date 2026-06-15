// Role values that map directly to OpenAI's message role enum.
// 'system' is excluded — it is owned by the provider, not the caller.
export type LLMRole = 'user' | 'assistant';

export interface LLMMessage {
  role: LLMRole;
  content: string;
}

export interface LLMUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export interface LLMResponse {
  text: string;
  usage: LLMUsage;
}

// Provider-agnostic contract. OpenAIProvider implements this today;
// an AnthropicProvider could replace it without touching LLMService or ChatService.
//
// history: ordered (oldest → newest) user/assistant turns. The current user
//   message MUST be the last element — the provider does not append it.
// systemPrompt: injected as the leading system message; providers handle
//   their own API's system message format.
export interface ILLMProvider {
  chat(history: LLMMessage[], systemPrompt: string): Promise<LLMResponse>;
}
