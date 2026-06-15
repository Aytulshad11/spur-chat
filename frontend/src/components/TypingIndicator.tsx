export function TypingIndicator() {
  return (
    <div className="flex items-start">
      <div className="flex max-w-xs flex-col items-start lg:max-w-md">
        <span className="mb-1 text-xs text-gray-400">Spur Support</span>
        <div className="rounded-2xl rounded-tl-none bg-white px-4 py-3 shadow-sm">
          <div className="flex items-center gap-1">
            <span
              className="h-2 w-2 animate-bounce rounded-full bg-gray-400"
              style={{ animationDelay: '-0.3s' }}
            />
            <span
              className="h-2 w-2 animate-bounce rounded-full bg-gray-400"
              style={{ animationDelay: '-0.15s' }}
            />
            <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
