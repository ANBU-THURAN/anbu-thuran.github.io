import { useEffect, useState } from 'react';
import { audio } from '../audio';
import { ACHIEVEMENTS, FLOORS, PERSON, STAMP_ORDER, type RoomId } from '../content';
import { FLOOR_NO, stampCount, store, useGame } from '../store';
import { engineRef } from './engineRef';
import { Modal } from './Modal';
import type { PortfolioData } from '../content';

/* ---------------- Lift ---------------- */

const REQUIRES: Partial<Record<RoomId, string>> = {
  kitchen: 'Fix the Server Room',
  lab: 'Cook 3 signature dishes in the Kitchen, or water the lobby plant',
  archive: 'Talk to a robot in the Lab',
  boiler: 'Reach the bottom of the Archive',
  apartment: 'Defeat what lives in the Boiler Room',
  roof: 'Collect all six stamps',
};

function floorRank(id: RoomId) {
  const n = FLOOR_NO[id];
  if (n === 'R') return 1000;
  if (n === 'L') return 0;
  if (n.startsWith('B')) return -Number(n.slice(1));
  return Number(n);
}

export function LiftPanel() {
  const unlocked = useGame((s) => s.progress.unlocked);
  const stamps = useGame((s) => s.progress.stamps);
  const room = useGame((s) => s.ui.room);
  const [pressed, setPressed] = useState<RoomId | null>(null);

  const go = (id: RoomId) => {
    if (!unlocked.includes(id)) {
      audio.sfx('fail');
      store.toast('Locked', REQUIRES[id], '🔒');
      return;
    }
    if (id === room) {
      store.close();
      return;
    }
    audio.sfx('blip');
    setPressed(id);
    setTimeout(() => engineRef.current?.goTo(id), 350);
  };

  return (
    <Modal tone="dark" eyebrow="The lift · select a floor" title="Going up? Or down?">
      <div className="tb-lift">
        {[...FLOORS].sort((a, b) => floorRank(b.id) - floorRank(a.id)).map((f) => {
          const open = unlocked.includes(f.id);
          const done = Boolean(f.stamp && stamps[f.stamp]);
          const here = room === f.id;
          // status light: green once the floor's stamp is earned, amber while it still has work
          const light = done ? 'done' : open && f.stamp ? 'todo' : 'off';
          return (
            <button
              key={f.id}
              className={`tb-lift-btn ${open ? '' : 'locked'} ${here ? 'here' : ''} ${done ? 'done' : ''} ${pressed === f.id ? 'pressed' : ''}`}
              onClick={() => go(f.id)}
            >
              <span className="tb-lift-no">{FLOOR_NO[f.id]}</span>
              <span className="tb-lift-name">
                <strong>{f.name}</strong>
                <small>{open ? f.tagline : REQUIRES[f.id]}</small>
              </span>
              <span className="tb-lift-state">
                {done && <span className="tb-lift-cleared">✓ Cleared</span>}
                {here && <span className="tb-lift-here">You are here</span>}
                {!open && '🔒'}
              </span>
              <span className={`tb-lift-led ${light}`} title={done ? 'Floor cleared' : light === 'todo' ? 'Not cleared yet' : undefined} />
            </button>
          );
        })}
      </div>
      <p className="tb-small">The floor numbers shuffle on every visit. The building is never quite the same twice.</p>
    </Modal>
  );
}

/* ---------------- Message ---------------- */

