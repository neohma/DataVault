'use client';
// src/components/ui/Button.tsx
import { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  children: ReactNode;
  loading?: boolean;
}

const STYLES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white border-[#DC2626]',
  secondary: 'bg-transparent hover:bg-[var(--bg3)] text-[var(--t2)] border-[var(--bdr2)]',
  danger:  'bg-[rgba(220,38,38,.08)] hover:bg-[rgba(220,38,38,.16)] text-[#DC2626] border-[rgba(220,38,38,.3)]',
  ghost:   'bg-transparent hover:bg-[var(--bg3)] text-[var(--t3)] border-transparent',
};

const SIZES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'text-[10px] px-2 py-1',
  md: 'text-xs px-3 py-2',
};

export default function Button({
  variant = 'secondary',
  size = 'md',
  children,
  loading,
  disabled,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={[
        'rounded-md border font-medium transition-all cursor-pointer font-[Inter]',
        STYLES[variant],
        SIZES[size],
        (disabled || loading) ? 'opacity-50 cursor-not-allowed' : '',
        className,
      ].join(' ')}
    >
      {loading ? 'Loading…' : children}
    </button>
  );
}
