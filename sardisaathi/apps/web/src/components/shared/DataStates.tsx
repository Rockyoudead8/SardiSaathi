import React from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function LoadingCard({ label = 'Loading intelligence data...' }: { label?: string }) {
  return (
    <div className="border border-neutral-200 bg-white p-5 ">
      <div className="flex items-center gap-3">
        <div className="h-4 w-4 animate-spin border-2 border-black border-t-transparent" />
        <p className="text-sm text-black">{label}</p>
      </div>
      <div className="mt-4 space-y-2">
        <div className="h-3 w-2/3 animate-pulse bg-neutral-200" />
        <div className="h-3 w-1/2 animate-pulse bg-neutral-100" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-neutral-200 bg-neutral-100 px-6 py-10 text-center">
      <Inbox className="h-8 w-8 text-neutral-600" />
      <h3 className="mt-3 text-sm font-semibold text-black">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-neutral-600">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col justify-between gap-3 border border-neutral-200 bg-neutral-100 p-4 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-black" />
        <div>
          <p className="text-sm font-semibold text-black">Unable to load live data</p>
          <p className="text-xs text-black">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 self-start border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-black hover:bg-neutral-100"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function DemoDataBanner({ isMockMode }: { isMockMode: boolean }) {
  if (!isMockMode) return null;
  return (
    <div className="border border-neutral-200 bg-neutral-100 px-4 py-2.5 text-xs text-black">
      <strong className="font-semibold">DEMO DATA (Isolated Mock Service):</strong> Showing synthetic
      hackathon data because Mock API mode is active. Connect the live SAM/local backend via{' '}
      <code className="bg-neutral-100 px-1">NEXT_PUBLIC_API_BASE_URL</code>.
    </div>
  );
}
