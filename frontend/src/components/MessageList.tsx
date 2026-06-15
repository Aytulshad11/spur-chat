import { useEffect, useRef } from 'react';
import { MessageBubble } from '@/components/MessageBubble';
import { TypingIndicator } from '@/components/TypingIndicator';
import type { ChatStatus, Message } from '@/types/chat';

interface Props {
  messages: Message[];
  chatStatus: ChatStatus;
}

export function MessageList({ messages, chatStatus }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const isSending = chatStatus.status === 'sending';

  // Scroll to bottom whenever new messages arrive or the typing indicator
  // appears/disappears so the latest content is always in view.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  if (chatStatus.status === 'loading-history') {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-sm text-gray-400">Loading conversation…</p>
      </div>
    );
  }

  const isEmpty = messages.length === 0;

  return (
    <div className="flex-1 overflow-hidden">
      <div className="h-full overflow-y-auto px-4 py-4">
        {isEmpty ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-gray-400">
              Start a conversation to get support.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
            {isSending && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        )}
      </div>
    </div>
  );
}
