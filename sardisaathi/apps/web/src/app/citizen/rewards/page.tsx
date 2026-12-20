'use client';

import Link from 'next/link';
import { ArrowRight, Award, Coins, Gift, Snowflake } from 'lucide-react';
import { RewardOffers } from '@/components/shared/RewardOffers';
import { Empty, Panel, time, useData } from '@/components/shared/Workspace';
import { relief } from '@/lib/api/relief';

export default function Rewards() {
  const { data: ledger, feedback: ledgerFeedback, s } = useData(
    async (session) => session.isAuthenticated ? relief(session).ledger() : null,
    true,
  );
  const { data: catalogue, feedback: catalogueFeedback } = useData((session) => relief(session).catalogue());

  return (
    <div className="stack">
      <section className="points-hero" aria-label="Your Seva Points">
        <div className="stack">
          <span className="line"><Coins size={20} aria-hidden="true" /> Your Seva Points balance</span>
          {ledger ? <strong className="points-total">{ledger.currentBalance.toLocaleString('en-IN')}</strong> : (
            <p>{s.isAuthenticated ? 'Your balance will appear here.' : 'Sign in from the top bar to see your balance.'}</p>
          )}
          <p>Earn points when a coordinator verifies the supplies you donated. Points have no cash value.</p>
          <Link className="donate-cta" href="/citizen/donations">
            <Snowflake size={19} aria-hidden="true" /> Donate supplies <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <Gift className="points-art" size={112} aria-hidden="true" />
      </section>
      {s.isAuthenticated && ledgerFeedback}
      <Panel title="Explore rewards">
        <p>Illustrative offers only. The brands shown are not partners, and these offers cannot be redeemed.</p>
        {catalogueFeedback}
        {catalogue?.items.length ? <RewardOffers items={catalogue.items} balance={ledger?.currentBalance} /> :
          catalogue && <Empty>No rewards listed.</Empty>}
      </Panel>
      <Panel title="Points activity" aside={<Award size={20} aria-hidden="true" />}>
        {!s.isAuthenticated && <p>Sign in to view your points activity.</p>}
        {ledger?.entries.map((entry) => (
          <div className="row" key={entry.transactionId}>
            <div>
              <strong>{entry.reason}</strong>
              <small>{entry.sourceDonationId && `${entry.sourceDonationId} · `}{time(entry.createdAt)}</small>
            </div>
            <b>{entry.pointsDelta > 0 ? '+' : ''}{entry.pointsDelta}</b>
          </div>
        ))}
        {ledger?.entries.length === 0 && <Empty>No verified credits yet.</Empty>}
      </Panel>
    </div>
  );
}
