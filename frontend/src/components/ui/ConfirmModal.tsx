'use client';
// src/components/ui/ConfirmModal.tsx
import Button from './Button';

interface Props {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export default function ConfirmModal({
  open, title, message, confirmLabel = 'Confirm',
  onConfirm, onCancel, loading,
}: Props) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,.5)' }}
      onClick={onCancel}
    >
      <div
        className="rounded-xl border w-72 overflow-hidden shadow-2xl"
        style={{ background: 'var(--bg)', borderColor: 'var(--bdr2)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--bdr)' }}>
          <span className="text-sm font-semibold" style={{ color: 'var(--t1)' }}>{title}</span>
          <button
            onClick={onCancel}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--t3)', fontSize: '18px', lineHeight: 1 }}
          >×</button>
        </div>
        <div className="px-4 py-4">
          <p className="text-xs mb-1" style={{ color: 'var(--t2)' }}>{message}</p>
          <p className="text-[10px] mb-4" style={{ color: 'var(--t3)' }}>
            You can restore it within 30 days from Trash Bin.
          </p>
          <div className="flex gap-2">
            <Button variant="danger" size="md" className="flex-1" onClick={onConfirm} loading={loading}>
              {confirmLabel}
            </Button>
            <Button variant="secondary" size="md" onClick={onCancel}>Cancel</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
