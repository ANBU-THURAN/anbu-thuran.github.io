import { useSyncExternalStore } from 'react';
import { ACHIEVEMENTS, STAMP_ORDER, UNLOCKS, type RoomId, type StampId } from './content';

export type Part = 'cable' | 'whisk' | 'circuit' | 'shell';
export type Tool = 'screwdriver';

export interface Progress {
  visitor: number;
  visits: number;
  stamps: Partial<Record<StampId, number>>;
  unlocked: RoomId[];
  parts: Part[];
  tools: Tool[];
  achievements: Record<string, number>;
  plantWater: number;
  mailsRead: string[];
  dishes: string[];
  burns: number;
  hints: Record<string, number>;
  yearsVisited: string[];
  restarts: number;
  duckUsed: boolean;
  robotFixed: boolean;
  dishFixed: boolean;
  contactSent: boolean;
  guestbook: { name: string; note: string; at: number }[];
  apartmentUsed: string[];
}

export type Overlay =
  | { kind: 'lift' }
  | { kind: 'mail' }
  | { kind: 'guestbook' }
  | { kind: 'notice' }
  | { kind: 'pipes' }
  | { kind: 'kitchen' }
  | { kind: 'chat' }
  | { kind: 'robot-monitor' }
  | { kind: 'broken-robot' }
  | { kind: 'dial' }
  | { kind: 'year'; year: string }
  | { kind: 'crt' }
  | { kind: 'scroll' }
  | { kind: 'books' }
  | { kind: 'desk' }
  | { kind: 'window' }
  | { kind: 'record' }
  | { kind: 'dish' }
  | { kind: 'contact' }
  | { kind: 'menu' }
  | { kind: 'message'; title: string; body: string; cta?: { label: string; href: string } };

export interface BossState {
  active: boolean;
  hp: number;
  playerHp: number;
  frozen: number;
  logs: number;
  cooldowns: { breakpoint: number; logs: number; duck: number; restart: number };
  defeated: boolean;
  speech: string | null;
}

export interface UiState {
  started: boolean;
  room: RoomId;
  overlay: Overlay | null;
  prompt: string | null;
  fading: boolean;
  toasts: { id: number; title: string; body?: string; icon?: string }[];
  banner: { text: string; tone: 'alert' | 'ok' | 'info' } | null;
  boss: BossState;
  muted: boolean;
  shake: number;
  boost: number;
  express: boolean;
  credits: boolean;
  quality: 'high' | 'low';
}

export interface State {
  progress: Progress;
  ui: UiState;
}

const KEY = 'the-building-v1';

/** Floor numbers are reshuffled on every visit: the building is never the same twice. */
export const FLOOR_NO: Record<RoomId, string> = (() => {
  const pool = Array.from({ length: 19 }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
  const above = (['server', 'kitchen', 'lab'] as RoomId[]).map((id, i) => [id, pool[i]] as const).sort((a, b) => a[1] - b[1]);
  const out: Record<string, string> = { lobby: 'L', archive: 'B1', boiler: 'B2', apartment: '024', roof: 'R', finale: '∞' };
  above.forEach(([id, n]) => (out[id] = String(n)));
  return out as Record<RoomId, string>;
})();

function freshProgress(): Progress {
  return {
    visitor: 4000 + Math.floor(Math.random() * 6000),
    visits: 0,
    stamps: {},
    unlocked: ['lobby', 'server'],
    parts: [],
    tools: [],
    achievements: {},
    plantWater: 0,
    mailsRead: [],
    dishes: [],
    burns: 0,
    hints: {},
    yearsVisited: [],
    restarts: 0,
    duckUsed: false,
    robotFixed: false,
    dishFixed: false,
    contactSent: false,
    guestbook: [],
    apartmentUsed: [],
  };
}

function load(): Progress {
  try {
    localStorage.removeItem('the-building-ghosts'); // leftover from the removed ghost replays
  } catch {
    /* storage blocked */
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...freshProgress(), ...JSON.parse(raw) };
  } catch {
    /* storage blocked: play without saving */
  }
  return freshProgress();
}

