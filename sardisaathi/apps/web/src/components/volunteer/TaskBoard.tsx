'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Bike, House, PackageOpen, HandHeart } from 'lucide-react';
import type { TaskRecord } from '@sardisaathi/shared-contracts';
import {
  Panel,
  Tag,
  human,
  time,
  Empty,
  useData,
  field,
  Input,
} from '@/components/shared/Workspace';
import { useSubmission } from '@/components/shared/Submission';
import { Gaps } from '@/components/shared/Insights';
import { AREA_OPTIONS, useSession } from '@/lib/auth/session';
import { apiClient } from '@/lib/api/client';
import { relief } from '@/lib/api/relief';
import { upload } from '@/lib/voice/speech';

type View = 'mine' | 'nearby';
const taskIcons = {
  ASSISTANCE: HandHeart,
  DONATION_PICKUP: PackageOpen,
  DONATION_DELIVERY: Bike,
  SHELTER_TRANSFER: House,
};
const area = (id: string) => AREA_OPTIONS.find((a) => a.areaId === id)?.label.split(' (')[0] ?? id;
export function TaskBoard({ view, afterActions }: { view: View; afterActions?: ReactNode }) {
  const { s, data: board, feedback, reload } = useData(apiClient.listNearbyTasks, true);
  const { data: supply, feedback: supplyFeedback } = useData(apiClient.getResourceGaps, true);
  const data = board?.data;
  const [tab, setTab] = useState(view);
  const mine = tab === 'mine';
  const [query, search] = useState(''),
    [priority, filter] = useState(''),
    [selected, pick] = useState('');
  useEffect(() => {
    setTab(view);
    if (view === 'mine') pick(new URLSearchParams(window.location.search).get('task') ?? '');
  }, [view]);
  const details = useRef<HTMLDivElement>(null);
  const assigned = data?.filter(
    (t) => t.assignedVolunteerId === s.userId && !['CANCELLED', 'COMPLETED'].includes(t.status),
  );
  const available = data?.filter((t) => t.status === 'AVAILABLE');
  const list = ((mine ? assigned : available) ?? []).filter(
    (t) =>
      (!priority || priority === t.priorityLevel) &&
      [t.title, human(t.taskType), ...t.needTypes.map(human)]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const current = list.find((t) => t.taskId === selected) ?? list[0];
  function select(id: string) {
    pick(id);
    if (window.innerWidth <= 900) details.current?.scrollIntoView({ behavior: 'smooth' });
  }
  return (
    <div className="stack">
      <DutyControls available={board?.onDuty} dutyArea={board?.dutyArea} reload={reload} />
      <div className="line" aria-label="Work queue">
        <button
          className={mine ? 'primary' : 'quiet'}
          aria-pressed={mine}
          onClick={() => setTab('mine')}
        >
          Active assignments{assigned && ` (${assigned.length})`}
        </button>
        <button
          className={mine ? 'quiet' : 'primary'}
          aria-pressed={!mine}
          onClick={() => setTab('nearby')}
        >
          Available tasks{available && ` (${available.length})`}
        </button>
        <Link className="quiet" href="/citizen/report">
          Report a need
        </Link>
      </div>
      {afterActions}
      {feedback}
      <div className="split">
        <Panel
          title={mine ? 'My assignments' : 'Nearby tasks'}
          aside={
            <small>
              {area(s.areaId)} · {list.length} shown
            </small>
          }
        >
          <div className="filters">
            <input
              type="search"
              aria-label="Search tasks"
              placeholder="Search tasks or supplies"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select aria-label="Priority" value={priority} onChange={(e) => filter(e.target.value)}>
              <option value="">All priorities</option>
              {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((p) => (
                <option key={p} value={p}>
                  {human(p)}
                </option>
              ))}
            </select>
          </div>
          <div className="stack">
            {list.map((t, i) => {
              const Icon = taskIcons[t.taskType];
              return (
                <button
                  className="taskpick stack"
                  key={t.taskId}
                  aria-pressed={current?.taskId === t.taskId}
                  onClick={() => select(t.taskId)}
                >
                  <span className="between">
                    <b className="line">
                      <span className={'task-icon ' + t.taskType}>
                        <Icon aria-hidden="true" size={24} />
                      </span>
                      {i + 1}. {t.title}
                    </b>
                    <Tag value={t.priorityLevel} />
                  </span>
                  <span className="between">
                    <small>
                      {human(t.taskType)} · {time(t.updatedAt)}
                    </small>
                    <Tag value={t.status} />
                  </span>
                </button>
              );
            })}
            {data && !list.length && (
              <Empty>
                {mine ? 'No matching assignments.' : 'No matching tasks.'} Try another area or clear
                the filters.
              </Empty>
            )}
          </div>
        </Panel>
        <div ref={details} className="stack">
          {current && (
            <TaskDetails
              key={current.taskId + current.status}
              task={current}
              refresh={reload}
              openAssignment={async () => {
                await reload();
                search('');
                filter('');
                pick(current.taskId);
                setTab('mine');
              }}
            />
          )}
          {supplyFeedback}
          {supply && <Gaps info={{ updatedAt: supply.data.updatedAt, resourceGaps: supply.data.gaps }} />}
        </div>
      </div>
    </div>
  );
}

function DutyControls({
  available,
  dutyArea,
  reload,
}: {
  available?: boolean;
  dutyArea?: string;
  reload: () => Promise<void>;
}) {
  const s = useSession();
  const { busy, run, feedback } = useSubmission();
  return (
    <section className="shiftbar">
      <div>
        <small>FIELD VOLUNTEER · {area(dutyArea ?? s.areaId)}</small>
        <h2>Your shift</h2>
        <p role="status">
          {available === undefined
            ? 'Set your dispatch area in shift preferences.'
            : available
              ? 'Available for dispatch'
              : 'Off duty · existing assignments stay with you'}
        </p>
      </div>
      <div className="line">
        {available !== undefined && (
          <button
              className="quiet duty-toggle"
              role="switch"
              aria-label="On duty"
              aria-checked={available}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await relief(s).duty(!available);
                await reload();
              })
            }
            >
              <span className="duty-track" aria-hidden="true" />
              {available ? 'Go off duty' : 'Go on duty'}
          </button>
        )}
        <Link className="link" href="/volunteer/profile">
          Shift preferences
        </Link>
      </div>
      {feedback}
    </section>
  );
}

