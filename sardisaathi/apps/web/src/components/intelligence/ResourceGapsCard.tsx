import React from 'react';
import type { ResourceGapItem } from '@sardisaathi/shared-contracts';
import { Card } from '@/components/shared/Card';
import { EmptyState } from '@/components/shared/DataStates';
import { ProvenanceBadge } from '@/components/shared/ProvenanceBadge';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ResourceGapsCard({ gaps }: { gaps: ResourceGapItem[] }) {
  return (
    <Card
      title="Resource Shortages"
      subtitle="Estimated active need vs verified shelter stock"
    >
      {gaps.length === 0 ? (
        <EmptyState
          title="No current resource shortages"
          description="Verified shelter stock currently covers estimated active relief demand in this zone."
        />
      ) : (
        <div className="space-y-3">
          {gaps.map((gap) => {
            const pct =
              gap.estimatedActiveNeed > 0
                ? Math.min(100, Math.round((gap.availableShelterStock / gap.estimatedActiveNeed) * 100))
                : 100;
            return (
              <div key={`${gap.areaId}-${gap.itemCategory}`} className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {gap.itemCategory.replace(/_/g, ' ')}
                  </span>
                  <StatusBadge value={gap.severity} />
                </div>
                <div className="mt-1.5 flex justify-between text-xs text-slate-600">
                  <span>
                    In stock: <strong>{gap.availableShelterStock}</strong> {gap.unit}
                  </span>
                  <span>
                    Shortage: <strong className="text-red-700">{gap.shortageQuantity}</strong> {gap.unit}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-sky-600"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-2">
                  <ProvenanceBadge provenance={gap.provenance} compact />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
