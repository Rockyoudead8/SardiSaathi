'use client';
import { apiClient as api } from '@/lib/api/client';
import {
  useData,
  queue,
  donations,
  closed,
  Panel,
  human,
  time,
} from '@/components/shared/Workspace';
import { Gaps } from '@/components/shared/Insights';
function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="stack">
      {rows.map(([label, n]) => (
        <div key={label} className="chart">
          <div className="between">
            {label}
            <b>{n}</b>
          </div>
          <progress value={n} max={max} />
        </div>
      ))}
    </div>
  );
}
export default function Analytics() {
  const { data, feedback } = useData(async (s) => {
    const [info, reports, gifts] = await Promise.all([
      api.getIntelligenceOverview(s, true),
      queue(s),
      donations(s),
    ]);
    return { info: info.data, reports, gifts };
  });
  if (!data) return feedback;
  const { info, reports, gifts } = data,
    i = info.incidentSummary;
  return (
    <div className="stack">
      {feedback}
      <small>
        Area records · {time(info.updatedAt)} · Charts use the most recent 100 reports and donations
      </small>
      <div className="two">
        <Panel title="Open reports by priority">
          <Bars
            rows={['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((k) => [
              human(k),
              reports.filter((i) => !closed(i) && i.priorityLevel === k).length,
            ])}
          />
        </Panel>
        <Panel title="Reports over seven days">
          <Bars
            rows={Array.from({ length: 7 }, (_, j) => {
              const day = new Date(Date.parse(info.updatedAt) - (6 - j) * 86400000);
              const key = (d: Date) =>
                d.toLocaleDateString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  day: 'numeric',
                  month: 'short',
                });
              return [
                key(day),
                reports.filter((r) => key(new Date(r.createdAt)) === key(day)).length,
              ];
            })}
          />
        </Panel>
        <Panel title="Operations">
          <Bars
            rows={[
              ['Verified active', i.verifiedActive],
              ['Resolved in 24h', i.resolvedLast24h],
              ['Stale shelter inventory', info.shelterSummary.staleInventoryShelters],
              ['Donations rewarded', gifts.filter((d) => d.status === 'REWARDED').length],
            ]}
          />
          <p className="notice">
            {gifts.reduce((n, d) => n + (d.pointsCredited ?? 0), 0)} prototype SardiPoints credited
          </p>
        </Panel>
        <Gaps info={info} />
      </div>
      {info.aiSummary && (
        <Panel
          title="Situation summary"
          aside={
            <small>
              {human(info.aiSummary.provider)} · {time(info.aiSummary.groundedOnTimestamp)}
            </small>
          }
        >
          <p>{info.aiSummary.text}</p>
          <small>{info.aiSummary.disclaimer}</small>
        </Panel>
      )}
    </div>
  );
}
