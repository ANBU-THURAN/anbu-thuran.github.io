import { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../audio';
import { SYSTEMS, type SystemInfo } from '../content';
import { store, useGame } from '../store';
import { session } from '../rooms/shared';
import { Modal } from './Modal';

// connection bits
const N = 1,
  E = 2,
  S = 4,
  W = 8;
const COLS = 6;
const ROWS = 4;
const SRC = { c: 0, r: 1 }; // enters from the west
const SINK = { c: 5, r: 2 }; // exits to the east

const rot = (m: number) => ((m << 1) | (m >> 3)) & 15;
const rotN = (m: number, n: number) => {
  for (let i = 0; i < n; i++) m = rot(m);
  return m;
};

interface Tile {
  base: number;
  turns: number;
  sys?: SystemInfo;
  onPath: boolean;
}

// solution path: [col,row,mask]
const PATH: [number, number, number][] = [
  [0, 1, W | E],
  [1, 1, W | S],
  [1, 2, N | E],
  [2, 2, W | E],
  [3, 2, W | N],
  [3, 1, S | E],
  [4, 1, W | S],
  [4, 2, N | E],
  [5, 2, W | E],
];
const SYS_SLOTS = [0, 2, 3, 5, 6, 8]; // which path cells carry a named system

function makeBoard(): Tile[] {
  const tiles: Tile[] = [];
  const pieces = [W | E, N | E, N | E | S, N | S];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) tiles.push({ base: pieces[Math.floor(Math.random() * pieces.length)], turns: 0, onPath: false });
  PATH.forEach(([c, r, m], i) => {
    const slot = SYS_SLOTS.indexOf(i);
    tiles[r * COLS + c] = { base: m, turns: 0, onPath: true, sys: slot >= 0 ? SYSTEMS[slot] : undefined };
  });
  // scramble every tile, guaranteeing the path is broken
  tiles.forEach((t) => (t.turns = 1 + Math.floor(Math.random() * 3)));
  return tiles;
}

function flow(tiles: Tile[]) {
  const mask = (c: number, r: number) => rotN(tiles[r * COLS + c].base, tiles[r * COLS + c].turns % 4);
  const lit = new Set<number>();
  let solved = false;
  if (!(mask(SRC.c, SRC.r) & W)) return { lit, solved };
  const q = [[SRC.c, SRC.r]];
  lit.add(SRC.r * COLS + SRC.c);
  while (q.length) {
    const [c, r] = q.shift()!;
    const m = mask(c, r);
    if (c === SINK.c && r === SINK.r && m & E) solved = true;
    const dirs: [number, number, number, number][] = [
      [N, 0, -1, S],
      [E, 1, 0, W],
      [S, 0, 1, N],
      [W, -1, 0, E],
    ];
    for (const [bit, dc, dr, opp] of dirs) {
      if (!(m & bit)) continue;
      const nc = c + dc,
        nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const id = nr * COLS + nc;
      if (lit.has(id)) continue;
      if (mask(nc, nr) & opp) {
        lit.add(id);
        q.push([nc, nr]);
      }
    }
  }
  return { lit, solved };
}

function PipeSvg({ mask, lit }: { mask: number; lit: boolean }) {
  const col = lit ? '#7dffc8' : '#4b5d5a';
  const glow = lit ? 'drop-shadow(0 0 4px #7dffc8)' : 'none';
  const arm = (d: string) => <path d={d} stroke={col} strokeWidth={14} strokeLinecap="butt" fill="none" />;
  return (
    <svg viewBox="0 0 100 100" style={{ filter: glow }}>
      {mask & N ? arm('M50 50 L50 0') : null}
      {mask & E ? arm('M50 50 L100 50') : null}
      {mask & S ? arm('M50 50 L50 100') : null}
      {mask & W ? arm('M50 50 L0 50') : null}
      <circle cx="50" cy="50" r="12" fill={col} />
    </svg>
  );
}

