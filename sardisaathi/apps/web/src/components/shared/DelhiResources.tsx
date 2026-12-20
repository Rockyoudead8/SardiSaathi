'use client';

import { useId, useState } from 'react';
import { ArrowUpRight, Landmark, Pause, Play } from 'lucide-react';
import type { UserRole } from '@sardisaathi/shared-contracts';
import { delhiResources } from '@/lib/delhi-resources';
import styles from './DelhiResources.module.css';

export function DelhiResources({ role }: { role: UserRole }) {
  const [paused, setPaused] = useState(false);
  const heading = useId();
  const resources = delhiResources.filter((resource) => resource.roles.includes(role));

  return (
    <section className={styles.section} aria-labelledby={heading} data-paused={paused}>
      <div className={styles.header}>
        <div className={styles.badge}><Landmark size={20} aria-hidden="true" /></div>
        <div>
          <h2 id={heading}>Delhi Government Resources</h2>
          <p>Official links for winter relief and emergency support.</p>
        </div>
        <button className={`quiet ${styles.toggle}`} type="button" onClick={() => setPaused(!paused)}>
          {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
          {paused ? 'Play' : 'Pause'}
        </button>
      </div>
      <div className={styles.viewport}>
        <div className={styles.track}>
          {[false, true].map((copy) => (
            <ul className={copy ? `${styles.list} ${styles.copy}` : styles.list}
              key={String(copy)} role="list" aria-hidden={copy || undefined}>
              {resources.map(({ title, description, url, icon: Icon }) => (
                <li key={title}>
                  <a
                    className={styles.card}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={copy ? -1 : undefined}
                    onMouseDown={copy ? (event) => event.preventDefault() : undefined}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(':focus-visible')) {
                        event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                      }
                    }}
                  >
                    <span className={styles.icon}><Icon size={19} aria-hidden="true" /></span>
                    <span className={styles.details}>
                      <strong>{title}</strong>
                      <small>{description}</small>
                    </span>
                    <ArrowUpRight className={styles.arrow} size={16} aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
