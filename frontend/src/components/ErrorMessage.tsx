interface Props {
  message: string;
  onDismiss: () => void;
}

export function ErrorMessage({ message, onDismiss }: Props) {
  return (
    <div className="flex flex-none items-center justify-between border-t border-red-200 bg-red-50 px-4 py-2">
      <p className="text-sm text-red-700">{message}</p>
      <button
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="ml-4 flex-shrink-0 text-red-400 hover:text-red-600"
      >
        ×
      </button>
    </div>
  );
}
