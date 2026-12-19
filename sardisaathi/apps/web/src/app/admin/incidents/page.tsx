'use client';
import { useState } from 'react';
import { useData, ACTIVE_QUEUE_REFRESH_MS, queue, closed, Panel, IncidentRows } from '@/components/shared/Workspace';
export default function Incidents() {
  const { data, feedback } = useData(queue, ACTIVE_QUEUE_REFRESH_MS),
    [q, search] = useState(''),
    [view, select] = useState('Active');
  return (
    <div className="stack">
      {feedback}
      <Panel title="Incident queue" aside={<small>Up to 100 recent reports</small>}>
        <div className="filters">
          <input
            aria-label="Search reports"
            placeholder="Search location, need or ID"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select aria-label="Incident view" value={view} onChange={(e) => select(e.target.value)}>
            {[
              'Active',
              'Unverified',
              'Critical',
              'Awaiting completion review',
              'Closed',
              'All',
            ].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>
        {data && (
          <IncidentRows
            items={data.filter(
              (i) =>
                [i.approximateLocation, i.incidentId, ...i.needTypes]
                  .join(' ')
                  .toLowerCase()
                  .includes(q.trim().toLowerCase()) &&
                (view === 'All' ||
                  (view === 'Closed'
                    ? closed(i)
                    : !closed(i) &&
                      (view === 'Active' ||
                        (view === 'Critical'
                          ? i.priorityLevel === 'CRITICAL'
                          : view === 'Unverified'
                            ? i.sourceType === 'UNVERIFIED_REPORT'
                            : i.status === 'RESOLUTION_PENDING_VERIFICATION')))),
            )}
          />
        )}
      </Panel>
    </div>
  );
}
