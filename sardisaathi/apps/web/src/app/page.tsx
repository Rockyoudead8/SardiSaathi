'use client';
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
  tasks,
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
import type { IntelligenceOverviewResponse as Overview } from '@sardisaathi/shared-contracts';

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
            {p.isSyntheticDemo ? 'Demo weather' : p.sourceName} · {time(p.observedAt)}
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
                : 'The latest conditions are above the configured cold wave thresholds.'}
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
  const { s, data, feedback } = useData(async (s) => {
    const ops = canDispatch(s.role),
      vol = s.role === 'VOLUNTEER',
      staff = ops || s.role === 'SHELTER_OPERATOR';
    const [overview, map, reports, people, gifts, jobs, beds, points, demand] = await Promise.all([
      api.getIntelligenceOverview(s, !ops),
      api.getRiskMap(s),
      ops ? queue(s) : undefined,
      ops ? api.listNearbyVolunteers(s) : undefined,
      staff ? donations(s) : [],
      vol ? tasks(s) : [],
      !ops ? shelters(s) : [],
      s.role === 'CITIZEN' ? api.balance(s) : undefined,
      !staff && !vol ? api.getDonationDemand(s) : undefined,
    ]);
    return {
      info: overview.data,
      map: map.data,
      reports,
      people: people?.data,
      gifts,
      jobs,
      beds,
      points,
      demand,
    };
  }, true);
  if (!data)
    return (
      <div className="stack">
        {feedback}
        {['PUBLIC', 'CITIZEN', 'VOLUNTEER'].includes(s.role) && (
          <div className="relief">
            <ReliefCall
              key={[s.userId, s.areaId, s.role].join('/')}
              volunteer={s.role === 'VOLUNTEER'}
            />
          </div>
        )}
        {['PUBLIC', 'CITIZEN'].includes(s.role) && (
          <Link className="primary" href="/citizen/report">
            Report a need
          </Link>
        )}
        {s.role === 'VOLUNTEER' && (
          <Link className="primary" href="/volunteer/tasks">
            Volunteer tasks
          </Link>
        )}
      </div>
    );
  const { info, map, reports, people, gifts, jobs, beds, points, demand } = data;
  const stats = info.incidentSummary,
    capacity = info.shelterSummary,
    ready = info.volunteerReadiness;
  const pending = gifts.filter((g) => g.status === 'PENDING_VERIFICATION').length;
  const admin = canDispatch(s.role),
    vol = s.role === 'VOLUNTEER',
    operator = s.role === 'SHELTER_OPERATOR';
  const statsList = [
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
    [HeartHandshake, 'Pending donations', pending, 'Awaiting verification', 'donations'],
  ] as const;
  return (
    <div className="stack">
      {feedback}
      {['PUBLIC', 'CITIZEN', 'VOLUNTEER'].includes(s.role) && <div className="relief">
        <ReliefCall
          key={[s.userId, s.areaId, s.role].join('/')}
          volunteer={s.role === 'VOLUNTEER'}
        />
      </div>}
      <Weather info={info} />
      {admin || operator ? (
        <>
          <div className={'metrics ' + (operator ? 'two' : '')}>
            {statsList
              .filter(([, , , , page]) => admin || ['shelters', 'donations'].includes(page))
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
      ) : (
        <div className="shortcuts">
          {(vol
            ? ['Volunteer tasks', 'Active assignments']
            : [
                'Report a need',
                'Find shelter',
                'Donate supplies',
                'Track reports & donations',
                ...(points != null ? [points + ' SardiPoints'] : []),
              ]
          ).map((label, i) => (
            <Link
              className={i === 0 ? 'primary' : 'quiet'}
              key={label}
              href={
                vol
                  ? '/volunteer/' + ['tasks', 'assignments'][i]
                  : '/citizen/' + ['report', 'shelters', 'donations', 'track', 'rewards'][i]
              }
            >
              {label} <ArrowUpRight size={16} />
            </Link>
          ))}
        </div>
      )}
      <div className="split">
        {reports ? (
          <Panel title="Priority incidents" href="/admin/incidents">
            <IncidentRows items={reports.filter((i) => !closed(i)).slice(0, 5)} />
          </Panel>
        ) : vol ? (
          <Panel
            title="Nearby tasks"
            aside={<small>Task records · {time(info.updatedAt, true)}</small>}
          >
            {jobs.length ? (
              jobs.map((j) => (
                <div className="row" key={j.taskId}>
                  <div>
                    <strong>{j.title}</strong>
                    <small>
                      {j.assignedVolunteerId === s.userId
                        ? 'Your assignment'
                        : human(j.priorityLevel)}
                    </small>
                  </div>
                  <Tag value={j.status} />
                </div>
              ))
            ) : (
              <Empty>No tasks in this area.</Empty>
            )}
          </Panel>
        ) : (
          <div id="shelters">
            <Panel title="Local shelters" href={operator ? '/admin/shelters' : undefined}>
              {beds.length ? (
                beds.map((h) => (
                  <div className="row" key={h.shelterId}>
                    <div>
                      <strong>{h.name}</strong>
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
        )}
        <Panel title="Area map">
          <AreaMap map={map} reports={reports} volunteers={people} />
        </Panel>
      </div>
      {demand && (
        <Panel title="Verified donation needs">
          {demand.data.length ? (
            demand.data.map((d) => (
              <div className="row" key={d.demandId}>
                <div>
                  <strong>{human(d.category)}</strong>
                  <small>Verified demand · {time(d.updatedAt)}</small>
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
      {info.aiSummary && (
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
      <div className="split">
        <Panel
          title="Temperature forecast"
          aside={
            <small>
              {info.weather.isStale
                ? 'Stale'
                : info.weather.provenance.isSyntheticDemo
                  ? 'Demo'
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
      </div>
    </div>
  );
}