export const freshBoss = (): BossState => ({
  active: false,
  hp: 100,
  playerHp: 3,
  frozen: 0,
  logs: 0,
  cooldowns: { breakpoint: 0, logs: 0, duck: 0, restart: 0 },
  defeated: false,
  speech: null,
});

let state: State = {
  progress: typeof window === 'undefined' ? freshProgress() : load(),
  ui: {
    started: false,
    room: 'lobby',
    overlay: null,
    prompt: null,
    fading: false,
    toasts: [],
    banner: null,
    boss: freshBoss(),
    muted: false,
    shake: 0,
    boost: 0,
    express: false,
    credits: false,
    quality: 'high',
  },
};

const listeners = new Set<() => void>();
let toastId = 1;

function emit() {
  listeners.forEach((l) => l());
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state.progress));
  } catch {
    /* ignore */
  }
}

export const store = {
  get: () => state,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  ui(patch: Partial<UiState>) {
    state = { ...state, ui: { ...state.ui, ...patch } };
    emit();
  },
  progress(patch: Partial<Progress> | ((p: Progress) => Partial<Progress>)) {
    const p = typeof patch === 'function' ? patch(state.progress) : patch;
    state = { ...state, progress: { ...state.progress, ...p } };
    persist();
    emit();
  },
  boss(patch: Partial<BossState>) {
    state = { ...state, ui: { ...state.ui, boss: { ...state.ui.boss, ...patch } } };
    emit();
  },
  open(overlay: Overlay) {
    store.ui({ overlay, prompt: null });
  },
  close() {
    store.ui({ overlay: null });
  },
  toast(title: string, body?: string, icon?: string) {
    const id = toastId++;
    store.ui({ toasts: [...state.ui.toasts, { id, title, body, icon }].slice(-4) });
    setTimeout(() => store.ui({ toasts: state.ui.toasts.filter((t) => t.id !== id) }), 4200);
  },
  achieve(id: string) {
    if (state.progress.achievements[id] || !ACHIEVEMENTS[id]) return false;
    store.progress((p) => ({ achievements: { ...p.achievements, [id]: Date.now() } }));
    const a = ACHIEVEMENTS[id];
    store.toast(`Achievement · ${a.title}`, a.desc, '★');
    sfxHook?.('achievement');
    return true;
  },
  stamp(id: StampId) {
    if (state.progress.stamps[id]) return;
    const unlock = UNLOCKS[id];
    store.progress((p) => ({
      stamps: { ...p.stamps, [id]: Date.now() },
      unlocked: p.unlocked.includes(unlock) ? p.unlocked : [...p.unlocked, unlock],
    }));
    const n = stampCount();
    store.toast(`Keycard stamped · ${n} / 6`, `New floor unlocked on the lift.`, '✓');
    sfxHook?.('stamp');
  },
  unlock(room: RoomId) {
    if (state.progress.unlocked.includes(room)) return;
    store.progress((p) => ({ unlocked: [...p.unlocked, room] }));
  },
  addPart(part: Part) {
    if (state.progress.parts.includes(part)) return;
    store.progress((p) => ({ parts: [...p.parts, part] }));
  },
  addTool(tool: Tool) {
    if (state.progress.tools.includes(tool)) return;
    store.progress((p) => ({ tools: [...p.tools, tool] }));
  },
  unlockAll() {
    store.progress({ unlocked: ['lobby', 'server', 'kitchen', 'lab', 'archive', 'boiler', 'apartment', 'roof'] });
  },
  reset() {
    try {
      localStorage.removeItem(KEY);
      localStorage.removeItem('the-building-ghosts');
    } catch {
      /* ignore */
    }
    location.reload();
  },
};

export function stampCount(p: Progress = state.progress) {
  return STAMP_ORDER.filter((s) => p.stamps[s]).length;
}

export function hasPart(part: Part) {
  return state.progress.parts.includes(part);
}

let sfxHook: ((name: string) => void) | null = null;
export function setSfxHook(fn: (name: string) => void) {
  sfxHook = fn;
}

export function useGame<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(state),
    () => selector(state),
  );
}
