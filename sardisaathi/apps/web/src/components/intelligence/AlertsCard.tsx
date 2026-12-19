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
      action={<ShieldAlert className="h-5 w-5 text-black" />}
    >
      <div className="space-y-3">
        {alerts.map((alert) => (
          <div
            key={alert.alertId}
            className="border border-neutral-200 bg-neutral-100/80 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-black">{alert.title}</span>
              <StatusBadge value={alert.level} />
            </div>
            <p className="mt-1 text-xs text-black">{alert.summary}</p>
            <p className="mt-1 text-[11px] text-neutral-600">
              Rule: <code>{alert.ruleId}</code> · Threshold {alert.thresholdCelsius}°C vs observed{' '}
              {alert.observedValueCelsius.toFixed(1)}°C
            </p>
            <div className="mt-2">
              <ProvenanceBadge provenance={alert.provenance} compact />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 border border-neutral-100 bg-neutral-100 px-3 py-2 text-[11px] text-black">
        {advisoryNotice}
      </p>
    </Card>
  );
}
