export type SenderRole = 'user' | 'ai';

export interface Message {
  id: string;
  sender: SenderRole;
  text: string;
  timestamp: string; // ISO string — Date serialises to string in JSON
}

export interface SendMessageResponse {
  reply: string;
  sessionId: string;
}

export interface ConversationHistory {
  sessionId: string;
  messages: Message[];
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta: Record<string, unknown>;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;

// Discriminated union for all chat UI states.
// Replaces the boolean isLoading + nullable error pattern — impossible
// combinations (sending=true AND error non-null) cannot be represented.
export type ChatStatus =
  | { status: 'loading-history' }
  | { status: 'ready' }
  | { status: 'sending'; optimisticId: string }
  | { status: 'error'; message: string; optimisticId: string | null };
