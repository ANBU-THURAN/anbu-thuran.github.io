import { useEffect, useRef, useState } from 'react';
import { audio } from '../audio';
import { KB, KB_FALLBACK, KB_SUGGESTIONS, type KbEntry } from '../content';
import { store } from '../store';
import { Modal } from './Modal';

function answer(q: string): KbEntry | null {
  const text = q.toLowerCase();
  const tokens = text.split(/[^a-z0-9#+]+/).filter(Boolean);
  let best: KbEntry | null = null;
  let bestScore = 0;
  for (const e of KB) {
    let s = 0;
    for (const k of e.keys) {
      if (k.includes(' ')) {
        if (text.includes(k)) s += 2;
      } else if (tokens.includes(k)) s += 2;
      else if (k.length > 4 && tokens.some((t) => t.startsWith(k))) s += 1;
    }
    if (s > bestScore) {
      bestScore = s;
      best = e;
    }
  }
  return best;
}

interface Msg {
  from: 'bot' | 'you';
  text: string;
  proof?: { label: string; href: string };
}

export function Chat() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: 'bot', text: "Beep. I'm ANBU-BOT, a pocket-sized Anbu trained on this building. Ask me anything about him: his work, his stack, the hardest bug, whether he'd fit your team." },
  ]);
  const [q, setQ] = useState('');
  const [typing, setTyping] = useState(false);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [msgs, typing]);

  const ask = (text: string) => {
    if (!text.trim() || typing) return;
    setMsgs((m) => [...m, { from: 'you', text }]);
    setQ('');
    setTyping(true);
    audio.sfx('blip');
    setTimeout(
      () => {
        const a = answer(text);
        setMsgs((m) => [...m, { from: 'bot', text: a?.answer ?? KB_FALLBACK, proof: a?.proof }]);
        setTyping(false);
        audio.sfx('type');
        store.achieve('chat');
        store.stamp('lab');
      },
      700 + Math.random() * 600,
    );
  };

  return (
    <Modal tone="dark" eyebrow="ANBU-BOT · offline · rule-based · no LLM was harmed" title="Ask me anything." wide>
      <div className="tb-chat">
        <div className="tb-chat-list" ref={list}>
          {msgs.map((m, i) => (
            <div key={i} className={`tb-msg ${m.from}`}>
              <p>{m.text}</p>
              {m.proof && (
                <a href={m.proof.href} target="_blank" rel="noopener" className="tb-proof">
                  Proof → {m.proof.label}
                </a>
              )}
            </div>
          ))}
          {typing && (
            <div className="tb-msg bot typing">
              <span />
              <span />
              <span />
            </div>
          )}
        </div>
        <div className="tb-chips">
          {KB_SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => ask(s)}>
              {s}
            </button>
          ))}
        </div>
        <form
          className="tb-chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            ask(q);
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a question…" autoFocus maxLength={200} />
          <button className="tb-btn" type="submit">
            Ask
          </button>
        </form>
      </div>
    </Modal>
  );
}

// A dramatised run of the Dark Software Factory loop (illustrative, not a real log).
const SESSION = [
  ['→', 'factory', 'wake: 1 ticket assigned to the agents'],
  ['·', 'worker', 'reads the ticket and the codebase rules'],
  ['·', 'worker', 'writes a failing test first ✗'],
  ['·', 'worker', 'applies the fix, test goes green ✓'],
  ['→', 'github', 'pull request opened'],
  ['←', 'human', 'leaves a review comment'],
  ['→', 'worker', 'answers the comment, pushes a fix'],
  ['·', 'factory', 'reports what the fix cost'],
  ['⏸', 'factory', 'waiting for a human to approve and merge'],
];

export function RobotMonitor() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= SESSION.length) return;
    const id = setTimeout(() => {
      setN((x) => x + 1);
      audio.sfx('type');
    }, 520);
    return () => clearTimeout(id);
  }, [n]);
  return (
    <Modal tone="terminal" eyebrow="FACTORY-01 · running on a chest monitor" title="Two ideas from Innovation Week 2026." wide>
      <div className="tb-term-out tb-mcp">
        {SESSION.slice(0, n).map(([dir, method, body], i) => (
          <p key={i} className={dir === '→' ? 'out' : 'in'}>
            <span className="dim">{dir}</span> <strong>{method}</strong> <span className="dim">{body}</span>
          </p>
        ))}
        {n < SESSION.length && <p className="tb-cursor">▋</p>}
      </div>
      <p>
        A Claude Code plugin that runs a team of autonomous agents in the background. They pick up assigned tickets, fix them test-first, open pull requests, respond to review comments and report what each fix cost. A human always approves and merges. Anbu proposed it at Innovation Week 2026, led the team and presented it live to company leadership. It delivered real fixes during the demo, and it didn't stop there: <strong>his team now uses it in its work</strong>, and it has been working well.
      </p>
      <div className="tb-p2a">
        <p className="ok">$ and the other half of the week: process-to-agentic</p>
        <p>
          The Factory changes how <strong>software</strong> gets built. Process-to-Agentic Automation changes how <strong>organisations</strong> work. Companies already have their processes modelled in ARIS, so an AI agent analyses an existing process, redesigns it so AI agents handle the suitable steps, estimates the business impact, and writes the new process back into ARIS. Anbu was on the team behind the idea and built its backend. It now continues as product work.
        </p>
      </div>
      <div className="tb-row">
        <a className="tb-btn" href="/experience/software-engineer-ii" target="_blank" rel="noopener">
          Read the case ↗
        </a>
        <a className="tb-btn ghost" href="/blog/agents-and-mcp" target="_blank" rel="noopener">
          Agents & MCP, explained ↗
        </a>
        <button className="tb-btn ghost sm" onClick={() => setN(0)}>
          ⟲ Replay
        </button>
      </div>
    </Modal>
  );
}

export function BrokenRobot() {
  return (
    <Modal eyebrow="UNIT-00 · post-mortem · blameless" title="The experiment that sparked.">
      <div className="tb-postmortem">
        <dl>
          <dt>Experiment</dt>
          <dd>Expose files from the filesystem to an agent as MCP resources, using a Spring AI MCP server over SSE.</dd>
          <dt>What went wrong</dt>
          <dd>
            Examples for MCP <em>tools</em> in Spring AI were everywhere. Examples for <em>resources</em> barely existed, and the obvious approach didn't work. Text and binary files need different handling: <code>TextResourceContents</code> for text, base64 <code>BlobResourceContents</code> for images and PDFs, chosen by probing each file's MIME type.
          </dd>
          <dt>What I learned</dt>
          <dd>When the docs run out, the protocol spec and the source code become the docs. Then you write the guide yourself, so the next person doesn't get stuck where you did.</dd>
        </dl>
      </div>
      <div className="tb-row">
        <a className="tb-btn" href="/blog/resources-mcp-server" target="_blank" rel="noopener">
          Read the guide I wrote ↗
        </a>
      </div>
    </Modal>
  );
}
