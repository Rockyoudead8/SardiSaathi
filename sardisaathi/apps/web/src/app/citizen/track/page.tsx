'use client';
import { useState } from 'react';
import type { DonationPublicView, PublicIncidentView } from '@sardisaathi/shared-contracts';
import { Panel, Tag, time, human, field, Input } from '@/components/shared/Workspace';
import { useSubmission } from '@/components/shared/Submission';
import { useSession } from '@/lib/auth/session';
import { relief } from '@/lib/api/relief';

const incidentUpdates: Record<PublicIncidentView['status'], string> = {
  REPORTED: 'Report received',
  TRIAGE: 'Coordinator reviewing your report',
  NEEDS_VERIFICATION: 'Report awaiting verification',
  ASSISTANCE_REQUIRED: 'Report verified · awaiting a volunteer',
  VOLUNTEER_ASSIGNED: 'Volunteer assigned',
  IN_PROGRESS: 'Volunteer working on the request',
  RESOLUTION_PENDING_VERIFICATION: 'Volunteer submitted evidence · coordinator reviewing',
  RESOLVED: 'Coordinator verified the assistance',
  DUPLICATE: 'Closed as a duplicate report',
  CANCELLED: 'Report closed',
  UNABLE_TO_RESOLVE: 'Coordinator could not complete this request',
};

export default function Track() {
  const s = useSession(),
    { busy, feedback, run } = useSubmission();
  const [data, set] = useState<DonationPublicView | PublicIncidentView>();
  return (
    <div className="split">
      <Panel title="Track a report or donation">
        <form
          className="stack"
          autoComplete="off"
          onChange={() => set(undefined)}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const id = field(f, 'reference'),
              token = field(f, 'token');
            set(undefined);
            void run(async () =>
              set(
                await relief(s).track(id.startsWith('don-') ? 'donations' : 'incidents', id, token),
              ),
            );
          }}
        >
          <fieldset disabled={busy} className="stack">
            <Input
              label="Reference"
              name="reference"
              placeholder="inc-… or don-…"
              maxLength={64}
              onPaste={(e) => {
                const pair = e.clipboardData.getData('text').trim().split(/\s+/);
                if (pair.length === 2 && /^(inc|don)-[\w-]+$/.test(pair[0])) {
                  e.preventDefault();
                  e.currentTarget.value = pair[0];
                  (e.currentTarget.form!.elements.namedItem('token') as HTMLInputElement).value =
                    pair[1];
                  set(undefined);
                }
              }}
            />
            <Input
              label="Private tracking token"
              name="token"
              type="password"
              maxLength={512}
              autoComplete="off"
            />
            <button className="primary">{busy ? 'Checking…' : 'Check status'}</button>
          </fieldset>
          {feedback}
        </form>
      </Panel>
      <Panel title="Latest update" aside={data && 'donationId' in data ? <Tag value={data.status} /> : undefined}>
        {!data ? (
          <p>Enter both values from your receipt. Keep your tracking token private.</p>
        ) : (
          <div className="stack" role="status">
            {'incidentId' in data ? (
              <>
                <div className="notice">
                  <strong>
                    {data.coordinatorFollowUp ? 'Coordinator following up' : incidentUpdates[data.status]}
                  </strong>
                  {data.coordinatorFollowUp && <p>A volunteer reported an issue with this assignment.</p>}
                </div>
                <b>{data.approximateLocation}</b>
                <p>
                  {data.needTypes.map(human).join(' · ')} · {data.affectedCount} affected
                </p>
                <small>
                  {human(data.sourceType)} · {human(data.priorityLevel)} priority
                </small>
                {data.medicalEscalationRequired && (
                  <p role="alert">For immediate danger, call 112.</p>
                )}
              </>
            ) : (
              <>
                <b>
                  {data.collectionZone} · {human(data.handoverMethod)}
                </b>
                {data.items.map((i) => (
                  <p key={i.category}>
                    {human(i.category)} · {i.quantity} {i.unit}
                  </p>
                ))}
                <p>
                  Verified quantity: {data.verifiedQuantityTotal ?? 0} · {data.pointsCredited ?? 0}{' '}
                  SardiPoints credited
                </p>
                {data.status === 'SUBMITTED' && <small>Registered · awaiting handover</small>}
                {data.status === 'PENDING_VERIFICATION' && (
                  <small>Handover recorded · awaiting authorised verification</small>
                )}
              </>
            )}
            <small>Updated {time(data.updatedAt)}</small>
          </div>
        )}
      </Panel>
    </div>
  );
}