function TaskDetails({
  task: t,
  refresh,
  openAssignment,
}: {
  task: TaskRecord;
  refresh: () => Promise<void>;
  openAssignment: () => Promise<void>;
}) {
  return (
    <div className="stack">
      <Panel title={t.title} aside={<Tag value={t.status} />}>
        <div className="stack">
          <b>
            {area(t.areaId)} · {human(t.priorityLevel)} priority
          </b>
          <p>{t.instructions}</p>
          {!!t.needTypes.length && <p>Needs: {t.needTypes.map(human).join(', ')}</p>}
          <small>
            {human(t.taskType)} · {t.taskId} · {time(t.updatedAt)}
          </small>
          {t.status === 'AVAILABLE' ? (
            <Claim t={t} refresh={refresh} openAssignment={openAssignment} />
          ) : (
            <Assignment
              key={t.status}
              t={t}
              reload={refresh}
            />
          )}
          <details>
            <summary>Progress history</summary>
            {t.progressNotes.map((n, i) => (
              <p className="task" key={i}>
                {n.note}
                <small>
                  {time(n.timestamp)} · {human(n.status)}
                </small>
              </p>
            ))}
          </details>
        </div>
      </Panel>
    </div>
  );
}
function Claim({
  t,
  refresh,
  openAssignment,
}: {
  t: TaskRecord;
  refresh: () => Promise<void>;
  openAssignment: () => Promise<void>;
}) {
  const s = useSession(),
    { busy, feedback, run } = useSubmission();
  const [confirm, set] = useState(false);
  return (
    <div className="stack">
      {feedback}
      {!confirm ? (
        <button className="primary" onClick={() => set(true)}>
          Accept task
        </button>
      ) : (
        <>
          <p>
            Can you safely carry out “{t.title}” in {area(t.areaId)}?
          </p>
          <div className="line">
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const result = await relief(s).accept(t.taskId, true);
                  if (result.assignedVolunteerId !== s.userId || result.status !== 'ACCEPTED')
                    throw Error('Claim not confirmed. Refresh tasks.');
                  await openAssignment();
                })
              }
            >
              Confirm acceptance
            </button>
            <button className="quiet" disabled={busy} onClick={() => set(false)}>
              Go back
            </button>
          </div>
        </>
      )}
      {feedback && (
        <button className="link" onClick={refresh}>
          Refresh task list
        </button>
      )}
    </div>
  );
}
function Assignment({ t, reload }: { t: TaskRecord; reload: () => Promise<void> }) {
  const s = useSession(),
    { run, busy, feedback } = useSubmission();
  const [note, write] = useState(''),
    [unsafe, flag] = useState(false);
  if (t.assignedVolunteerId !== s.userId) return <Empty>Not your assignment.</Empty>;
  if (t.status === 'EVIDENCE_SUBMITTED')
    return <p className="notice">Evidence submitted · awaiting human verification.</p>;
  if (t.status === 'REASSIGNMENT_REQUESTED')
    return (
      <p className="notice">Reassignment requested. Stay safe and contact your coordinator.</p>
    );
  if (!['IN_PROGRESS', 'ACCEPTED'].includes(t.status)) return <Tag value={t.status} />;
  const active = t.status === 'IN_PROGRESS';
  const progress = (status: 'REASSIGNMENT_REQUESTED' | 'IN_PROGRESS') =>
    run(async () => {
      await relief(s).progress(t.taskId, status, note.trim() || undefined);
      await reload();
    });
  return (
    <>
      {t.incidentId && <Directions id={t.incidentId} />}
      {t.donationId && <Handover id={t.donationId} active={active} />}
      <fieldset disabled={busy} className="stack">
        <label>
          {unsafe ? 'Reason for reassignment' : 'Progress note (optional)'}
          <textarea value={note} maxLength={500} onChange={(e) => write(e.target.value)} />
        </label>
        {feedback}
        <button className="quiet" onClick={() => flag(!unsafe)}>
          {unsafe ? 'Back to assignment' : 'Blocked or unsafe?'}
        </button>
        {unsafe ? (
          <>
            <div className="notice danger">
              Move to safety. Call{' '}
              <a href="tel:112" className="underline">
                112
              </a>{' '}
              for immediate danger and contact your coordinator.
            </div>
            <button
              className="primary"
              disabled={!note.trim()}
              onClick={() => progress('REASSIGNMENT_REQUESTED')}
            >
              Request reassignment
            </button>
          </>
        ) : !active ? (
          <button className="primary" onClick={() => progress('IN_PROGRESS')}>
            Start task
          </button>
        ) : (
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void run(async () => {
                const file = f.get('photo');
                if (!(file instanceof File)) throw Error('Select an evidence photo.');
                const resourceUsage = resources.flatMap((itemCategory) => {
                  const quantity = Number(field(f, itemCategory));
                  return quantity
                    ? [
                        {
                          itemCategory,
                          quantity,
                          unit: itemCategory === 'FOOD_PACKETS' ? 'packets' : 'pieces',
                        },
                      ]
                    : [];
                });
                const evidenceObjectKey = await upload(s, file, 'TASK_EVIDENCE');
                await relief(s).complete(t.taskId, {
                  note: note.trim() || undefined,
                  evidenceObjectKey,
                  resourceUsage,
                });
                await reload();
              });
            }}
          >
            <details>
              <summary>Record supplies used</summary>
              <div className="fields">
                {resources.map((k) => (
                  <Input
                    key={k}
                    name={k}
                    type="number"
                    required={false}
                    label={human(k)}
                    min={0}
                    max={10000}
                    placeholder="0"
                  />
                ))}
              </div>
            </details>
            <Input
              label="Evidence photo · up to 5 MB"
              name="photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
            />
            <small>
              Avoid faces and identifying details.{' '}
              {s.apiMode === 'mock'
                ? 'Simulated upload · only a local reference is submitted.'
                : 'The image is stored privately for verification.'}
            </small>
            <button className="primary">Submit evidence for review</button>
          </form>
        )}
      </fieldset>
    </>
  );
}
const resources = [
  'BLANKETS',
  'WARM_CLOTHING',
  'FOOD_PACKETS',
  'JACKETS',
  'THERMAL_WEAR',
  'SWEATERS',
];
function Directions({ id }: { id: string }) {
  const { data, feedback } = useData(async (s) => (await apiClient.getIncident(s, id)).data);
  return (
    <div>
      {feedback}
      {data && (
        <div className="notice">
          <b>{data.approximateLocation}</b>
          <p>{data.exactLandmarkOpsOnly}</p>
          {data.medicalEscalationRequired && (
            <p role="alert">
              Medical escalation required. Contact your coordinator and emergency services.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
function Handover({ id, active }: { id: string; active: boolean }) {
  const { s, data, feedback, busy, run } = useData((s) => relief(s).donation(id));
  if (!data) return feedback;
  return (
    <div className="stack">
      {feedback}
      <b>
        {human(data.handoverMethod)} · {data.collectionZone}
      </b>
      {data.items.map((i) => (
        <span key={i.category}>
          {human(i.category)} · {i.quantity} {i.unit}
        </span>
      ))}
      <Tag value={data.status} />
      {active && data.status === 'SUBMITTED' && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void run(
              () =>
                apiClient.recordHandover(s, id, {
                  receivedAtCollectionPoint: true,
                  note: field(f, 'received'),
                }),
              'Handover recorded for verification.',
            );
          }}
        >
          <Input name="received" label="Items and quantities received" maxLength={500} />
          <label className="line">
            <input required type="checkbox" />
            Received at the collection point
          </label>
          <button className="quiet" disabled={busy}>
            Record handover
          </button>
        </form>
      )}
    </div>
  );
}
