import React from 'react';
import { Card } from '@/components/shared/Card';

export interface BarDatum {
  label: string;
  value: number;
  max?: number;
  toneClass?: string;
}

export function BreakdownBars({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: BarDatum[];
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.max ?? i.value));
  return (
    <Card title={title} subtitle={subtitle}>
      <div className="space-y-3">
        {items.map((item) => {
          const widthPct = Math.round((item.value / maxVal) * 100);
          return (
            <div key={item.label}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="font-medium text-slate-700">{item.label}</span>
                <span className="font-semibold text-slate-900">{item.value}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${item.toneClass ?? 'bg-sky-600'}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
