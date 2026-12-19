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
                <span className="font-medium text-black">{item.label}</span>
                <span className="font-semibold text-black">{item.value}</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden bg-neutral-100">
                <div
                  className={`h-full  ${item.toneClass ?? 'bg-black'}`}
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
