import type {
  ApiResponse,
  ConversationHistory,
  SendMessageResponse,
} from '@/types/chat';

const BASE = '/api/v1';

// Carries the backend error code so the UI can distinguish LLM_RATE_LIMIT
// from LLM_TIMEOUT and show appropriate copy.
export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const result = (await response.json()) as ApiResponse<T>;
  if (!result.success) {
    throw new ApiError(result.error.code, result.error.message);
  }
  return result.data;
}

export async function sendMessage(
  message: string,
  sessionId?: string,
): Promise<SendMessageResponse> {
  const body = sessionId ? { message, sessionId } : { message };
  return request<SendMessageResponse>(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function getHistory(
  sessionId: string,
): Promise<ConversationHistory> {
  return request<ConversationHistory>(`${BASE}/chat/${sessionId}/history`);
}
