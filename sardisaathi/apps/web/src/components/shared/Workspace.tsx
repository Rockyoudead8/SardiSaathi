'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight, LoaderCircle } from 'lucide-react';
import { useSession, type SessionState } from '@/lib/auth/session';
import { apiClient as api, watchLocalQueue } from '@/lib/api/client';
import type { OperationalIncidentView as Incident, UserRole } from '@sardisaathi/shared-contracts';

export const human = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (x) => x.toUpperCase());
export const time = (v: string, short = false) =>
  new Date(v).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    ...(!short ? { day: 'numeric', month: 'short' } : {}),
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
export const canDispatch = (role: UserRole) => role === 'ADMIN' || role === 'NGO';
export const closed = (i: Incident) =>
  ['RESOLVED', 'DUPLICATE', 'CANCELLED', 'UNABLE_TO_RESOLVE'].includes(i.status);
export const queue = async (s: SessionState) =>
  (await api.listIncidents(s, { areaId: s.areaId })).data.sort(
    (a, b) =>
      Number(closed(a)) - Number(closed(b)) ||
      Number(b.medicalEscalationRequired) - Number(a.medicalEscalationRequired) ||
      b.priorityScore - a.priorityScore,
  );
export const shelters = async (s: SessionState) =>
  (await api.listShelters(s, { areaId: s.areaId })).data.shelters;
export const donations = async (s: SessionState) =>
  (await api.listDonations(s, { areaId: s.areaId })).data;
export const tasks = async (s: SessionState) => (await api.listNearbyTasks(s)).data;
export type Run = (action: () => Promise<unknown>, message?: string) => Promise<boolean>;
export const ACTIVE_QUEUE_REFRESH_MS = 2000;

export function useData<T>(load: (s: SessionState) => Promise<T>, poll: boolean | number = false) {
  const s = useSession(),
    [data, set] = useState<T>(),
    [error, fail] = useState(''),
    [notice, notify] = useState(''),
    [busy, toggle] = useState(false),
    [live, showLive] = useState(false);
  const generation = useRef(0),
    fn = useRef(load),
    pending = useRef(false);
  fn.current = load;
  const invalidate = useCallback(() => {
    generation.current += 1;
  }, []);
  const reload = useCallback(async () => {
    const n = ++generation.current;
    try {
      const value = await fn.current(s);
      if (n === generation.current) {
        set(value);
        fail('');
      }
    } catch (e) {
      if (n === generation.current) fail((e as Error).message);
    }
  }, [s]);
  useEffect(() => {
    let stopped = false;
    let refreshing = false;
    let queued = false;
    let connected = false;
    let lastRefresh = Date.now();
    const refresh = async (initial = false) => {
      if (stopped || (!initial && document.hidden)) return;
      if (pending.current || refreshing) {
        queued = true;
        return;
      }
      queued = false;
      refreshing = true;
      try {
        await reload();
        lastRefresh = Date.now();
      } finally {
        refreshing = false;
        if (queued) {
          queued = false;
          void refresh();
        }
      }
    };
    const onReturn = () => void refresh();
    void refresh(true);
    showLive(false);
    const stopStream = typeof poll === 'number'
      ? watchLocalQueue(s, onReturn, (open) => {
          if (stopped) return;
          connected = open;
          showLive(open);
        })
      : undefined;
    const t = poll ? setInterval(() => {
      if (queued || !connected || Date.now() - lastRefresh >= 10000) void refresh();
    }, typeof poll === 'number' ? poll : 60000) : undefined;
    if (typeof poll === 'number') {
      document.addEventListener('visibilitychange', onReturn);
      window.addEventListener('focus', onReturn);
    }
    return () => {
      stopped = true;
      clearInterval(t);
      stopStream?.();
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
      invalidate();
    };
  }, [reload, poll, invalidate, s]);
  const run: Run = async (action, msg = 'Saved') => {
    if (pending.current) return false;
    pending.current = true;
    toggle(true);
    fail('');
    notify('');
    try {
      await action();
      notify(msg);
      await reload();
      return true;
    } catch (e) {
      fail((e as Error).message);
      return false;
    } finally {
      toggle(false);
      pending.current = false;
    }
  };
  const feedback = error ? (
    <div className="notice danger" role="alert">
      {error}{' '}
      <button className="link" onClick={reload}>
        Reload
      </button>
    </div>
  ) : !data ? (
    <div className="panel loading">
      <LoaderCircle className="animate-spin" size={20} /> Loading area data…
    </div>
  ) : notice ? (
    <div role="status" className="notice">
      {notice}
    </div>
  ) : null;
  return { s, data, run, busy, feedback, reload, live };
}
export function Panel({
  title,
  href,
  children,
  aside,
}: {
  title: string;
  href?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="panel">
      <div className="between panelhead">
        <h2>{title}</h2>
        {href ? (
          <Link className="link" href={href}>
            View all <ArrowRight size={15} />
          </Link>
        ) : (
          aside
        )}
      </div>
      {children}
    </section>
  );
}
export function Tag({ value }: { value: string }) {
  const label = value === 'CRITICAL' ? 'Critical priority'
    : value === 'SEVERE' ? 'Severe alert'
    : human(value);
  return <span className={'tag ' + value}>{label}</span>;
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="empty">{children}</p>;
}
export function IncidentRows({ items }: { items: Incident[] }) {
  if (!items.length) return <Empty>No reports match this view.</Empty>;
  return (
    <div>
      {items.map((i) => (
        <Link key={i.incidentId} className="row incident" href={'/admin/incidents/' + i.incidentId}>
          <div>
            <strong>{i.approximateLocation}</strong>
            <small>
              {i.needTypes.map(human).join(' · ')} · {time(i.createdAt)}
            </small>
          </div>
          <Tag value={i.priorityLevel} />
          <span className="state">
            {i.medicalEscalationRequired && !closed(i) ? 'Medical escalation' : human(i.status)}
          </span>
          <ChevronRight size={16} />
        </Link>
      ))}
    </div>
  );
}
export function Form({
  children,
  submit,
  className = 'fields',
}: {
  children: React.ReactNode;
  submit: (f: FormData) => Promise<boolean>;
  className?: string;
}) {
  return (
    <form
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        if (await submit(new FormData(form))) form.reset();
      }}
    >
      {children}
    </form>
  );
}
export const field = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
export function Input({
  label,
  name,
  type = 'text',
  ...props
}: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label>
      {label}
      <input type={type} name={name} required {...props} />
    </label>
  );
}
