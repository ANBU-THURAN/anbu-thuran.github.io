import { ACHIEVEMENTS, PERSON } from '../content';
import { stampCount, store, useGame } from '../store';
import { engineRef } from './engineRef';

export function Credits() {
  const credits = useGame((s) => s.ui.credits);
  const p = useGame((s) => s.progress);
  if (!credits) return null;
  const got = Object.keys(p.achievements).length;
  const total = Object.keys(ACHIEVEMENTS).length;
  return (
    <div className="tb-credits">
      <div className="tb-credits-roll">
        <p className="tb-eyebrow">Game over · thanks for playing</p>
        <h1>The Grand Tour</h1>
        <p className="tb-cr-sub">A portfolio you play</p>
        <dl>
          <dt>Built by</dt>
          <dd>{PERSON.name}</dd>
          <dt>Role</dt>
          <dd>
            {PERSON.title}, {PERSON.company}
          </dd>
          <dt>Server Room</dt>
          <dd>Identity, AI scoring, documents, search, tenant data, deploys</dd>
          <dt>Kitchen</dt>
          <dd>Java, Spring, React, TypeScript, Elastic, AI</dd>
          <dt>Rooftop Lab</dt>
          <dd>Agents, the Dark Software Factory, MCP</dd>
          <dt>Archive</dt>
          <dd>2020 → today</dd>
          <dt>Boiler Room</dt>
          <dd>One very large bug</dd>
          <dt>Your keycard</dt>
          <dd>
            {stampCount(p)} / 6 stamps · {got} / {total} achievements
          </dd>
          <dt>Engine</dt>
          <dd>Astro, React, three.js, synthesised sound</dd>
        </dl>
        <div className="tb-big-final">
          “STARRING: VISITOR #{p.visitor.toLocaleString()}.
          <br />
          THANKS FOR PLAYING.”
        </div>
        <div className="tb-row center">
          <button
            className="tb-btn"
            onClick={() => {
              store.ui({ credits: false });
              engineRef.current?.goTo('lobby');
            }}
          >
            ▶ Press start to play again
          </button>
          <a className="tb-btn ghost" href="/resume">
            One-page résumé
          </a>
          <a className="tb-btn ghost" href={`mailto:${PERSON.email}`}>
            Say hello
          </a>
        </div>
      </div>
    </div>
  );
}
