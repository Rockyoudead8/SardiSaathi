'use client';
import Link from 'next/link';
import { Award, Coffee, Gift } from 'lucide-react';
import { relief } from '@/lib/api/relief';
import { Panel, useData } from './Workspace';

export function RewardOffers() {
  const { data, feedback } = useData((s) => relief(s).catalogue());
  return (
    <Panel title="What your points can get" aside={<span className="demo">Demo offers</span>}>
      {feedback}
      {data?.items.map((item) => {
        const Icon = item.rewardId.includes('chai')
          ? Coffee
          : item.rewardId.includes('badge')
            ? Award
            : Gift;
        return (
          <div className="offer" key={item.rewardId}>
            <span className="task-icon">
              <Icon size={24} aria-hidden="true" />
            </span>
            <div>
              <b>{item.title.replace(' (Simulated Demo)', '')}</b>
              <small>{item.pointsCost} SardiPoints</small>
            </div>
          </div>
        );
      })}
      <small>Illustrative rewards. No commercial partners or redeemable coupons.</small>
      <Link className="link" href="/citizen/rewards">
        View points and history →
      </Link>
    </Panel>
  );
}
