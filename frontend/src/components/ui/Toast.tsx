'use client';
// src/components/ui/Toast.tsx
import { useEffect, useState } from 'react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
  duration?: number;
}

export default function Toast({ message, type = 'info', onClose, duration = 2600 }: ToastProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Trigger animation
    const show = setTimeout(() => setVisible(true), 10);
    const hide = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 250);
    }, duration);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [duration, onClose]);

  const colors = {
    success: { bg: 'rgba(16,185,129,.12)', border: 'rgba(16,185,129,.3)', text: '#6EE7B7' },
    error:   { bg: 'rgba(220,38,38,.12)',  border: 'rgba(220,38,38,.3)',  text: '#FCA5A5' },
    info:    { bg: 'var(--bg2)',            border: 'var(--bdr2)',         text: 'var(--t1)' },
  }[type];

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '18px',
        right: '18px',
        background: colors.bg,
        border: `1px solid ${colors.border}`,
        color: colors.text,
        fontSize: '11px',
        padding: '9px 14px',
        borderRadius: '8px',
        boxShadow: '0 4px 16px rgba(0,0,0,.15)',
        zIndex: 999,
        fontFamily: 'Inter, sans-serif',
        fontWeight: 500,
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(6px)',
        transition: 'opacity .22s, transform .22s',
        pointerEvents: 'none',
        maxWidth: '320px',
      }}
    >
      {message}
    </div>
  );
}

// ── useToast hook ───────────────────────────────────────────────────────────
import { useCallback } from 'react';
import { create } from 'zustand';

interface ToastState {
  toasts: { id: number; message: string; type: 'success' | 'error' | 'info' }[];
  add: (message: string, type?: 'success' | 'error' | 'info') => void;
  remove: (id: number) => void;
}

let _id = 0;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  add: (message, type = 'info') =>
    set((s) => ({ toasts: [...s.toasts, { id: ++_id, message, type }] })),
  remove: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export function useToast() {
  const { add } = useToastStore();
  return useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => add(message, type),
    [add]
  );
}

// ── ToastContainer ───────────────────────────────────────────────────────────
export function ToastContainer() {
  const { toasts, remove } = useToastStore();
  return (
    <>
      {toasts.map((t) => (
        <Toast key={t.id} message={t.message} type={t.type} onClose={() => remove(t.id)} />
      ))}
    </>
  );
}
