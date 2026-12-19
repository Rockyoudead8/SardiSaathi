'use client';
import Link from 'next/link';
import { apiClient as api } from '@/lib/api/client';
import {
  useData,
  ACTIVE_QUEUE_REFRESH_MS,
  queue,
  tasks,
  Panel,
  IncidentRows,
  Tag,
  human,
  time,
  Empty,
  field,
  Input,
  Form,
} from '@/components/shared/Workspace';
import { HANDOFF_BLOCK_REASONS, type PriorityLevel, type TaskType } from '@sardisaathi/shared-contracts';
export default function Dispatch() {
  const { s, data, run, busy, feedback, live } = useData(async (s) => {
    const [people, jobs, reports] = await Promise.all([
      api.listNearbyVolunteers(s, true),
      tasks(s),
      queue(s),
    ]);
    return {
      people: people.data,
      jobs,
      reports: reports.filter((i) => i.status === 'ASSISTANCE_REQUIRED' && !i.assignedTaskId),
    };
  }, ACTIVE_QUEUE_REFRESH_MS);
  if (!data) return feedback;
  const volunteerName = (id?: string) =>
    data.people.find((person) => person.volunteerId === id)?.displayName ?? id ?? 'Awaiting volunteer';
  const handoffs = data.jobs.filter((task) => task.incidentId && task.status === 'EVIDENCE_SUBMITTED');
  const blocked = data.jobs.filter((task) => task.incidentId && task.status === 'REASSIGNMENT_REQUESTED');
  const otherTasks = data.jobs.filter(
    (task) => !task.incidentId || !['EVIDENCE_SUBMITTED', 'REASSIGNMENT_REQUESTED'].includes(task.status),
  );
  return (
    <fieldset className="stack" disabled={busy}>
      {feedback}
      <small role="status">{live ? 'Live updates connected' : 'Automatic refresh'}</small>
      <div className="two handoff-queues">
        <Panel title="Handoffs awaiting review">
          {handoffs.map((task) => (
            <div className="task stack" key={task.taskId}>
              <strong>{task.title}</strong>
              <small>
                {human(task.priorityLevel)} priority · {volunteerName(task.assignedVolunteerId)}
                {' · Submitted '}{time(task.updatedAt)}
              </small>
              <Link href={'/admin/incidents/' + task.incidentId} className="link">
                Review handoff →
              </Link>
            </div>
          ))}
          {!handoffs.length && <Empty>No handoffs awaiting review.</Empty>}
        </Panel>
        <Panel title="Blocked handoffs">
          {blocked.map((task) => {
            const handoff = task.progressNotes.at(-1)?.handoff;
            return (
              <div className="task stack" key={task.taskId}>
                <strong>{task.title}</strong>
                <p>{handoff?.outcome === 'BLOCKED' ? HANDOFF_BLOCK_REASONS[handoff.reason] : 'Reassignment requested'}</p>
                <small>
                  {human(task.priorityLevel)} priority · {volunteerName(task.assignedVolunteerId)}
                  {' · Reported '}{time(task.updatedAt)}
                </small>
                <Link href={'/admin/incidents/' + task.incidentId} className="link">
                  Review blocked task →
                </Link>
              </div>
            );
          })}
          {!blocked.length && <Empty>No blocked handoffs.</Empty>}
        </Panel>
      </div>
      <Panel title="Ready for dispatch">
        {data.reports.length ? (
          <IncidentRows items={data.reports} />
        ) : (
          <Empty>No verified reports waiting for dispatch.</Empty>
        )}
      </Panel>
      <div className="split">
        <div className="stack">
          <details className="panel">
            <summary>Publish a standalone task</summary>
            <Form
              className="stack"
              submit={(f) =>
                run(
                  () =>
                    api.createTask(s, {
                      areaId: s.areaId,
                      taskType: field(f, 'type') as TaskType,
                      priorityLevel: field(f, 'priority') as PriorityLevel,
                      title: field(f, 'title'),
                      instructions: field(f, 'instructions'),
                    }),
                  'Task published',
                )
              }
            >
              <label>
                Task type
                <select name="type">
                  {['ASSISTANCE', 'DONATION_DELIVERY', 'SHELTER_TRANSFER'].map(
                    (t) => (
                      <option key={t} value={t}>
                        {human(t)}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label>
                Priority
                <select name="priority" aria-label="Task priority" defaultValue="MEDIUM">
                  {['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map((level) => (
                    <option key={level} value={level}>{human(level)}</option>
                  ))}
                </select>
              </label>
              <Input name="title" label="Title" minLength={3} maxLength={160} />
              <Input name="instructions" label="Instructions" minLength={5} maxLength={1500} />
              <button className="primary">Publish task</button>
            </Form>
          </details>
          <Panel title="Task board">
            {otherTasks.map((j) => (
              <div className="task stack" key={j.taskId}>
                <div className="between">
                  <strong>{j.title}</strong>
                  <Tag value={j.status} />
                </div>
                <small>
                  {human(j.priorityLevel)} priority ·{' '}
                  {volunteerName(j.assignedVolunteerId)}{' '}
                  · {time(j.updatedAt)}
                </small>
                <p>{j.instructions}</p>
                <div className="line">
                  {j.incidentId && (
                    <Link href={'/admin/incidents/' + j.incidentId} className="link">
                      Review incident →
                    </Link>
                  )}
                  {['ACCEPTED', 'IN_PROGRESS', 'AVAILABLE', 'REASSIGNMENT_REQUESTED'].includes(
                    j.status,
                  ) && (
                    <button
                      className="quiet"
                      onClick={() => {
                        if (
                          confirm('Cancel the task and release any linked incident for dispatch?')
                        )
                          void run(
                            () => api.reviewTask(s, j.taskId, 'CANCELLED'),
                            'Task cancelled',
                          );
                      }}
                    >
                      Cancel task
                    </button>
                  )}
                  {j.status === 'EVIDENCE_SUBMITTED' && !j.incidentId && (
                    <button
                      className="quiet"
                      onClick={() =>
                        run(async () => {
                          const task = await api.getTask(s, j.taskId);
                          if (!task.evidenceDownloadUrl) throw Error('Evidence unavailable');
                          if (task.evidenceDownloadUrl.startsWith('https://local-s3-stub.invalid/')) {
                            alert('Demo evidence reference · ' + task.evidenceObjectKey);
                            return;
                          }
                          window.open(task.evidenceDownloadUrl, '_blank', 'noopener,noreferrer');
                        }, 'Review the evidence before confirming.')
                      }
                    >
                      Open evidence
                    </button>
                  )}
                  {j.status === 'EVIDENCE_SUBMITTED' && !j.incidentId && (
                    <button
                      className="primary"
                      onClick={() => {
                        if (confirm('Have you checked the evidence and confirmed completion?'))
                          void run(() => api.reviewTask(s, j.taskId, 'COMPLETED'), 'Task verified');
                      }}
                    >
                      Confirm completion
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!otherTasks.length && <Empty>No other tasks in this area.</Empty>}
          </Panel>
        </div>
        <Panel title="Volunteer availability">
          {data.people.map((p) => (
            <div key={p.volunteerId} className="row">
              <div>
                <strong>{p.displayName}</strong>
                <small>{p.skills.join(' · ')}</small>
                <small>
                  {p.resources.join(' · ')} · {time(p.updatedAt)}
                </small>
              </div>
              <div>
                <strong>{p.available ? 'On duty' : 'Off duty'}</strong>
                <small>{p.activeTaskCount} active</small>
              </div>
            </div>
          ))}
          {!data.people.length && <Empty>No volunteers registered in this area.</Empty>}
        </Panel>
      </div>
    </fieldset>
  );
}
