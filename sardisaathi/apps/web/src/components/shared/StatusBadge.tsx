import React from 'react';

type Tone = 'slate' | 'sky' | 'amber' | 'orange' | 'red' | 'emerald' | 'indigo';

const TONE_CLASSES: Record<Tone, string> = {
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  sky: 'bg-sky-50 text-sky-800 border-sky-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  orange: 'bg-orange-50 text-orange-800 border-orange-200',
  red: 'bg-red-50 text-red-800 border-red-200',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200',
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
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[resolvedTone]}`}
    >
      {label ?? value.replace(/_/g, ' ')}
    </span>
  );
}
