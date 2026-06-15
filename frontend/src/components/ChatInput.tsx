import { useRef, useState } from 'react';

interface Props {
  onSend: (text: string) => void;
  disabled: boolean;
}

const MAX_LENGTH = 2000;
const WARN_THRESHOLD = 1800;

export function ChatInput({ onSend, disabled }: Props) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const trimmed = text.trim();


  // Validate on trimmed length so whitespace-only input is always blocked.
const canSend =
  !disabled &&
  trimmed.length > 0 &&
  text.length <= MAX_LENGTH;

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>): void {
    setText(e.target.value);
    // Auto-resize: reset to auto so shrinking works, then expand to content
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>): void {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (canSend) submit();
    }
  }

  function submit(): void {
    if (!canSend) return;
    const value = trimmed;
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    onSend(value);
  }

  const isOverLimit = text.length > MAX_LENGTH;
  const counterClass =
    text.length >= WARN_THRESHOLD ? 'text-red-500' : 'text-gray-400';

  return (
    <div className="flex-none border-t bg-white px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Type your message… (Enter to send, Shift+Enter for newline)"
          rows={1}
          className="min-h-[44px] max-h-[120px] flex-1 resize-none overflow-y-auto rounded-xl border border-gray-300 px-3 py-2 text-sm leading-relaxed focus:border-blue-500 focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
        />
        <button
          onClick={submit}
          disabled={!canSend}
          className="flex-shrink-0 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
        >
          Send
        </button>
      </div>
      <div className="mt-1 flex items-center justify-end gap-2">
        {isOverLimit && (
          <span className="text-xs text-red-500">
            Message is too long.
          </span>
        )}
        <span className={`text-xs ${counterClass}`}>
          {text.length}/{MAX_LENGTH}
        </span>
      </div>
    </div>
  );
}