export function PipePuzzle() {
  const solvedBefore = useGame((s) => !!s.progress.stamps.server);
  const [tiles, setTiles] = useState<Tile[]>(() => {
    const b = makeBoard();
    if (solvedBefore) b.forEach((t) => (t.turns = t.onPath ? 0 : t.turns));
    return b;
  });
  const [inspect, setInspect] = useState<SystemInfo | null>(null);
  const [typed, setTyped] = useState(0);
  const [now, setNow] = useState(performance.now());
  const [done, setDone] = useState(solvedBefore);
  const start = useRef(session.incidentStart || performance.now());
  const { lit, solved } = useMemo(() => flow(tiles), [tiles]);

  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 250);
    return () => clearInterval(id);
  }, []);

  // typewriter for the inspector
  useEffect(() => {
    if (!inspect) return;
    setTyped(0);
    const total = inspect.lines.join('\n').length;
    const id = setInterval(() => {
      setTyped((t) => {
        if (t >= total) {
          clearInterval(id);
          return t;
        }
        if (t % 3 === 0) audio.sfx('type');
        return t + 3;
      });
    }, 16);
    return () => clearInterval(id);
  }, [inspect]);

  useEffect(() => {
    if (solved && !done) {
      setDone(true);
      const ms = performance.now() - start.current;
      session.incidentSolvedMs = ms;
      audio.sfx('success');
      setTimeout(() => {
        store.stamp('server');
        store.achieve('incident');
        if (ms < 90000) store.achieve('fastfix');
      }, 600);
    }
  }, [solved, done]);

  const turn = (i: number) => {
    if (done) return;
    audio.sfx('rotate');
    setTiles((ts) => ts.map((t, j) => (j === i ? { ...t, turns: t.turns + 1 } : t)));
    const t = tiles[i];
    if (t.sys) setInspect(t.sys);
  };

  const autoFix = () => {
    setTiles((ts) => ts.map((t) => (t.onPath ? { ...t, turns: Math.ceil(t.turns / 4) * 4 } : t)));
  };

  const elapsed = Math.max(0, (done && session.incidentSolvedMs ? session.incidentSolvedMs : now - start.current) / 1000);
  const mm = Math.floor(elapsed / 60);
  const ss = String(Math.floor(elapsed % 60)).padStart(2, '0');
  const waiting = done ? 0 : 4000 + Math.floor(elapsed * 11);
  const text = inspect ? inspect.lines.join('\n').slice(0, typed) : '';

  return (
    <Modal tone="terminal" wide="xl" eyebrow={`Incident #4812 · ${done ? 'resolved' : 'SEV-1 · ongoing'}`} title={done ? 'Incident resolved.' : 'Production is down.'}>
      <div className="tb-pipes-head">
        <span className={done ? 'ok' : 'bad'}>{done ? '● OPERATIONAL' : '● OUTAGE'}</span>
        <span>
          elapsed {mm}:{ss}
        </span>
        <span>{waiting.toLocaleString()} users waiting</span>
      </div>
      <div className="tb-pipes">
        <div className="tb-board-wrap">
          <div className="tb-src">REQUESTS ▶</div>
          <div className="tb-board" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
            {tiles.map((t, i) => {
              const isLit = lit.has(i);
              return (
                <button
                  key={i}
                  className={`tb-tile ${t.sys ? 'sys' : ''} ${isLit ? 'lit' : ''}`}
                  onClick={() => turn(i)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    if (t.sys) setInspect(t.sys);
                  }}
                  aria-label={t.sys ? `${t.sys.name}, rotate` : 'pipe, rotate'}
                >
                  <span className="tb-tile-pipe" style={{ transform: `rotate(${t.turns * 90}deg)` }}>
                    <PipeSvg mask={t.base} lit={isLit} />
                  </span>
                  {t.sys && <span className="tb-tile-label">{t.sys.name}</span>}
                </button>
              );
            })}
          </div>
          <div className="tb-sink">▶ USERS</div>
        </div>
        <div className="tb-inspector">
          {done ? (
            <div className="tb-term-out">
              <p className="ok">$ incident close #4812</p>
              <p>Incident resolved. Mean time to recovery: {mm}m {ss}s.</p>
              <p>Better than most on-call engineers.</p>
              <p className="dim">Each segment you rotated is a real system Anbu works on. Click any labelled tile to read its case file.</p>
              {inspect && (
                <>
                  <p className="ok">$ cat {inspect.id}.md</p>
                  {inspect.lines.map((l, i) => (
                    <p key={i}>{l}</p>
                  ))}
                  <a className="tb-btn ghost sm" href={inspect.link} target="_blank" rel="noopener">
                    Full case ↗
                  </a>
                </>
              )}
            </div>
          ) : inspect ? (
            <div className="tb-term-out">
              <p className="ok">
                $ inspect {inspect.name} <span className="dim">[{inspect.short}]</span>
              </p>
              <pre>{text}</pre>
              {typed >= inspect.lines.join('\n').length && (
                <a className="tb-btn ghost sm" href={inspect.link} target="_blank" rel="noopener">
                  Full case ↗
                </a>
              )}
            </div>
          ) : (
            <div className="tb-term-out">
              <p className="ok">$ runbook --incident 4812</p>
              <p>Requests are piling up against a broken pipeline.</p>
              <p>
                <strong>Click a tile to rotate it.</strong> Connect REQUESTS to USERS.
              </p>
              <p className="dim">Every labelled segment is a real system. Rotating it opens its case file here. Right-click a tile to inspect it without rotating.</p>
            </div>
          )}
        </div>
      </div>
      <div className="tb-row">
        {done ? (
          <button className="tb-btn" onClick={() => store.close()}>
            Watch the racks turn green →
          </button>
        ) : (
          elapsed > 40 && (
            <button className="tb-btn ghost sm" onClick={autoFix}>
              Auto-remediate (it's 3am, no shame)
            </button>
          )
        )}
      </div>
    </Modal>
  );
}
