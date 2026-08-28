import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';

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
        <Icon name="sunrise" size={64} className="text-white" />
      </div>
      <p className="mt-6 max-w-xs text-base font-medium leading-relaxed text-slate-600 dark:text-night-200">
        {message}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 rounded-full bg-gradient-to-r from-warm-600 to-warm-700 px-8 py-3.5 text-base font-semibold text-white shadow-soft transition active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2"
        >
          {actionLabel}
        </button>
      )}
      {children}
    </div>
  );
}
