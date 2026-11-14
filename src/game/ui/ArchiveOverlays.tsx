import { useState } from 'react';
import { audio } from '../audio';
import { FIRST_PROGRAM, YEARS } from '../content';
import { store, useGame } from '../store';
import { Modal } from './Modal';

export function YearDial() {
  const visited = useGame((s) => s.progress.yearsVisited);
  const [sel, setSel] = useState(0);
  const n = YEARS.length;
  const pick = (i: number) => {
    audio.sfx('rotate');
    setSel(((i % n) + n) % n);
  };
  return (
    <Modal tone="dark" eyebrow="The archive lift · a dial instead of buttons" title="How far back?">
      <div className="tb-dial-wrap">
        <div className="tb-dial" style={{ ['--rot' as any]: `${(-sel / n) * 360}deg` }}>
          <div className="tb-dial-face">
            {YEARS.map((y, i) => {
              const a = (i / n) * 360;
              return (
                <button
                  key={y.year}
                  className={`tb-dial-year ${i === sel ? 'on' : ''} ${visited.includes(y.year) ? 'seen' : ''}`}
                  style={{ transform: `rotate(${a}deg) translateY(-118px) rotate(${-a}deg) rotate(calc(-1 * var(--rot)))` }}
                  onClick={() => pick(i)}
                >
                  {y.year}
                </button>
              );
            })}
            <div className="tb-dial-hub" />
          </div>
          <div className="tb-dial-pointer">▼</div>
        </div>
        <div className="tb-dial-info">
          <p className="tb-eyebrow">{YEARS[sel].year}</p>
          <h3>{YEARS[sel].title}</h3>
          <p className="tb-small">{sel === 0 ? 'Clean and bright.' : YEARS[sel].light < 0.3 ? 'Dusty and dim. Bring a flashlight (you have one).' : 'A little dustier down here.'}</p>
          <div className="tb-row">
            <button className="tb-btn ghost sm" onClick={() => pick(sel - 1)}>
              ↺
            </button>
            <button className="tb-btn ghost sm" onClick={() => pick(sel + 1)}>
              ↻
            </button>
            <button className="tb-btn" onClick={() => window.dispatchEvent(new CustomEvent('tb:year', { detail: sel }))}>
              Pull the lever ⤓
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function YearMemories({ year }: { year: string }) {
  const y = YEARS.find((yy) => yy.year === year)!;
  return (
    <Modal eyebrow={`The archive · ${y.year}`} title={y.title}>
      <ul className="tb-memories">
        {y.memories.map((m, i) => (
          <li key={i} style={{ animationDelay: `${i * 80}ms` }}>
            {m}
          </li>
        ))}
      </ul>
      <p className="tb-sticky">“{y.lesson}”</p>
      <div className="tb-row">
        {y.link && (
          <a className="tb-btn" href={y.link.href} target="_blank" rel="noopener">
            {y.link.label} ↗
          </a>
        )}
        <button
          className="tb-btn ghost"
          onClick={() => {
            store.close();
            setTimeout(() => store.open({ kind: 'dial' }), 50);
          }}
        >
          Turn the dial again
        </button>
      </div>
    </Modal>
  );
}

export function Crt() {
  return (
    <Modal tone="terminal" eyebrow="The very bottom · one glowing CRT" title="Everyone starts somewhere.">
      <pre className="tb-crt">{FIRST_PROGRAM}</pre>
      <p>Probably not word for word, but every engineer's first program looks something like this: one line of output and one missing semicolon. Everything upstairs started here.</p>
      <div className="tb-row">
        <button className="tb-btn" onClick={() => store.close()}>
          Head back up
        </button>
      </div>
    </Modal>
  );
}
