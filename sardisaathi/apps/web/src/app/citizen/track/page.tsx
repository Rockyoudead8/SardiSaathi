'use client';
import { useState } from 'react';
import type { DonationPublicView, PublicIncidentView } from '@sardisaathi/shared-contracts';
import { Panel, field, Input } from '@/components/shared/Workspace';
import { TrackingUpdate } from '@/components/shared/TrackingUpdate';
import { RewardsLink } from '@/components/shared/RewardOffers';
import { useSubmission } from '@/components/shared/Submission';
import { useSession } from '@/lib/auth/session';
import { relief } from '@/lib/api/relief';

export default function Track() {
  const s = useSession(),
    { busy, feedback, run, clearError } = useSubmission();
  const [data, set] = useState<DonationPublicView | PublicIncidentView>();
  return (
    <div className="split">
      <Panel title="Track a report or donation">
        <form
          className="stack"
          autoComplete="off"
          onChange={() => { set(undefined); clearError(); }}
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
            <p>Paste both values from your receipt into Reference, or enter them separately.</p>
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
                  clearError();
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
      <div className="stack">
        <RewardsLink />
        <Panel title="Latest update">
          {!data ? (
            <p>Enter both values from your receipt. Keep your tracking token private.</p>
          ) : (
            <TrackingUpdate record={data} />
          )}
        </Panel>
      </div>
    </div>
  );
}
