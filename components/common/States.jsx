'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';
import { getErrorMessage } from '@/lib/api';

export function LoadingState({ label = 'Loadingâ€¦' }) {
  return (
    <div className="loading-row" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', message, action }) {
  return (
    <div className="state-box">
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, message, onRetry }) {
  const text = message || getErrorMessage(error, 'We could not load this information.');
  return (
    <div className="state-box" role="alert">
      <AlertCircle size={22} color="#b42318" />
      <h3>Could not load data</h3>
      <p>{text}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Try again
        </button>
      )}
    </div>
  );
}

export function SkeletonCards({ count = 3 }) {
  return (
    <div className="grid-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card" style={{ padding: '1.1rem' }}>
          <div className="skeleton" style={{ height: 14, width: '35%', marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 20, width: '80%', marginBottom: 10 }} />
          <div className="skeleton" style={{ height: 12, width: '100%', marginBottom: 6 }} />
          <div className="skeleton" style={{ height: 12, width: '70%', marginBottom: 16 }} />
          <div className="skeleton" style={{ height: 34, width: '55%' }} />
        </div>
      ))}
    </div>
  );
}
