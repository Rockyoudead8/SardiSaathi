'use client';
import { apiClient as api, ApiClientError, requestJson } from '@/lib/api/client';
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
import { delhiTimeZone } from '@/lib/delhi-time';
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
type SimulatedTraffic = { rows: Array<{ date: string; sessions: number; pageViews: number; voiceStarts: number; shelterSearches: number }> };

export default function Analytics() {
  const { data, feedback } = useData(async (s) => {
    const [reports, gifts] = await Promise.all([queue(s), donations(s)]);
    return { reports, gifts };
  });
  const intelligence = useData(async (s) => (await api.getIntelligenceOverview(s, true)).data);
  const { data: traffic } = useData(async (s) => {
    if (!s.isDemoAuthMode || s.apiMode !== 'api') return null;
    try {
      return await requestJson<SimulatedTraffic>(`/local/simulated-traffic?areaId=${encodeURIComponent(s.areaId)}`, s);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) return null;
      throw error;
    }
  });
  if (!data) return feedback;
  const { reports, gifts } = data;
  const info = intelligence.data;
  return (
    <div className="stack">
      {feedback}
      {intelligence.feedback}
      {info && (
      <small>
        Area records · {time(info.updatedAt)} · Charts use the most recent 100 reports and donations
      </small>
      )}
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
               const day = new Date((info ? Date.parse(info.updatedAt) : Date.now()) - (6 - j) * 86400000);
              const key = (d: Date) =>
                d.toLocaleDateString('en-IN', {
                  timeZone: delhiTimeZone,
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
        {info && <Panel title="Operations">
          <Bars
            rows={[
              ['Verified active', info.incidentSummary.verifiedActive],
              ['Resolved in 24h', info.incidentSummary.resolvedLast24h],
              ['Stale shelter inventory', info.shelterSummary.staleInventoryShelters],
              ['Donations rewarded', gifts.filter((d) => d.status === 'REWARDED').length],
            ]}
          />
          <p className="notice">
            {gifts.reduce((n, d) => n + (d.pointsCredited ?? 0), 0)} Seva Points credited
          </p>
        </Panel>}
        {info && <Gaps info={info} />}
      </div>
      {info?.aiSummary && (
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
      {!!traffic?.rows.length && (
        <Panel title="Simulated traffic · 30 days">
          <p>Seeded activity for this area. These figures were generated for the walkthrough.</p>
          <div className="two">
            <Bars rows={([
              ['Sessions', 'sessions'], ['Page views', 'pageViews'],
              ['Voice starts', 'voiceStarts'], ['Shelter searches', 'shelterSearches'],
            ] as const).map(([label, key]) => [label, traffic.rows.reduce((sum, day) => sum + day[key], 0)])} />
            <div className="stack">
              <h3>Sessions in the latest seven days</h3>
              <Bars rows={traffic.rows.slice(-7).map(day => [day.date, day.sessions])} />
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}
