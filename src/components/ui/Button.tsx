import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger' | 'subtle';
  children: ReactNode;
}

export function Button({ variant = 'primary', className = '', children, ...rest }: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-base font-semibold transition active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-500 focus-visible:ring-offset-2';
  const variants: Record<string, string> = {
    primary: 'bg-gradient-to-r from-warm-600 to-warm-700 text-white shadow-soft',
    ghost: 'bg-white/70 text-slate-700 dark:bg-night-700/70 dark:text-night-200',
    danger: 'bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-soft',
    subtle: 'bg-warm-100 text-warm-700 dark:bg-night-700 dark:text-warm-200',
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
