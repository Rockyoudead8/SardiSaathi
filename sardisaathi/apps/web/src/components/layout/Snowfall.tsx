'use client';

import { useEffect, useState, type CSSProperties } from 'react';

const flakeCount = 100;
const flakes = Array.from({ length: flakeCount }, (_, index) => {
  const duration = (9 + (index * 7) % 10) / 1.25;
  const position = (index * 37 + 3) % 100;
  const style = {
    '--flake-x': `${position}%`,
    '--flake-size': `${3 + (index * 3) % 5}px`,
    '--flake-drift': `${(index * 13) % 49 - 24}px`,
    '--flake-duration': `${duration}s`,
    '--flake-delay': `${-duration * (((index * 7 + 1) % flakeCount) / flakeCount)}s`,
  } as CSSProperties;
  return { position, style };
});

export function Snowfall() {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    try { setPaused(sessionStorage.getItem('raahat.snowfall') === 'off'); } catch { /* Storage is optional. */ }
  }, []);

  return (
    <>
      <div className="snowfall" aria-hidden="true" data-paused={paused}>
        {flakes.map(({ position, style }) => (
          <span key={position} style={style} />
        ))}
      </div>
      <button
        type="button"
        className="snowfall-control"
        data-snowing={!paused}
        aria-label="Snowfall"
        aria-pressed={!paused}
        title={paused ? 'Turn snowfall on' : 'Turn snowfall off'}
        onClick={() => {
          setPaused(!paused);
          try { sessionStorage.setItem('raahat.snowfall', paused ? 'on' : 'off'); } catch { /* Storage is optional. */ }
        }}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="m12 1 1 2.4 2.6.2-2 1.7.6 2.5L12 6.4 9.8 7.8l.6-2.5-2-1.7 2.6-.2L12 1Z" />
          <path d="m12 7 4 5h-2l4 4h-2l4 4h-7v2h-2v-2H4l4-4H6l4-4H8l4-5Z" />
          {!paused && (
            <path
              className="snowfall-control-trim"
              d="M10.5 11h3M8.8 15h6.4M7.2 18.5h9.6"
              fill="none"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>
    </>
  );
}
