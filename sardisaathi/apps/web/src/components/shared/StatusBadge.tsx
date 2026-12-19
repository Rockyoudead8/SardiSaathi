import React from 'react';

type Tone = 'slate' | 'sky' | 'amber' | 'orange' | 'red' | 'emerald' | 'indigo';

const TONE_CLASSES: Record<Tone, string> = {
  slate: 'bg-neutral-100 text-black border-neutral-200',
  sky: 'bg-neutral-100 text-black border-neutral-200',
  amber: 'bg-neutral-100 text-black border-neutral-200',
  orange: 'bg-neutral-100 text-black border-neutral-200',
  red: 'bg-neutral-100 text-black border-neutral-200',
  emerald: 'bg-neutral-100 text-black border-neutral-200',
  indigo: 'bg-neutral-100 text-black border-neutral-200',
};

const VALUE_TONES: Record<string, Tone> = {
  CRITICAL: 'red',
  SEVERE: 'red',
  REJECTED: 'red',
  CLOSED: 'red',
  FULL: 'red',
  HIGH: 'orange',
  NEEDS_VERIFICATION: 'amber',
  PENDING_VERIFICATION: 'amber',
  LIMITED: 'amber',
  MODERATE: 'amber',
  REPORTED: 'amber',
  UNVERIFIED_REPORT: 'amber',
  TRIAGE: 'sky',
  SUBMITTED: 'sky',
  ASSISTANCE_REQUIRED: 'orange',
  VOLUNTEER_ASSIGNED: 'indigo',
  ACCEPTED: 'indigo',
  IN_PROGRESS: 'sky',
  EVIDENCE_SUBMITTED: 'indigo',
  RESOLUTION_PENDING_VERIFICATION: 'indigo',
  AVAILABLE: 'emerald',
  OPEN: 'emerald',
  VERIFIED: 'emerald',
  VERIFIED_REPORT: 'emerald',
  RESOLVED: 'emerald',
  REWARDED: 'emerald',
  COMPLETED: 'emerald',
  CONFIRMED: 'emerald',
  INFO: 'sky',
  LOW: 'slate',
  CANCELLED: 'slate',
  DUPLICATE: 'slate',
};

export function StatusBadge({
  value,
  label,
  tone,
}: {
  value: string;
  label?: string;
  tone?: Tone;
}) {
  const resolvedTone = tone ?? VALUE_TONES[value] ?? 'slate';
  return (
    <span
      className={`inline-flex items-center  border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[resolvedTone]}`}
    >
      {label ?? value.replace(/_/g, ' ')}
    </span>
  );
}
