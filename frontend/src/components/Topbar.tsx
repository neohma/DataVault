'use client';
// src/components/Topbar.tsx
// Reusable top bar used by all pages

interface TopbarProps {
  title: string;
  subtitle?: string;
  left?: React.ReactNode;   // extra content left of title (uncommon)
  right?: React.ReactNode;  // buttons/menus on the right
}

export default function Topbar({ title, subtitle, right }: TopbarProps) {
  return (
    <div
      className="flex items-center justify-between px-5 h-12 border-b flex-shrink-0"
      style={{ background: 'var(--bg)', borderColor: 'var(--bdr)' }}
    >
      <div>
        <div className="text-sm font-semibold" style={{ color: 'var(--t1)' }}>{title}</div>
        {subtitle && (
          <div className="text-[9px]" style={{ color: 'var(--t3)' }}>{subtitle}</div>
        )}
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
    </div>
  );
}
