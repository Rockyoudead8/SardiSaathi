import React from 'react';
import type { ProvenanceMetadata } from '@sardisaathi/shared-contracts';

const SOURCE_LABELS: Record<ProvenanceMetadata['sourceType'], { label: string; style: string }> = {
  WEATHER_PROVIDER: {
    label: 'Weather Provider Data',
    style: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  VERIFIED_REPORT: {
    label: 'Verified Report',
    style: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  UNVERIFIED_REPORT: {
    label: 'Unverified Report',
    style: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  OPERATIONAL_RECORD: {
    label: 'Operational Record',
    style: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  SYSTEM_ESTIMATE: {
    label: 'System Estimate',
    style: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

export function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ProvenanceBadge({
  provenance,
  compact = false,
}: {
  provenance: ProvenanceMetadata;
  compact?: boolean;
}) {
  const info = SOURCE_LABELS[provenance.sourceType];
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
      <span className={`inline-flex items-center rounded-md border px-2 py-0.5 font-medium ${info.style}`}>
        {info.label}
      </span>
      {provenance.isSyntheticDemo && (
        <span className="inline-flex items-center rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 font-semibold text-purple-800">
          ILLUSTRATIVE
        </span>
      )}
      {!compact && (
        <>
          <span className="text-slate-500">· {provenance.sourceName}</span>
          <span className="text-slate-400">· Updated {formatShortTime(provenance.updatedAt)}</span>
        </>
      )}
    </div>
  );
}
