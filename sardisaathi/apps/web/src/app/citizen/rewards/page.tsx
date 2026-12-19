'use client';
import { Award } from 'lucide-react';
import { Panel, time, useData, Empty } from '@/components/shared/Workspace';
import { relief } from '@/lib/api/relief';
export default function Rewards() {
  const { data, feedback } = useData(async (s) => {
    const api = relief(s);
    const [ledger, catalogue] = await Promise.all([
      s.isAuthenticated ? api.ledger() : undefined,
      api.catalogue(),
    ]);
    return { ledger, catalogue };
  }, true);
  if (!data) return feedback;
  const { ledger, catalogue } = data;
  return (
    <div className="stack">
      {feedback}
      <div className="split">
        <Panel title="SardiPoints">
          {ledger ? (
            <div className="stack">
              <div className="voicebox between">
                <strong className="text-3xl">{ledger.currentBalance} points</strong>
                {ledger.entries.some((e) => e.pointsDelta > 0) && (
                  <span className="line">
                    <Award size={20} />
                    Verified contributor
                  </span>
                )}
              </div>
              <small>Only verified contributions earn points. Points have no cash value.</small>
              <h3>Points history</h3>
              {ledger.entries.map((e) => (
                <div className="row" key={e.transactionId}>
                  <div>
                    {e.reason}
                    <small>
                      {e.sourceDonationId} · {time(e.createdAt)}
                    </small>
                  </div>
                  <b>
                    {e.pointsDelta > 0 ? '+' : ''}
                    {e.pointsDelta}
                  </b>
                </div>
              ))}
              {!ledger.entries.length && <Empty>No verified credits yet.</Empty>}
            </div>
          ) : (
            <p>Sign in to view your points and history.</p>
          )}
        </Panel>
        <Panel title="Rewards catalogue" aside={<span className="demo">Simulated</span>}>
          <small>Demo only · No real redemption or brand partnerships.</small>
          {catalogue.items.map((i) => (
            <div className="row" key={i.rewardId}>
              <div>
                <strong>{i.title}</strong>
                <small>{i.description}</small>
              </div>
              <b>{i.pointsCost} pts</b>
            </div>
          ))}
          {!catalogue.items.length && <Empty>No demo rewards listed.</Empty>}
        </Panel>
      </div>
    </div>
  );
}
