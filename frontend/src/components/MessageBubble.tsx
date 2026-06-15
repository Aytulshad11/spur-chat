import type { Message } from '@/types/chat';

interface Props {
  message: Message;
}

export function MessageBubble({ message }: Props) {
  const isUser = message.sender === 'user';
  const time = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`flex max-w-[75%] flex-col ${isUser ? 'items-end' : 'items-start'}`}
      >
        <span className="mb-1 text-xs text-gray-400">
          {isUser ? 'You' : 'Spur Support'}
        </span>
        <div
          className={
            isUser
              ? 'rounded-2xl rounded-tr-none bg-blue-600 px-4 py-3 text-white'
              : 'rounded-2xl rounded-tl-none bg-white px-4 py-3 text-gray-800 shadow-sm'
          }
        >
          <p className="break-words whitespace-pre-wrap text-sm leading-relaxed">
            {message.text}
          </p>
        </div>
        <span className="mt-1 text-xs text-gray-400">{time}</span>
      </div>
    </div>
  );
}
