import { useEffect, useState } from 'react';
import { BUG_SCROLL } from '../content';
import { useGame } from '../store';
import { Modal } from './Modal';

const ABILITIES = [
  { k: 'breakpoint', key: '1', icon: '⏸', name: 'Breakpoint', desc: 'Freeze it' },
  { k: 'logs', key: '2', icon: '🔦', name: 'Logs', desc: 'Reveal weak spots' },
  { k: 'duck', key: '3', icon: '🐤', name: 'Rubber duck', desc: '−⅓ health' },
  { k: 'restart', key: '4', icon: '⟲', name: 'Restart', desc: 'Never works' },
] as const;

const fire = (k: string) => window.dispatchEvent(new CustomEvent('tb:ability', { detail: k }));

export function BossHud() {
  const boss = useGame((s) => s.ui.boss);
  const room = useGame((s) => s.ui.room);
  const overlay = useGame((s) => s.ui.overlay);
  const [flash, setFlash] = useState(0);

  useEffect(() => {
    const on = () => setFlash((f) => f + 1);
    window.addEventListener('tb:flash', on);
    return () => window.removeEventListener('tb:flash', on);
  }, []);

  if (room !== 'boiler') return null;
  return (
    <>
      {flash > 0 && <div key={flash} className="tb-flash" />}
      {boss.active && !overlay && (
        <>
          <div className="tb-boss-top">
            <div className="tb-boss-name">
              <span>THE GIANT BUG</span>
              <small>{boss.frozen > 0 ? '⏸ suspended at breakpoint' : boss.logs > 0 ? '🔦 weak spots exposed' : 'NullPointerException · Lv. 99'}</small>
            </div>
            <div className="tb-hp">
              <div className="tb-hp-fill" style={{ width: `${boss.hp}%` }} />
              <span>{Math.ceil(boss.hp)} / 100</span>
            </div>
            <div className="tb-hearts">
              {[0, 1, 2].map((i) => (
                <span key={i} className={i < boss.playerHp ? 'on' : ''}>
                  ♥
                </span>
              ))}
            </div>
          </div>
          {boss.speech && <div className="tb-boss-speech">{boss.speech}</div>}
          <div className="tb-abilities">
            {ABILITIES.map((a) => {
              const c = boss.cooldowns[a.k];
              return (
                <button key={a.k} className={`tb-ability ${c > 0 ? 'cooling' : ''}`} onClick={() => fire(a.k)} title={`${a.name}: ${a.desc}`}>
                  <span className="tb-ab-cd" style={{ height: `${c * 100}%` }} />
                  <span className="tb-ab-icon">{a.icon}</span>
                  <span className="tb-ab-name">{a.name}</span>
                  <kbd>{a.key}</kbd>
                </button>
              );
            })}
            <button className="tb-ability attack" onClick={() => fire('melee')} title="Patch (Space)">
              <span className="tb-ab-icon">⚔</span>
              <span className="tb-ab-name">Patch</span>
              <kbd>Space</kbd>
            </button>
          </div>
        </>
      )}
    </>
  );
}

export function Scroll() {
  return (
    <Modal eyebrow="Dropped by the giant bug" title={BUG_SCROLL.title}>
      <div className="tb-scroll">
        <p className="tb-scroll-sub">{BUG_SCROLL.subtitle}</p>
        {BUG_SCROLL.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <div className="tb-row">
        <a className="tb-btn" href={BUG_SCROLL.link} target="_blank" rel="noopener">
          The full role ↗
        </a>
      </div>
    </Modal>
  );
}
