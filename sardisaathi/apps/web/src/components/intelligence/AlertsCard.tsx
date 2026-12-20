import React from 'react';
import { ShieldAlert } from 'lucide-react';
import type { ColdWaveAlert } from '@sardisaathi/shared-contracts';
import { Card } from '@/components/shared/Card';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function AlertsCard({
  alerts,
  advisoryNotice,
}: {
  alerts: ColdWaveAlert[];
  advisoryNotice: string;
}) {
  return (
    <Card
      title="Cold Wave Alerts"
      subtitle="Deterministic threshold rules (never LLM-invented)"
      action={<ShieldAlert className="h-5 w-5 text-amber-600" />}
    >
      <div className="space-y-3">
        {alerts.map((alert) => (
          <div
            key={alert.alertId}
            className="rounded-xl border border-slate-200 bg-slate-50/80 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">{alert.title}</span>
              <StatusBadge value={alert.level} />
            </div>
            <p className="mt-1 text-xs text-slate-700">{alert.summary}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              Rule: <code>{alert.ruleId}</code> · Threshold {alert.thresholdCelsius}°C vs observed{' '}
              {alert.observedValueCelsius.toFixed(1)}°C
            </p>
            <div className="mt-2">
              <ProvenanceBadge provenance={alert.provenance} compact />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 rounded-lg border border-sky-100 bg-sky-50 px-3 py-2 text-[11px] text-sky-900">
        {advisoryNotice}
      </p>
    </Card>
  );
}
