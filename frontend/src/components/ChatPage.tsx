import { useChat } from '@/hooks/useChat';
import { ChatInput } from '@/components/ChatInput';
import { ErrorMessage } from '@/components/ErrorMessage';
import { MessageList } from '@/components/MessageList';

export function ChatPage() {
  const { messages, chatStatus, sendMessage, clearError, startNewChat } =
    useChat();

  const inputDisabled =
    chatStatus.status === 'sending' ||
    chatStatus.status === 'loading-history';

  return (
    <div className="flex h-screen items-stretch justify-center bg-gray-100">
      <div className="flex w-full max-w-4xl flex-col bg-gray-50">
      <header className="flex flex-none items-center justify-between border-b bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-green-400" />
          <h1 className="text-base font-semibold text-gray-900">
            Spur Customer Support
          </h1>
        </div>
        <button
          onClick={startNewChat}
          className="rounded-lg px-3 py-1.5 text-sm text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
        >
          New Chat
        </button>
      </header>

      <MessageList messages={messages} chatStatus={chatStatus} />

      {chatStatus.status === 'error' && (
        <ErrorMessage message={chatStatus.message} onDismiss={clearError} />
      )}

      <ChatInput onSend={sendMessage} disabled={inputDisabled} />
      </div>
    </div>
  );
}
