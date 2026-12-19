'use client';
import Link from 'next/link';
import { ArrowRight, Gift } from 'lucide-react';
import type { RewardCatalogueItem } from '@sardisaathi/shared-contracts';

const brands: Record<string, { name: string; theme: string }> = {
  'demo-zomato': { name: 'Zomato', theme: 'meal' },
  'demo-zepto': { name: 'Zepto', theme: 'grocery' },
  'demo-itc': { name: 'ITC', theme: 'pantry' },
};

export function RewardsLink() {
  return (
    <Link className="rewards-link" href="/citizen/rewards">
      <Gift size={22} aria-hidden="true" />
      <span><strong>Seva Points</strong><small>Check your balance, history and demo offers</small></span>
      <ArrowRight size={19} aria-hidden="true" />
    </Link>
  );
}

export function RewardOffers({ items, balance }: { items: RewardCatalogueItem[]; balance?: number }) {
  return (
    <div className="reward-grid">
      {items.map((item) => {
        const brand = brands[item.rewardId];
        return (
          <article className="reward-card" key={item.rewardId}>
            <div className={`reward-banner ${brand?.theme ?? 'community'}`}>
              <strong>{brand?.name ?? 'Community rewards'}</strong>
              <span>Mock offer</span>
            </div>
            <div className="stack reward-body">
              <h3>{item.title.replace(' (Simulated Demo)', '')}</h3>
              <p>{item.description}</p>
              <b>{item.pointsCost} Seva Points</b>
              {balance !== undefined && balance < item.pointsCost && (
                <small>{item.pointsCost - balance} more points at the example price</small>
              )}
              <details>
                <summary>Preview offer</summary>
                <p>{item.disclaimer}</p>
              </details>
            </div>
          </article>
        );
      })}
    </div>
  );
}