export function MessageBox({ title, body, cta }: { title: string; body: string; cta?: { label: string; href: string } }) {
  return (
    <Modal title={title} eyebrow="Concierge">
      {body.split('\n\n').map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <div className="tb-row">
        {cta && (
          <a className="tb-btn" href={cta.href} target="_blank" rel="noopener">
            {cta.label} ↗
          </a>
        )}
        <button className="tb-btn ghost" onClick={() => store.close()}>
          Got it
        </button>
      </div>
    </Modal>
  );
}

/* ---------------- Mailboxes ---------------- */

export function Mailboxes({ data }: { data: PortfolioData }) {
  const read = useGame((s) => s.progress.mailsRead);
  const [open, setOpen] = useState<string | null>(null);
  const post = data.posts.find((p) => p.slug === open);

  const openLetter = (slug: string) => {
    audio.sfx('open');
    setOpen(slug);
    if (!read.includes(slug)) {
      const next = [...read, slug];
      store.progress({ mailsRead: next });
      if (data.posts.every((p) => next.includes(p.slug))) store.achieve('mail');
    }
  };

  return (
    <Modal eyebrow="Mailboxes · letters from Anbu" title={post ? undefined : 'You have mail.'} wide>
      {!post && (
        <div className="tb-mail-grid">
          {data.posts.map((p, i) => (
            <button key={p.slug} className={`tb-envelope ${read.includes(p.slug) ? 'read' : ''}`} onClick={() => openLetter(p.slug)}>
              <span className="tb-env-no">BOX {String(i + 1).padStart(2, '0')}</span>
              <span className="tb-env-title">{p.title}</span>
              <span className="tb-env-meta">
                {new Date(p.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })} · {p.readingTime}
              </span>
              <span className="tb-env-stamp">{read.includes(p.slug) ? 'OPENED' : 'NEW'}</span>
            </button>
          ))}
        </div>
      )}
      {post && (
        <div className="tb-letter">
          <p className="tb-letter-date">
            {new Date(post.date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <h3>{post.title}</h3>
          <p>Dear visitor,</p>
          <p>{post.description}.</p>
          <p className="tb-letter-tags">{post.tags.map((t) => `#${t}`).join('  ')}</p>
          <p className="tb-letter-sign">Yours, Anbu</p>
          <div className="tb-row">
            <a className="tb-btn" href={`/blog/${post.slug}`} target="_blank" rel="noopener">
              Read the full letter ({post.readingTime}) ↗
            </a>
            <button className="tb-btn ghost" onClick={() => setOpen(null)}>
              ← Back to the boxes
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ---------------- Guestbook ---------------- */

export function Guestbook() {
  const notes = useGame((s) => s.progress.guestbook);
  const visitor = useGame((s) => s.progress.visitor);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    store.progress((p) => ({
      guestbook: [{ name: name.trim() || `Visitor #${visitor}`, note: note.trim().slice(0, 280), at: Date.now() }, ...p.guestbook].slice(0, 30),
    }));
    store.achieve('guestbook');
    audio.sfx('success');
    setNote('');
  };
  return (
    <Modal eyebrow="Reception · the guestbook" title="Leave your mark.">
      <div className="tb-guestbook">
        <form onSubmit={submit} className="tb-form">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Visitor #${visitor}`} maxLength={40} />
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Write something nice. Or a bug report." rows={3} maxLength={280} />
          <button className="tb-btn" type="submit">
            Sign ✎
          </button>
        </form>
        <ul className="tb-notes">
          {notes.map((n, i) => (
            <li key={i}>
              <p>“{n.note}”</p>
              <small>
                {n.name} · {new Date(n.at).toLocaleDateString()}
              </small>
            </li>
          ))}
          <li className="pinned">
            <p>“Thanks for walking around my building. If you liked it, the roof is where you can reach me.”</p>
            <small>Anbu · the owner</small>
          </li>
        </ul>
        <p className="tb-small">This guestbook is kept in your own browser, so the notes here are yours. Anything you'd like me to read, transmit from the roof.</p>
      </div>
    </Modal>
  );
}

/* ---------------- Noticeboard (live GitHub) ---------------- */

interface GhItem {
  type: string;
  repo: string;
  text: string;
  at: string;
}

async function fetchGithub(): Promise<GhItem[]> {
  const cached = sessionStorage.getItem('tb-gh');
  if (cached) return JSON.parse(cached);
  const r = await fetch(`https://api.github.com/users/${PERSON.githubUser}/events/public?per_page=40`);
  if (!r.ok) throw new Error(String(r.status));
  const events = await r.json();
  const items: GhItem[] = [];
  for (const e of events) {
    const repo = e.repo?.name?.replace(`${PERSON.githubUser}/`, '') ?? '';
    if (e.type === 'PushEvent') {
      const commits = e.payload?.commits ?? [];
      if (commits.length) {
        for (const c of commits.slice(-2)) items.push({ type: 'commit', repo, text: c.message.split('\n')[0], at: e.created_at });
      } else items.push({ type: 'push', repo, text: `pushed to ${e.payload?.ref?.replace('refs/heads/', '') ?? 'a branch'}`, at: e.created_at });
    } else if (e.type === 'CreateEvent') items.push({ type: 'create', repo, text: `created ${e.payload.ref_type} ${e.payload.ref ?? ''}`.trim(), at: e.created_at });
    else if (e.type === 'WatchEvent') items.push({ type: 'star', repo: e.repo.name, text: 'starred', at: e.created_at });
    else if (e.type === 'PullRequestEvent') items.push({ type: 'pr', repo, text: `${e.payload.action} PR: ${e.payload.pull_request?.title ?? ''}`, at: e.created_at });
  }
  const out = items.slice(0, 10);
  sessionStorage.setItem('tb-gh', JSON.stringify(out));
  return out;
}

export function useGithub() {
  const [state, setState] = useState<{ items: GhItem[] | null; error: boolean }>({ items: null, error: false });
  useEffect(() => {
    fetchGithub()
      .then((items) => setState({ items, error: false }))
      .catch(() => setState({ items: [], error: true }));
  }, []);
  return state;
}

export function Noticeboard() {
  const { items, error } = useGithub();
  const ago = (iso: string) => {
    const d = (Date.now() - new Date(iso).getTime()) / 86400000;
    return d < 1 ? 'today' : d < 2 ? 'yesterday' : `${Math.floor(d)} days ago`;
  };
  return (
    <Modal eyebrow="Noticeboard · pulled live from GitHub" title="What's been happening." wide>
      <div className="tb-cork">
        {items === null && <p className="tb-note-card">Pinning notes…</p>}
        {items?.map((it, i) => (
          <div key={i} className="tb-note-card" style={{ ['--r' as any]: `${(i % 3) - 1}deg` }}>
            <small>
              {it.type.toUpperCase()} · {ago(it.at)}
            </small>
            <strong>{it.repo}</strong>
            <p>{it.text}</p>
          </div>
        ))}
        {items && items.length === 0 && (
          <div className="tb-note-card">
            <small>{error ? 'GITHUB IS NOT ANSWERING' : 'QUIET WEEK'}</small>
            <p>{error ? 'The live feed is resting (GitHub rate limits). The repos are still there:' : 'No public activity lately. Dust is slowly collecting.'}</p>
          </div>
        )}
      </div>
      <a className="tb-btn" href={PERSON.github} target="_blank" rel="noopener">
        Open GitHub profile ↗
      </a>
    </Modal>
  );
}

/* ---------------- Menu / pause ---------------- */

export function Menu() {
  const p = useGame((s) => s.progress);
  const ui = useGame((s) => s.ui);
  const got = Object.keys(p.achievements).length;
  const total = Object.keys(ACHIEVEMENTS).length;
  return (
    <Modal eyebrow={`Paused · Visitor #${p.visitor.toLocaleString()}`} title="The Grand Tour" wide="xl">
      <div className="tb-menu">
        <section>
          <h3>Keycard</h3>
          <div className="tb-stamps big">
            {STAMP_ORDER.map((s, i) => (
              <span key={s} className={p.stamps[s] ? 'on' : ''} title={s}>
                {p.stamps[s] ? '✓' : i + 1}
              </span>
            ))}
          </div>
          <p className="tb-small">
            {stampCount(p)} / 6 stamps · {got} / {total} achievements · visit #{p.visits}
          </p>
          <h3>Shortcuts</h3>
          <div className="tb-col">
            <button className="tb-btn" onClick={() => engineRef.current?.recruiterExpress()}>
              🛗 Recruiter Express: one-page résumé (R)
            </button>
            <button
              className="tb-btn ghost"
              onClick={() => {
                store.unlockAll();
                store.toast('Express pass issued', 'Every floor is unlocked on the lift.', '🎟');
                audio.sfx('stamp');
              }}
            >
              🎟 I'm in a hurry. Unlock every floor.
            </button>
            <div className="tb-row">
              <a className="tb-btn ghost sm" href="/blog">Blog</a>
              <a className="tb-btn ghost sm" href="/experience">Experience</a>
              <a className="tb-btn ghost sm" href="/about">About</a>
            </div>
          </div>
          <h3>Settings</h3>
          <div className="tb-row">
            <button
              className="tb-btn ghost sm"
              onClick={() => {
                store.ui({ muted: !ui.muted });
                audio.setMuted(!ui.muted);
              }}
            >
              {ui.muted ? '🔇 Sound off' : '🔊 Sound on'} (M)
            </button>
            <button className="tb-btn ghost sm" onClick={() => engineRef.current?.setQuality(ui.quality === 'high' ? 'low' : 'high')}>
              ✨ Graphics: {ui.quality}
            </button>
            <button
              className="tb-btn ghost sm danger"
              onClick={() => {
                if (confirm('Demolish and rebuild the building? Progress will be lost.')) store.reset();
              }}
            >
              ⟲ Reset
            </button>
          </div>
          <h3>Controls</h3>
          <p className="tb-small">
            <kbd>WASD</kbd>/<kbd>↑↓←→</kbd> walk · <kbd>E</kbd>/<kbd>Space</kbd> interact · <kbd>Esc</kbd> menu · <kbd>R</kbd> résumé · <kbd>M</kbd> mute. On
            touch, tap to walk and tap things to use them.
          </p>
        </section>
        <section>
          <h3>Achievements</h3>
          <ul className="tb-ach">
            {Object.entries(ACHIEVEMENTS).map(([id, a]) => (
              <li key={id} className={p.achievements[id] ? 'on' : ''}>
                <span>{p.achievements[id] ? '★' : '☆'}</span>
                <div>
                  <strong>{p.achievements[id] ? a.title : '???'}</strong>
                  <small>{a.desc}</small>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Modal>
  );
}
