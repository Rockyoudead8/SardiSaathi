'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  TriangleAlert,
  Wind,
  Thermometer,
  House,
  Users,
  HeartHandshake,
  ClipboardList,
  CloudMoon,
  Clock3,
  ShieldCheck,
} from 'lucide-react';
import { apiClient as api } from '@/lib/api/client';
import {
  useData,
  canDispatch,
  queue,
  donations,
  shelters,
  closed,
  Panel,
  IncidentRows,
  Empty,
  Tag,
  time,
  human,
} from '@/components/shared/Workspace';
import { AreaMap } from '@/components/shared/AreaMap';
import { Skyline } from '@/components/shared/Skyline';
import { ReliefCall } from '@/components/shared/ReliefCall';
import { CitizenActions } from '@/components/shared/ReliefNav';
import { DelhiResources } from '@/components/shared/DelhiResources';
import { useSession } from '@/lib/auth/session';
import dynamic from 'next/dynamic';
import type { IntelligenceOverviewResponse as Overview } from '@sardisaathi/shared-contracts';

const TaskBoard = dynamic(() => import('@/components/volunteer/TaskBoard').then(m => m.TaskBoard));

function AdvisoryClock() {
  const [now, setNow] = useState<string>();
  useEffect(() => {
    let timer: number;
    const tick = () => {
      window.clearTimeout(timer);
      const current = new Date();
      setNow(current.toISOString());
      timer = window.setTimeout(tick, 60_000 - current.getTime() % 60_000);
    };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now ? <> · Now <time dateTime={now}>{time(now)}</time></> : null;
}

function Weather({ info }: { info: Overview }) {
  const w = info.weather,
    p = w.provenance,
    alerts = info.alerts.filter((a) => a.level !== 'INFO');
  const unavailable = w.temperatureC == null;
  return (
    <div className="weathergrid">
      <section className="weather">
        <Skyline />
        <div className="weatherbody">
          <div className="line">
            <CloudMoon size={18} /> {p.areaLabel.split(' (')[0]} ·{' '}
            {p.granularity === 'REGIONAL_FALLBACK' ? 'Regional' : 'Area weather'}
          </div>
          {unavailable ? (
            <h2>Weather unavailable</h2>
          ) : (
            <>
              <div className="degrees">
                {w.temperatureC}
                <sup>°C</sup>
              </div>
              <div className="line readings">
                <span>
                  <Thermometer size={16} />
                  Feels like {w.feelsLikeC}°
                </span>
                <span>
                  <Wind size={16} />
                  {w.windKmh} km/h
                </span>
              </div>
            </>
          )}
          <small>
            {w.isStale && !unavailable ? 'Stale · ' : ''}
            {p.isSyntheticDemo ? 'Illustrative weather' : p.sourceName} · {time(p.observedAt)}
          </small>
        </div>
      </section>
      <section className={'advisory ' + (alerts.length ? 'warm' : '')}>
        <div className="between">
          <div className="line">
            {alerts.length ? <TriangleAlert size={20} /> : <ShieldCheck size={20} />}
            <b>Area advisory</b>
          </div>
          {alerts[0] && <Tag value={alerts[0].level} />}
        </div>
        <div>
          <h2>
            {w.isStale
              ? 'Awaiting new weather data'
              : alerts.length
                ? 'Cold wave alert'
                : 'No active cold alerts'}
          </h2>
          {alerts.length ? (
            alerts.map((a) => <p key={a.alertId}>{a.summary}</p>)
          ) : (
            <p>
              {w.isStale
                ? 'Alerts are paused until fresh data is available.'
                 : 'Current temperatures have not triggered a cold alert.'}
            </p>
          )}
        </div>
        <small>
          {w.isStale ? 'Last check' : 'Temperature rules'} ·{' '}
          {time(alerts[0]?.provenance.observedAt ?? p.updatedAt)}
        </small>
      </section>
    </div>
  );
}
import { Gaps } from '@/components/shared/Insights';
export default function Home() {
  const s = useSession();
  const volunteer = s.role === 'VOLUNTEER';
  return <div className="stack">
    {volunteer && <div className="relief"><ReliefCall volunteer /></div>}
    {volunteer && <TaskBoard view="mine" afterActions={<DelhiResources role={s.role} />} />}
    <AreaOverview />
  </div>;
}
function AreaOverview() {
  const intelligence = useData(async (s) => (await api.getIntelligenceOverview(s, !canDispatch(s.role))).data, true);
  const map = useData(async (s) => (await api.getRiskMap(s)).data, true);
  const { s, data, feedback } = useData(async (s) => {
    const ops = canDispatch(s.role),
      vol = s.role === 'VOLUNTEER';
    const [reports, people, gifts, beds, demand] = await Promise.all([
      ops ? queue(s) : undefined,
      ops ? api.listNearbyVolunteers(s) : undefined,
      ops ? donations(s) : [],
      !ops && !vol ? shelters(s) : [],
      !ops && !vol ? api.getDonationDemand(s) : undefined,
    ]);
    return {
      reports,
      people: people?.data,
      gifts,
      beds,
      demand,
    };
  }, true);
  const info = intelligence.data;
  const citizen = s.role === 'CITIZEN' || s.role === 'PUBLIC';
  const activeAlerts = info?.alerts.filter(a => a.level !== 'INFO') ?? [];
  const { reports, people, gifts, beds, demand } = data ?? {};
  const stats = info?.incidentSummary,
    capacity = info?.shelterSummary,
    ready = info?.volunteerReadiness;
  const pending = gifts?.filter((g) => g.status === 'PENDING_VERIFICATION').length;
  const admin = canDispatch(s.role),
    vol = s.role === 'VOLUNTEER';
  const statsList = stats && capacity ? [
    [
      ClipboardList,
      'Active incidents',
      stats.totalActive,
      stats.verifiedActive + ' verified',
      'incidents',
    ],
    [
      House,
      'Available beds',
      capacity.availableBeds,
      capacity.verifiedOpenShelters + ' open shelters',
      'shelters',
    ],
    [
      Users,
      'Volunteers ready',
      ready?.availableVolunteers ?? 0,
      (ready?.activeVolunteersOnTask ?? 0) + ' on task',
      'volunteers',
    ],
    [HeartHandshake, 'Pending donations', pending ?? '—', 'Awaiting verification', 'donations'],
  ] as const : [];
  return (
    <div className="stack">
      {citizen && <>
        {info && (info.weather.isStale || info.weather.temperatureC == null
          ? <small>Local advisory · Awaiting fresh weather data</small>
          : activeAlerts.length
            ? activeAlerts.map(a => <div key={a.alertId} className={a.level === 'SEVERE' ? 'notice danger' : 'notice'}><b>{human(a.level)} cold alert: </b>{a.summary} · {time(a.provenance.observedAt)}</div>)
            : <small>Local advisory · No active cold alerts<AdvisoryClock /> · Weather observed at {time(info.weather.provenance.observedAt, true)}</small>)}
        <CitizenActions />
        <div className="relief"><ReliefCall volunteer={false} /></div>
        <DelhiResources role={s.role} />
      </>}
      {feedback}
      {intelligence.feedback}
      {info && <Weather info={info} />}
      {admin && info && stats ? (
        <>
          <div className="metrics">
            {statsList
              .map(([Icon, label, value, hint, page]) => (
                <Link key={page} href={'/admin/' + page} className={'metric ' + page}>
                  <div className="line">
                    <span className="tile">
                      <Icon size={19} />
                    </span>
                    {label}
                    <ArrowUpRight size={16} />
                  </div>
                  <div className="line">
                    <strong>{value}</strong>
                    <small>{hint}</small>
                  </div>
                </Link>
              ))}
          </div>
          <div className="stamp">
            <Clock3 size={13} /> Operational records · {time(info.updatedAt)} ·{' '}
            {stats.reportedUnverified} unverified reports
          </div>
        </>
      ) : null}
      {admin && <DelhiResources role={s.role} />}
      <div className="split">
        {reports ? (
          <Panel title="Priority incidents" href="/admin/incidents">
            <IncidentRows items={reports.filter((i) => !closed(i)).slice(0, 5)} />
          </Panel>
        ) : !admin && !vol && beds ? (
          <div id="shelters">
            <Panel title="Local shelters" href="/citizen/shelters">
              {beds.length ? (
                beds.map((h) => (
                  <div className="row" key={h.shelterId}>
                    <div>
                      <strong>{h.name}{h.isSyntheticDemo && ' (demo)'}</strong>
                      <small>
                        {h.approximateAddress} · {time(h.updatedAt)}
                      </small>
                    </div>
                    <b>
                      {['OPEN', 'LIMITED'].includes(h.operatingStatus)
                        ? h.availableBeds + ' beds'
                        : human(h.operatingStatus)}
                    </b>
                  </div>
                ))
              ) : (
                <Empty>No verified shelters listed.</Empty>
              )}
            </Panel>
          </div>
        ) : null}
        <Panel title="Area map">
          {map.feedback}
          {map.data && <AreaMap map={map.data} reports={reports} volunteers={people} />}
        </Panel>
      </div>
      {demand && (
        <Panel title="Verified donation needs" href="/citizen/donations">
          {demand.data.length ? (
            demand.data.map((d) => (
              <div className="row" key={d.demandId}>
                <div>
                  <strong>{human(d.category)}</strong>
                  <small>{d.isSyntheticDemo ? 'Demo request' : 'Requested by coordinators'} · {time(d.updatedAt)}</small>
                </div>
                <b>
                  {d.neededQuantity - d.fulfilledQuantity} {d.unit}
                </b>
              </div>
            ))
          ) : (
            <Empty>No verified requests in this area.</Empty>
          )}
        </Panel>
      )}
      {info?.aiSummary && (
        <Panel
          title="Area summary"
          aside={
            <small>
              {human(info.aiSummary.provider)} · {time(info.aiSummary.groundedOnTimestamp)}
            </small>
          }
        >
          <p>{info.aiSummary.text}</p>
        </Panel>
      )}
      {info && <div className="split">
        <Panel
          title="Temperature forecast"
          aside={
            <small>
              {info.weather.isStale
                ? 'Stale'
                : info.weather.provenance.isSyntheticDemo
                  ? 'Illustrative'
                  : 'Open-Meteo'}{' '}
              · {time(info.weather.provenance.observedAt, true)}
            </small>
          }
        >
          <div className="forecast">
            {info.weather.forecastNext24h
              .filter((_, i, all) => i % Math.ceil(all.length / 6) === 0)
              .map((f) => (
                <div key={f.timestamp}>
                  <small>{time(f.timestamp, true)}</small>
                  <b>{f.temperatureC}°</b>
                  <small>{f.windKmh} km/h</small>
                </div>
              ))}
          </div>
          {!info.weather.forecastNext24h.length && <Empty>Forecast unavailable.</Empty>}
        </Panel>
        <Gaps info={info} />
      </div>}
    </div>
  );
}
