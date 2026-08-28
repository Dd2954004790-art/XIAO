import type { ReactNode } from 'react';
import { Z } from '@/lib/layers';

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  children: ReactNode;
  /** 是否允许点击遮罩关闭 */
  dismissable?: boolean;
}

/** 居中弹窗（深色半透明遮罩 + 中央卡片） */
export function Modal({ open, onClose, children, dismissable = true }: ModalProps) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/60 p-6 animate-fade-in"
      style={{ zIndex: Z.modal }}
      onClick={() => {
        if (dismissable) onClose?.();
      }}
    >
      <div
        className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl animate-scale-in dark:bg-night-800"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
