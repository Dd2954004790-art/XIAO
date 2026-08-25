import type { ReactNode } from 'react';

interface EmptyStateProps {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: ReactNode;
}

/** 空状态：晨曦图标 + 鼓励语 + 可选按钮 */
export function EmptyState({ message, actionLabel, onAction, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-16 text-center animate-fade-in">
      <div className="flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br from-warm-200 to-warm-300 shadow-soft">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="white"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-16 w-16"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      </div>
      <p className="mt-6 max-w-xs text-base font-medium leading-relaxed text-slate-600 dark:text-slate-300">
        {message}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 rounded-full bg-gradient-to-r from-warm-400 to-warm-600 px-8 py-3.5 text-base font-semibold text-white shadow-soft transition active:scale-95"
        >
          {actionLabel}
        </button>
      )}
      {children}
    </div>
  );
}
