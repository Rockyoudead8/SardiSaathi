'use client';
import Link from 'next/link';
import { apiClient as api } from '@/lib/api/client';
import {
  useData,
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
import type { TaskType } from '@sardisaathi/shared-contracts';
export default function Dispatch() {
  const { s, data, run, busy, feedback } = useData(async (s) => {
    const [people, jobs, reports] = await Promise.all([
      api.listNearbyVolunteers(s),
      tasks(s),
      queue(s),
    ]);
    return {
      people: people.data,
      jobs,
      reports: reports.filter((i) => i.status === 'ASSISTANCE_REQUIRED' && !i.assignedTaskId),
    };
  }, true);
  if (!data) return feedback;
  return (
    <fieldset className="stack" disabled={busy}>
      {feedback}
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
                  {['ASSISTANCE', 'DONATION_PICKUP', 'DONATION_DELIVERY', 'SHELTER_TRANSFER'].map(
                    (t) => (
                      <option key={t} value={t}>
                        {human(t)}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <Input name="title" label="Title" minLength={3} maxLength={160} />
              <Input name="instructions" label="Instructions" minLength={5} maxLength={1500} />
              <button className="primary">Publish task</button>
            </Form>
          </details>
          <Panel title="Task board">
            {data.jobs.map((j) => (
              <div className="task stack" key={j.taskId}>
                <div className="between">
                  <strong>{j.title}</strong>
                  <Tag value={j.status} />
                </div>
                <small>
                  {human(j.priorityLevel)} priority ·{' '}
                  {data.people.find((p) => p.volunteerId === j.assignedVolunteerId)?.displayName ||
                    j.assignedVolunteerId ||
                    'Awaiting volunteer'}{' '}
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
                            alert('Local evidence reference · ' + task.evidenceObjectKey);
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
            {!data.jobs.length && <Empty>No tasks in this area.</Empty>}
          </Panel>
        </div>
        <Panel title="Available volunteers">
          {data.people.map((p) => (
            <div key={p.volunteerId} className="row">
              <div>
                <strong>{p.displayName}</strong>
                <small>{p.skills.join(' · ')}</small>
                <small>
                  {p.resources.join(' · ')} · {time(p.updatedAt)}
                </small>
              </div>
              <b>{p.activeTaskCount} active</b>
            </div>
          ))}
          {!data.people.length && <Empty>No volunteers available.</Empty>}
        </Panel>
      </div>
    </fieldset>
  );
}
