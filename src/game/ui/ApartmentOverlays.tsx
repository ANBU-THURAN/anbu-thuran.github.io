import { useState } from 'react';
import { audio } from '../audio';
import { BOOKS, PERSON, RECORDS } from '../content';
import { store } from '../store';
import { useGithub } from './LobbyOverlays';
import { Modal } from './Modal';

export function Bookshelf() {
  const [pulled, setPulled] = useState<string | null>(null);
  const book = BOOKS.find((b) => b.id === pulled);
  const pull = (id: string) => {
    audio.sfx('blip');
    if (id === 'secret') {
      store.close();
      window.dispatchEvent(new CustomEvent('tb:secret'));
      store.toast('Click.', 'That was the wrong book. The shelf swings open…', '📚');
      return;
    }
    setPulled(id);
  };
  return (
    <Modal eyebrow="Unit 024 · the bookshelf" title="The books that shaped how I work.">
      <div className="tb-shelf-ui">
        {BOOKS.map((b, i) => (
          <button
            key={b.id}
            className={`tb-spine ${pulled === b.id ? 'out' : ''}`}
            style={{ ['--c' as any]: b.color, ['--h' as any]: `${150 + ((i * 37) % 50)}px` }}
            onClick={() => pull(b.id)}
          >
            <span>{b.spine}</span>
          </button>
        ))}
      </div>
      {book ? (
        <div className="tb-book-open" key={book.id}>
          <h3>{book.spine}</h3>
          <p>{book.text}</p>
        </div>
      ) : (
        <p className="tb-small">Pull a book off the shelf. Careful, one of them isn't a book.</p>
      )}
    </Modal>
  );
}

export function RecordCrate() {
  const [pulled, setPulled] = useState<number | null>(null);
  const rec = pulled === null ? null : RECORDS[pulled];
  return (
    <Modal eyebrow="Unit 024 · the record crate" title="Songs on repeat.">
      <div className="tb-crate">
        {RECORDS.map((r, i) => (
          <button
            key={r.title}
            className={`tb-sleeve ${pulled === i ? 'out' : ''}`}
            style={{ ['--c' as any]: r.color }}
            onClick={() => {
              audio.sfx('blip');
              setPulled(i);
            }}
          >
            <span className="tb-sleeve-disc" aria-hidden="true" />
            <span className="tb-sleeve-title">{r.title}</span>
            <span className="tb-sleeve-artist">{r.artist}</span>
          </button>
        ))}
      </div>
      {rec ? (
        <p className="tb-crate-now" key={rec.title}>
          ● On the turntable: <strong>{rec.title}</strong> by {rec.artist}
        </p>
      ) : (
        <p className="tb-small">Flip through the crate. These are the songs that never leave the rotation.</p>
      )}
    </Modal>
  );
}

export function Desk() {
  const { items, error } = useGithub();
  const commits = items?.filter((i) => i.type === 'commit').slice(0, 5) ?? [];
  return (
    <Modal tone="terminal" eyebrow="Unit 024 · the desk" title="The actual setup.">
      <div className="tb-term-out">
        <p className="ok">$ neofetch --honest</p>
        <p>
          <strong>IDE</strong> IntelliJ IDEA, VS Code
        </p>
        <p>
          <strong>Stack</strong> Java · Spring Boot · Spring AI · Claude & Bedrock · PostgreSQL / MSSQL / Oracle · Kubernetes · Helm · Docker · React
        </p>
        <p>
          <strong>Copilots</strong> Claude Code · GitHub Copilot CLI
        </p>
        <p>
          <strong>Also</strong> Git & GitHub · Postman
        </p>
        <p className="ok">$ git log --oneline -5 # live from GitHub</p>
        {items === null && <p className="dim">fetching…</p>}
        {commits.map((c, i) => (
          <p key={i}>
            <span className="dim">{c.repo}</span> {c.text}
          </p>
        ))}
        {items && commits.length === 0 && <p className="dim">{error ? 'GitHub is rate-limiting us. The commits exist, promise.' : 'No public commits lately.'}</p>}
      </div>
      <div className="tb-row">
        <a className="tb-btn" href={PERSON.github} target="_blank" rel="noopener">
          GitHub ↗
        </a>
      </div>
    </Modal>
  );
}

export function WindowView() {
  const now = new Date();
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const h = now.getHours();
  const mood = h < 5 ? 'The city is asleep. Somewhere a cron job is not.' : h < 9 ? 'Morning. The first coffee of the day is the best deploy.' : h < 17 ? 'Broad daylight. Meetings, merges and a lot of Java.' : h < 21 ? 'Evening. A good time to write an article nobody asked for.' : 'Late. The best bugs come out at night.';
  return (
    <Modal eyebrow="Unit 024 · the window" title={time}>
      <p>{mood}</p>
      <p className="tb-small">The view follows your local clock, so whenever you visit, the building is on your time.</p>
    </Modal>
  );
}
