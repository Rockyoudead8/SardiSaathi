'use client';
import { PrivatePhoto } from '@/components/shared/PhotoAttachment';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { apiClient as api } from '@/lib/api/client';
import {
  useData,
  ACTIVE_QUEUE_REFRESH_MS,
  Panel,
  Tag,
  human,
  time,
  field,
  Input,
  Form,
  closed,
  Empty,
} from '@/components/shared/Workspace';
import { HANDOFF_BLOCK_REASONS, type VerifyIncidentRequest } from '@sardisaathi/shared-contracts';
export default function Review() {
  const { id } = useParams<{ id: string }>();
  const [photo, setPhoto] = useState<{ submission: string; loaded: boolean }>();
  const { s, data, run, busy, feedback } = useData(async (s) => {
    const i = (await api.getIncident(s, id)).data;
    if (i.areaId !== s.areaId) throw Error('Switch to the report’s area to review it.');
    const [task, previousTask, beds] = await Promise.all([
      i.assignedTaskId ? api.getTask(s, i.assignedTaskId) : undefined,
      i.lastBlockedTaskId ? api.getTask(s, i.lastBlockedTaskId) : undefined,
      api.listShelters(s, {
        areaId: s.areaId,
        lat: i.approximateLat,
        lng: i.approximateLng,
        requiredBeds: i.affectedCount,
      }),
    ]);
    return { i, task, previousTask, beds: beds.data };
  }, ACTIVE_QUEUE_REFRESH_MS);
  if (!data) return feedback;
  const { i, task, previousTask, beds } = data;
  const previousAttempt = previousTask?.progressNotes.findLast((entry) => entry.status === 'REASSIGNMENT_REQUESTED');
  const latest = task?.progressNotes.at(-1);
  const handoff = latest?.handoff;
  const reviewingHandoff = task?.status === 'EVIDENCE_SUBMITTED' && handoff?.outcome === 'DELIVERED';
  const evidenceUrl = task?.evidenceDownloadUrl;
  const submission = reviewingHandoff ? `${task.taskId}:${latest?.timestamp}:${task.evidenceObjectKey}` : '';
  const stubPhoto = evidenceUrl?.startsWith('https://local-s3-stub.invalid/');
  const simulatedPhoto = s.apiMode === 'mock' && stubPhoto;
  const photoReady = simulatedPhoto || Boolean(
    evidenceUrl && !stubPhoto && submission && photo?.submission === submission && photo.loaded,
  );
  const options =
    beds.recommendations?.map((r) => r.shelter) ??
    beds.shelters.filter(
      (h) =>
        h.verified &&
        ['OPEN', 'LIMITED'].includes(h.operatingStatus) &&
        h.availableBeds >= i.affectedCount,
    );
  const verify = (decision: VerifyIncidentRequest['decision']) =>
    run(() => api.verifyIncident(s, id, { decision }), 'Review recorded');
  return (
    <fieldset disabled={busy} className="stack">
      <Link href="/admin/incidents" className="link">
        ← Incident queue
      </Link>
      {feedback}
      <div className="split">
        <div className="stack">
          <Panel title={i.approximateLocation} aside={<Tag value={i.priorityLevel} />}>
            <div className="stack">
              <small>
                {id} · {human(i.sourceType)} · {time(i.updatedAt)}
              </small>
              {i.medicalEscalationRequired && (
                <div className="notice danger">
                  Medical escalation flagged · Immediate human review required
                </div>
              )}
              <p>{i.description}</p>
              <strong>
                {i.affectedCount} affected · {i.needTypes.map(human).join(', ')}
              </strong>
              {i.exactLandmarkOpsOnly && <p>{i.exactLandmarkOpsOnly}</p>}
              {i.transcriptText && <blockquote>{i.transcriptText}</blockquote>}
              <PrivatePhoto url={i.photoUrl} />
              {i.voiceAudioPresignedUrl && <audio controls src={i.voiceAudioPresignedUrl} />}
              <h3>Priority factors · {i.priorityScore}</h3>
              <ul>
                {i.priorityReasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              {i.possibleDuplicateIds.map((d) => (
                <Link key={d} className="link" href={'/admin/incidents/' + d}>
                  Check possible duplicate {d}
                </Link>
              ))}
            </div>
          </Panel>
          {task && (
            <Panel title={task.title} aside={<Tag value={task.status} />}>
              <div className="stack">
                <p>{task.instructions}</p>
                {task.status === 'REASSIGNMENT_REQUESTED' && (
                  <div className="notice stack">
                    <strong>{handoff?.outcome === 'BLOCKED' ? HANDOFF_BLOCK_REASONS[handoff.reason] : 'Reassignment requested'}</strong>
                    <small>Assigned volunteer · {task.assignedVolunteerId} · {time(task.updatedAt)}</small>
                    <p>Review the volunteer’s update before reopening the report for a new dispatch.</p>
                    <button
                      className="quiet"
                      onClick={() => {
                        if (confirm('Cancel this assignment and return the report to Ready for dispatch?')) {
                          void run(
                            () => api.reviewTask(s, task.taskId, 'CANCELLED'),
                            'Report reopened for dispatch',
                          );
                        }
                      }}
                    >
                      Return to dispatch
                    </button>
                  </div>
                )}
                {reviewingHandoff && (
                  <div className="notice stack">
                    <strong>Volunteer reported a completed handoff</strong>
                    <small>Submitted by {task.assignedVolunteerId} · {time(task.updatedAt)}</small>
                    {!!task.resourceUsage?.length && (
                      <ul>
                        {task.resourceUsage.map((item, index) => (
                          <li key={index}>
                            {human(item.itemCategory)} · {item.quantity}{' '}
                            {item.quantity === 1 && item.unit === 'pieces' ? 'piece' : item.unit}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                {task.progressNotes.map((n, j) => (
                  <p key={j}>
                    <small>{time(n.timestamp)}</small>
                    {n.note}
                  </p>
                ))}
                {task.evidenceDownloadUrl?.startsWith('https://local-s3-stub.invalid/') && (
                  <p>Demo evidence reference · {task.evidenceObjectKey}</p>
                )}
                {reviewingHandoff && evidenceUrl && !stubPhoto && (
                  <HandoffReviewPhoto
                    key={'photo:' + submission}
                    url={evidenceUrl}
                    onAvailability={(loaded) => setPhoto((current) =>
                      current?.submission === submission && current.loaded === loaded
                        ? current
                        : { submission, loaded },
                    )}
                  />
                )}
                {task.evidenceDownloadUrl && !task.evidenceDownloadUrl.startsWith('https://local-s3-stub.invalid/') && (
                  <a
                    className="link"
                    href={task.evidenceDownloadUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Review private evidence ↗
                  </a>
                )}
                {task.status === 'EVIDENCE_SUBMITTED' && (
                  <Form
                    key={'approval:' + (submission || latest?.timestamp)}
                    className="stack"
                    submit={() =>
                      run(
                        () => api.updateIncidentStatus(s, id, {
                          status: 'RESOLVED',
                          ...(reviewingHandoff ? { reviewedHandoffAt: latest?.timestamp } : {}),
                        }),
                        'Assistance verified',
                      )
                    }
                  >
                    {reviewingHandoff && !photoReady && (
                      <p className="notice">
                        {!evidenceUrl || stubPhoto ||
                          (photo?.submission === submission && photo.loaded === false)
                          ? 'The photo is unavailable. Refresh the evidence or request follow-up.'
                          : 'Loading the handoff photo…'}
                      </p>
                    )}
                    <label className="handoff-confirmation">
                      <input required type="checkbox" disabled={reviewingHandoff && !photoReady} />
                      I reviewed the evidence and confirm assistance was delivered.
                    </label>
                    <div className="line">
                      <button type="submit" className="primary" disabled={reviewingHandoff && !photoReady}>
                        Verify resolution
                      </button>
                    </div>
                  </Form>
                )}
                {task.status === 'EVIDENCE_SUBMITTED' && (
                  <details>
                    <summary>Request follow-up</summary>
                    <Form
                      className="stack"
                      submit={(f) => run(
                        () => api.reviewTask(s, task.taskId, 'IN_PROGRESS', field(f, 'followUp')),
                        'Returned for follow-up',
                      )}
                    >
                      <Input name="followUp" label="What should the volunteer check or add?" maxLength={500} />
                      <button className="quiet">Send follow-up request</button>
                    </Form>
                  </details>
                )}
              </div>
            </Panel>
          )}
        </div>
        <div className="stack">
          {previousAttempt && (
            <Panel title="Previous blocked handoff">
              <div className="stack">
                <strong>
                  {previousAttempt.handoff?.outcome === 'BLOCKED'
                    ? HANDOFF_BLOCK_REASONS[previousAttempt.handoff.reason]
                    : 'Reassignment requested'}
                </strong>
                <p>{previousAttempt.note}</p>
                <small>Reported {time(previousAttempt.timestamp)}</small>
              </div>
            </Panel>
          )}
          <Panel title="Review & dispatch">
            <div className="stack">
              <Tag value={i.status} />
              {['TRIAGE', 'REPORTED', 'NEEDS_VERIFICATION'].includes(i.status) && (
                <>
                  {i.status === 'REPORTED' && (
                    <button
                      className="quiet"
                      onClick={() =>
                        run(
                          () => api.updateIncidentStatus(s, id, { status: 'TRIAGE' }),
                          'Triage started',
                        )
                      }
                    >
                      Start triage
                    </button>
                  )}
                  <button className="primary" onClick={() => verify('VERIFY')}>
                    Verify report
                  </button>
                  <button className="quiet" onClick={() => verify('ESCALATE_MEDICAL')}>
                    Verify & flag medical escalation
                  </button>
                  <details>
                    <summary>Close without dispatch</summary>
                    <Form
                      className="stack"
                      submit={(f) =>
                        run(
                          () =>
                            api.verifyIncident(s, id, {
                              decision: field(f, 'reason') as VerifyIncidentRequest['decision'],
                              note: field(f, 'note'),
                            }),
                          'Report closed',
                        )
                      }
                    >
                      <select name="reason" aria-label="Closure reason">
                        <option value="REJECT">Reject</option>
                        <option value="MARK_DUPLICATE">Duplicate</option>
                      </select>
                      <Input name="note" label="Review note" />
                      <button className="quiet">Confirm closure</button>
                    </Form>
                  </details>
                </>
              )}
              {!task && i.status === 'ASSISTANCE_REQUIRED' && (
                <Form
                  className="stack"
                  submit={(f) =>
                    run(
                      () =>
                        api.createTask(s, {
                          incidentId: id,
                          areaId: s.areaId,
                          taskType: 'ASSISTANCE',
                          title: field(f, 'title'),
                          instructions: field(f, 'instructions'),
                          needTypes: i.needTypes,
                          priorityLevel: i.priorityLevel,
                        }),
                      'Task published for volunteer acceptance',
                    )
                  }
                >
                  <Input
                    name="title"
                    label="Task title"
                    minLength={3}
                    maxLength={160}
                    defaultValue={i.needTypes.map(human).join(' & ') + ' assistance'}
                  />
                  <label>
                    Instructions
                    <textarea required minLength={5} maxLength={1500} name="instructions" />
                  </label>
                  <small>Keep personal details out of the volunteer feed.</small>
                  <button className="primary">Publish task</button>
                </Form>
              )}
              {task && !closed(i) && (
                <Link href="/admin/volunteers" className="link">
                  Track dispatch →
                </Link>
              )}
            </div>
          </Panel>
          {!closed(i) && (
            <Panel title="Shelter options">
              {options.length ? (
                <Form
                  className="stack"
                  submit={(f) =>
                    run(
                      () =>
                        api.reserveShelterBeds(s, field(f, 'shelter'), {
                          incidentId: id,
                          bedsRequested: Number(field(f, 'beds')),
                        }),
                      'Reservation confirmed',
                    )
                  }
                >
                  <label>
                    Verified shelters
                    <select name="shelter">
                      {options.map((h) => (
                        <option key={h.shelterId} value={h.shelterId}>
                          {h.name} · {h.availableBeds} beds
                        </option>
                      ))}
                    </select>
                  </label>
                  <Input
                    type="number"
                    label="Beds requested"
                    min="1"
                    max="20"
                    name="beds"
                    defaultValue={Math.min(i.affectedCount, 20)}
                  />
                  <button className="quiet">Reserve beds</button>
                </Form>
              ) : (
                <Empty>No suitable beds listed.</Empty>
              )}
            </Panel>
          )}
        </div>
      </div>
    </fieldset>
  );
}

function HandoffReviewPhoto({
  url,
  onAvailability,
}: {
  url: string;
  onAvailability: (loaded: boolean) => void;
}) {
  const [firstUrl] = useState(url);
  const [loadedUrl, setLoadedUrl] = useState<string>();
  const [failed, setFailed] = useState(false);
  // Keep displaying the reviewed photo while polling replaces its expiring URL.
  const source = loadedUrl ?? (failed ? url : firstUrl);

  return (
    // Keep private evidence in the browser rather than sending it to the image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="handoff-photo"
      src={source}
      referrerPolicy="no-referrer"
      alt="Submitted handoff photo"
      onLoad={() => {
        setLoadedUrl(source);
        onAvailability(true);
      }}
      onError={() => {
        setFailed(true);
        setLoadedUrl(undefined);
        onAvailability(false);
      }}
    />
  );
}
