'use client';
import { useState } from 'react';
import type { DonationPublicView, PublicIncidentView } from '@sardisaathi/shared-contracts';
import { Panel, Tag, time, human, field, Input } from '@/components/shared/Workspace';
import { useSubmission } from '@/components/shared/Submission';
import { useSession } from '@/lib/auth/session';
import { relief } from '@/lib/api/relief';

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
      <Panel title="Latest update" aside={data && <Tag value={data.status} />}>
        {!data ? (
          <p>Enter both values from your receipt. Keep your tracking token private.</p>
        ) : (
          <div className="stack" role="status">
            {'incidentId' in data ? (
              <>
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
