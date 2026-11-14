import { useEffect, useRef, useState } from 'react';
import { audio } from '../audio';
import { FLOORS, PERSON, STAMP_ORDER, type PortfolioData } from '../content';
import { Engine } from '../engine/Engine';
import { ROOMS } from '../rooms';
import { FLOOR_NO, setSfxHook, stampCount, store, useGame } from '../store';
import { engineRef } from './engineRef';
import { Overlays } from './Overlays';
import { BossHud } from './BossHud';
import { Credits } from './Credits';
import './game.css';
import './overlays.css';

const PART_ICONS: Record<string, [string, string]> = {
  cable: ['🔌', 'Cable from the server room'],
  whisk: ['🥄', 'Whisk from the kitchen'],
  circuit: ['🔲', 'Circuit board from a robot'],
  shell: ['🐞', 'Shell of the giant bug'],
  screwdriver: ['🪛', 'Screwdriver'],
};

export default function Game({ data }: { data: PortfolioData }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const started = useGame((s) => s.ui.started);

  useEffect(() => {
    if (!host.current) return;
    let engine: Engine;
    try {
      engine = new Engine(host.current, data, ROOMS);
    } catch (e) {
      console.error(e);
      setFailed(true);
      return;
    }
    engineRef.current = engine;
    setSfxHook((n) => audio.sfx(n));
    engine.mount('lobby');
    (window as any).__tb = { engine, store };
    // Coming back with the browser's Back button restores this page from the
    // back/forward cache, frozen mid-way through the express lift. Reset it.
    const onPageShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      store.ui({ express: false, fading: false, overlay: null });
      engine.transitioning = false;
      engine.keys.clear();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => {
      window.removeEventListener('pageshow', onPageShow);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  if (failed) return <NoWebGL />;

  return (
    <div className="tb-root">
      <div ref={host} className="tb-canvas" />
      {started ? <Hud /> : <Boot />}
      <Prompt />
      <Banner />
      <Toasts />
      <BossHud />
      <Overlays data={data} />
      <Fade />
      <Express />
      <Credits />
      <Shake />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Boot() {
  const visitor = useGame((s) => s.progress.visitor);
  const visits = useGame((s) => s.progress.visits);
  const stamps = useGame((s) => stampCount(s.progress));
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyR') {
        engineRef.current?.recruiterExpress();
        return;
      }
      if (['Enter', 'Space', 'KeyE'].includes(e.code)) start();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const start = () => {
    if (leaving) return;
    setLeaving(true);
    audio.init();
    audio.sfx('stamp');
    setTimeout(() => engineRef.current?.start(), 650);
  };

  return (
    <div className={`tb-boot ${leaving ? 'leaving' : ''}`}>
      <div className="tb-boot-inner">
        <p className="tb-eyebrow">Not a website. A game.</p>
        <h1>
          The Grand Tour<span>.</span>
        </h1>
        <p className="tb-boot-lede">
          You are about to spawn as a tiny visitor in the lobby of a living apartment building. <strong>Every room is a playable level built out of the work of {PERSON.name}</strong>, {PERSON.title} at {PERSON.company}. Walk, open doors, fix production, cook projects, talk to robots, fight a bug, and earn your way to the roof.
        </p>
        <div className="tb-boot-row">
          <div className="tb-pass">
            <div className="tb-pass-top">
              <span>THE GRAND TOUR / VISITOR PASS</span>
              <span className="tb-marker">✓</span>
            </div>
            <div className="tb-pass-label">VISITOR</div>
            <div className="tb-pass-next">#{visitor.toLocaleString()}</div>
            <div className="tb-pass-label">CLEARANCE LEVEL</div>
            <div className="tb-pass-big">{stamps} / 6</div>
            <div className="tb-pass-label">FLOORS UNLOCKED</div>
            <div className="tb-pass-next">{stamps === 0 ? 'LOBBY ONLY.' : `${stamps + 1} FLOORS.`}</div>
            <div className="tb-pass-bottom">COMPLETE ROOMS TO UNLOCK THE LIFT ↗</div>
          </div>
          <div className="tb-boot-actions">
            <button className="tb-start" onClick={start} autoFocus>
              <span className="tb-blink">▶</span> {visits > 0 ? 'Continue' : 'Press start'}
            </button>
            <button className="tb-express-btn" onClick={() => engineRef.current?.recruiterExpress()}>
              <kbd>R</kbd> Recruiter Express: skip to the one-page résumé
            </button>
            <ul className="tb-controls">
              <li>
                <kbd>WASD</kbd> <kbd>↑↓←→</kbd> walk · tap to walk on mobile
              </li>
              <li>
                <kbd>E</kbd> <kbd>Space</kbd> interact
              </li>
              <li>
                <kbd>Esc</kbd> menu & achievements · <kbd>M</kbd> mute
              </li>
            </ul>
            <p className="tb-small">Sound on for the full effect. Progress saves in your browser.</p>
            <a className="tb-skip" href="/about">
              Prefer a normal website? →
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function Hud() {
  const room = useGame((s) => s.ui.room);
  const stamps = useGame((s) => s.progress.stamps);
  const parts = useGame((s) => s.progress.parts);
  const tools = useGame((s) => s.progress.tools);
  const muted = useGame((s) => s.ui.muted);
  const floor = FLOORS.find((f) => f.id === room);
  const cleared = Boolean(floor?.stamp && stamps[floor.stamp]);
  if (room === 'finale') return null;
  return (
    <>
      <div className="tb-hud-left">
        <div className="tb-brand">THE GRAND TOUR</div>
        <div className="tb-floor">
          <span className="tb-floor-no">{FLOOR_NO[room]}</span>
          <span>
            <strong>{floor?.name}</strong>
            <small>{floor?.tagline}</small>
          </span>
          {cleared && (
            <span className="tb-floor-cleared" title="You've finished this floor">
              <i /> Cleared
            </span>
          )}
        </div>
      </div>
      <div className="tb-hud-right">
        <div className="tb-keycard" title="Keycard stamps">
          <span className="tb-kc-label">KEYCARD</span>
          <div className="tb-stamps">
            {STAMP_ORDER.map((s, i) => (
              <span key={s} className={stamps[s] ? 'on' : ''}>
                {stamps[s] ? '✓' : i + 1}
              </span>
            ))}
          </div>
        </div>
        {(parts.length > 0 || tools.length > 0) && (
          <div className="tb-inv" title="Inventory">
            {[...tools, ...parts].map((p) => (
              <span key={p} title={PART_ICONS[p]?.[1]}>
                {PART_ICONS[p]?.[0]}
              </span>
            ))}
          </div>
        )}
        <div className="tb-hud-btns">
          <button
            onClick={() => {
              store.ui({ muted: !muted });
              audio.setMuted(!muted);
            }}
            aria-label="Toggle sound"
            title="Sound (M)"
          >
            {muted ? '🔇' : '🔊'}
          </button>
          <button onClick={() => engineRef.current?.recruiterExpress()} title="Recruiter Express (R)">
            R
          </button>
          <button onClick={() => store.open({ kind: 'menu' })} aria-label="Menu" title="Menu (Esc)">
            ≡
          </button>
        </div>
      </div>
    </>
  );
}

function Prompt() {
  const prompt = useGame((s) => s.ui.prompt);
  const started = useGame((s) => s.ui.started);
  const overlay = useGame((s) => s.ui.overlay);
  if (!started || overlay || !prompt) return null;
  return (
    <button className="tb-prompt" onClick={() => engineRef.current?.interact()}>
      <kbd>E</kbd> {prompt}
    </button>
  );
}

function Banner() {
  const banner = useGame((s) => s.ui.banner);
  const overlay = useGame((s) => s.ui.overlay);
  if (!banner || overlay) return null;
  return <div className={`tb-banner ${banner.tone}`}>{banner.text}</div>;
}

function Toasts() {
  const toasts = useGame((s) => s.ui.toasts);
  return (
    <div className="tb-toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="tb-toast">
          {t.icon && <span className="tb-toast-icon">{t.icon}</span>}
          <div>
            <strong>{t.title}</strong>
            {t.body && <small>{t.body}</small>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Fade() {
  const fading = useGame((s) => s.ui.fading);
  return <div className={`tb-fade ${fading ? 'on' : ''}`} />;
}

function Express() {
  const express = useGame((s) => s.ui.express);
  if (!express) return null;
  return (
    <div className="tb-express">
      <div className="tb-express-car">
        <div className="tb-express-indicator">
          <span className="tb-floor-no">R</span>
          <span>Express · non-stop to the résumé</span>
        </div>
        <div className="tb-express-text">
          <p className="tb-eyebrow">Recruiter Express</p>
          <h2>
            Delivering one clean page<span>.</span>
          </h2>
          <p>Good call. Everything that matters, on one page. The building stays open if you want to explore later.</p>
          <div className="tb-express-bar">
            <i />
          </div>
        </div>
        <div className="tb-express-doors">
          <span />
          <span />
        </div>
      </div>
    </div>
  );
}

function Shake() {
  const shake = useGame((s) => s.ui.shake);
  useEffect(() => {
    document.documentElement.classList.toggle('tb-shaking', shake > 0.3);
  }, [shake]);
  return null;
}

function NoWebGL() {
  return (
    <div className="tb-boot">
      <div className="tb-boot-inner">
        <p className="tb-eyebrow">The lights won't turn on</p>
        <h1>
          The Grand Tour<span>.</span>
        </h1>
        <p className="tb-boot-lede">Your browser couldn't start WebGL, so the building can't render. The express lift still works.</p>
        <a className="tb-start" href="/resume">
          Take the Recruiter Express →
        </a>
      </div>
    </div>
  );
}
