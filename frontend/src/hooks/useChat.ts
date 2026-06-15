import { useEffect, useState } from 'react';
import {
  ApiError,
  getHistory,
  sendMessage as apiSendMessage,
} from '@/lib/api';
import { useSession } from '@/hooks/useSession';
import type { ChatStatus, Message } from '@/types/chat';

export function useChat(): {
  messages: Message[];
  chatStatus: ChatStatus;
  sessionId: string | null;
  sendMessage: (text: string) => Promise<void>;
  clearError: () => void;
  startNewChat: () => void;
} {
  const [chatStatus, setChatStatus] = useState<ChatStatus>({ status: 'ready' });
  const [messages, setMessages] = useState<Message[]>([]);
  const { sessionId, setSessionId, clearSession } = useSession();

  // Load history on mount if a session already exists in localStorage.
  // Empty deps is intentional — we only want this to run once on mount, not
  // every time sessionId state changes (which would re-fetch on every send).
  useEffect(() => {
    const storedId = localStorage.getItem('spur-session-id');
    if (!storedId) return;

    setChatStatus({ status: 'loading-history' });
    getHistory(storedId)
      .then((history) => {
        setMessages(history.messages);
        setChatStatus({ status: 'ready' });
      })
      .catch((err: unknown) => {
        // 404 means the session was deleted or the DB was wiped — start fresh
        if (err instanceof ApiError && err.code === 'CONVERSATION_NOT_FOUND') {
          clearSession();
        }
        setChatStatus({ status: 'ready' });
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function sendMessage(text: string): Promise<void> {
    const optimisticId = crypto.randomUUID();
    const optimisticMsg: Message = {
      id: optimisticId,
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setChatStatus({ status: 'sending', optimisticId });

    try {
      const response = await apiSendMessage(text, sessionId ?? undefined);

      // setSessionId is idempotent after the first call — subsequent calls
      // write the same value to localStorage and state.
      setSessionId(response.sessionId);

      const aiMessage: Message = {
        id: crypto.randomUUID(),
        sender: 'ai',
        text: response.reply,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMessage]);
      setChatStatus({ status: 'ready' });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred.';
      // Keep the optimistic user message visible (refinement: don't remove it
      // on failure so the user can see what they typed).
      setChatStatus({ status: 'error', message, optimisticId });
    }
  }

  function clearError(): void {
    setChatStatus({ status: 'ready' });
  }

  function startNewChat(): void {
    if (!window.confirm('Are you sure you want to start a new conversation?')) {
      return;
    }
    clearSession();
    setMessages([]);
    setChatStatus({ status: 'ready' });
  }

  return { messages, chatStatus, sessionId, sendMessage, clearError, startNewChat };
}
