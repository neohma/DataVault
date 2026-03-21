'use client';
// src/components/ui/LoadingSpinner.tsx
interface Props {
  size?: number;
  color?: string;
}

export default function LoadingSpinner({ size = 20, color = '#DC2626' }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      style={{ animation: 'spin 0.75s linear infinite' }}
    >
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      <path d="M12 2a10 10 0 0 1 10 10" opacity="0.3"/>
      <path d="M12 2a10 10 0 0 1 10 10"/>
    </svg>
  );
}
