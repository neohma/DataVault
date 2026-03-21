'use client';
// src/components/ErrorBoundary.tsx
import React from 'react';

interface State { hasError: boolean; message: string }

export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('DataVault error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div
          className="flex flex-col items-center justify-center h-full gap-4"
          style={{ color: 'var(--t3)' }}
        >
          <div className="text-4xl">⚠️</div>
          <div className="text-sm font-semibold" style={{ color: 'var(--t1)' }}>Something went wrong</div>
          <div className="text-xs max-w-sm text-center">{this.state.message}</div>
          <button
            className="text-xs px-4 py-2 rounded-md"
            style={{ background: '#DC2626', color: '#fff', border: 'none', cursor: 'pointer' }}
            onClick={() => this.setState({ hasError: false, message: '' })}
          >Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}
