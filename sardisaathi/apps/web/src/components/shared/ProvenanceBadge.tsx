import React from 'react';
import type { ProvenanceMetadata } from '@sardisaathi/shared-contracts';

const SOURCE_LABELS: Record<ProvenanceMetadata['sourceType'], { label: string; style: string }> = {
  WEATHER_PROVIDER: {
    label: 'Weather Provider Data',
    style: 'bg-neutral-100 text-black border-neutral-200',
  },
  VERIFIED_REPORT: {
    label: 'Verified Report',
    style: 'bg-neutral-100 text-black border-neutral-200',
  },
  UNVERIFIED_REPORT: {
    label: 'Unverified Report',
    style: 'bg-neutral-100 text-black border-neutral-200',
  },
  OPERATIONAL_RECORD: {
    label: 'Operational Record',
    style: 'bg-neutral-100 text-black border-neutral-200',
  },
  SYSTEM_ESTIMATE: {
    label: 'System Estimate',
    style: 'bg-neutral-100 text-black border-neutral-200',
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
    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-black">
      <span className={`inline-flex items-center  border px-2 py-0.5 font-medium ${info.style}`}>
        {info.label}
      </span>
      {provenance.isSyntheticDemo && (
        <span className="inline-flex items-center border border-neutral-200 bg-neutral-100 px-2 py-0.5 font-semibold text-black">
          DEMO DATA
        </span>
      )}
      {!compact && (
        <>
          <span className="text-neutral-600">· {provenance.sourceName}</span>
          <span className="text-neutral-600">· Updated {formatShortTime(provenance.updatedAt)}</span>
        </>
      )}
    </div>
  );
}
