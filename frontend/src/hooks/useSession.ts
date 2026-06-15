import { useState } from 'react';

const STORAGE_KEY = 'spur-session-id';

export function useSession(): {
  sessionId: string | null;
  setSessionId: (id: string) => void;
  clearSession: () => void;
} {
  const [sessionId, setSessionIdState] = useState<string | null>(
    () => localStorage.getItem(STORAGE_KEY),
  );

  function setSessionId(id: string): void {
    localStorage.setItem(STORAGE_KEY, id);
    setSessionIdState(id);
  }

  function clearSession(): void {
    localStorage.removeItem(STORAGE_KEY);
    setSessionIdState(null);
  }

  return { sessionId, setSessionId, clearSession };
}
