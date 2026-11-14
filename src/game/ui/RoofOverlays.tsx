import { useState } from 'react';
import { audio } from '../audio';
import { ACHIEVEMENTS, FLOORS, PERSON, STAMP_ORDER } from '../content';
import { stampCount, store, useGame, type Part } from '../store';
import { engineRef } from './engineRef';
import { Modal } from './Modal';

const SLOTS: { part: Part; icon: string; name: string; where: string }[] = [
  { part: 'cable', icon: '🔌', name: 'Cable', where: 'Server Room' },
  { part: 'whisk', icon: '🥄', name: 'Whisk (antenna)', where: 'Kitchen' },
  { part: 'circuit', icon: '🔲', name: 'Circuit board', where: 'Rooftop Lab' },
  { part: 'shell', icon: '🐞', name: 'Bug shell (reflector)', where: 'Boiler Room' },
];

export function DishAssembly() {
  const parts = useGame((s) => s.progress.parts);
  const [placed, setPlaced] = useState<Part[]>([]);
  const [drag, setDrag] = useState<Part | null>(null);
  const missing = SLOTS.filter((s) => !parts.includes(s.part));

  const place = (p: Part) => {
    if (!parts.includes(p) || placed.includes(p)) return;
    audio.sfx('pickup');
    const next = [...placed, p];
    setPlaced(next);
    if (next.length === SLOTS.length) finish();
  };
  const finish = () => {
    store.progress({ dishFixed: true });
    store.close();
    window.dispatchEvent(new CustomEvent('tb:dish'));
  };

  return (
    <Modal tone="dark" eyebrow="The roof · a broken satellite dish" title="It's missing four parts." wide>
      <p>All game long you've been picking up odd parts without knowing why. These are what they were for. Drag each part into its socket, or click it.</p>
      <div className="tb-assembly">
        <div className="tb-sockets">
          {SLOTS.map((s) => (
            <div
              key={s.part}
              className={`tb-socket ${placed.includes(s.part) ? 'filled' : ''} ${drag === s.part ? 'target' : ''}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const p = e.dataTransfer.getData('text/plain') as Part;
                if (p === s.part) place(p);
                else audio.sfx('fail');
              }}
            >
              <span className="tb-socket-icon">{placed.includes(s.part) ? s.icon : '◌'}</span>
              <small>{s.name}</small>
            </div>
          ))}
        </div>
        <div className="tb-parts">
          {SLOTS.map((s) =>
            parts.includes(s.part) ? (
              !placed.includes(s.part) && (
                <button
                  key={s.part}
                  draggable
                  className="tb-part"
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', s.part);
                    setDrag(s.part);
                  }}
                  onDragEnd={() => setDrag(null)}
                  onClick={() => place(s.part)}
                >
                  {s.icon} {s.name}
                </button>
              )
            ) : (
              <div key={s.part} className="tb-part missing">
                ◌ {s.name}: <em>still in the {s.where}</em>
              </div>
            ),
          )}
        </div>
      </div>
      {missing.length > 0 && (
        <div className="tb-row">
          <button
            className="tb-btn ghost sm"
            onClick={() => {
              audio.sfx('rotate');
              store.toast('Duct tape applied.', 'It holds. Barely.', '🩹');
              finish();
            }}
          >
            Improvise with duct tape instead
          </button>
        </div>
      )}
    </Modal>
  );
}

export function Contact() {
  const p = useGame((s) => s.progress);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [liked, setLiked] = useState<string[]>([]);
  const [sent, setSent] = useState(p.contactSent);

  const keycard = () => {
    const stamps = STAMP_ORDER.filter((s) => p.stamps[s]).length;
    const ach = Object.keys(p.achievements)
      .map((a) => ACHIEVEMENTS[a]?.title)
      .filter(Boolean);
    return [
      '— — — keycard attached — — —',
      `Visitor #${p.visitor} · visit ${p.visits}`,
      `Stamps: ${stamps}/6`,
      `Achievements (${ach.length}): ${ach.join(', ')}`,
      liked.length ? `Favourite rooms: ${liked.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) return;
    const subject = `Transmission from The Grand Tour · Visitor #${p.visitor}`;
    const body = `${msg.trim()}\n\n${name.trim() ? `— ${name.trim()}\n\n` : ''}${keycard()}`;
    window.location.href = `mailto:${PERSON.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    audio.sfx('success');
    store.progress({ contactSent: true });
    store.achieve('transmit');
    setSent(true);
  };

  return (
    <Modal tone="dark" wide eyebrow="Transmitter online · signal locked" title="What should we build next?">
      {!sent ? (
        <form className="tb-form tb-contact" onSubmit={send}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name (optional)" maxLength={80} />
          <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="An idea, a role, a hello, a bug report…" rows={5} required maxLength={2000} />
          <div className="tb-liked">
            <small>Rooms you liked (sent with your keycard):</small>
            <div>
              {FLOORS.filter((f) => f.id !== 'roof').map((f) => (
                <button
                  type="button"
                  key={f.id}
                  className={liked.includes(f.name) ? 'on' : ''}
                  onClick={() => setLiked((l) => (l.includes(f.name) ? l.filter((x) => x !== f.name) : [...l, f.name]))}
                >
                  {f.name}
                </button>
              ))}
            </div>
          </div>
          <button className="tb-btn" type="submit">
            📡 Transmit · keycard attached ({stampCount(p)}/6)
          </button>
          <p className="tb-small">Transmitting opens your email app with the message and your keycard already filled in.</p>
        </form>
      ) : (
        <div className="tb-sent">
          <p className="tb-eyebrow">Signal sent</p>
          <p>If your mail app didn't open, the dish has the address printed on it. Thanks for making it all the way up here.</p>
          <button className="tb-btn" onClick={() => engineRef.current?.goTo('finale')}>
            End the tour · roll credits →
          </button>
        </div>
      )}
      <div className="tb-dish-print">
        <span>PRINTED ON THE DISH</span>
        <a href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
        <a href={PERSON.github} target="_blank" rel="noopener">
          GitHub
        </a>
        <a href={PERSON.linkedin} target="_blank" rel="noopener">
          LinkedIn
        </a>
        <a href={PERSON.medium} target="_blank" rel="noopener">
          Medium
        </a>
        <a href={PERSON.leetcode} target="_blank" rel="noopener">
          LeetCode
        </a>
      </div>
    </Modal>
  );
}
