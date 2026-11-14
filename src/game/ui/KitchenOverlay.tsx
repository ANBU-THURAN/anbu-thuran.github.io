import { useState } from 'react';
import { audio } from '../audio';
import { KITCHEN_FAILS, RECIPES, type PortfolioData, type Recipe } from '../content';
import { store, useGame } from '../store';
import { Modal } from './Modal';

const CAT_COLORS: Record<string, string> = {
  Backend: '#dd784b',
  Frontend: '#5b6f8f',
  Databases: '#c9a227',
  'Version Control': '#8f3f4f',
  AI: '#3f6f6a',
};
const DISH_COLORS: Record<string, string> = {
  rag: '#c9772f',
  agentic: '#e0a020',
  mcp: '#e8c9a0',
  skills: '#3f6f6a',
  ui: '#d8b26a',
  building: '#dd784b',
  force: '#ff4a2a',
};

function failMessage(pot: string[]): string {
  if (pot.length === 0) return 'The pot is empty. Bold minimalism, but no.';
  if (pot.length === 1 && pot[0] === 'Tailwind CSS') return "You can't build a real-time dashboard out of only CSS. Trust me, I tried.";
  if (pot.length === 1 && pot[0] === 'JUnit') return 'Tests with nothing to test. 100% coverage of an empty pot.';
  if (pot.length > 5) return "That's not a recipe, that's a monolith. Try splitting it into microservices.";
  let best: Recipe | null = null;
  let score = 0;
  for (const r of RECIPES.filter((r) => !r.secret)) {
    const inter = r.ingredients.filter((i) => pot.includes(i)).length;
    const j = inter / new Set([...r.ingredients, ...pot]).size;
    if (j > score) {
      score = j;
      best = r;
    }
  }
  if (best && score >= 0.5) {
    const missing = best.ingredients.some((i) => !pot.includes(i));
    return `Smells almost like ${best.dish}… but ${missing ? 'something is missing' : 'something extra snuck in'}.`;
  }
  return KITCHEN_FAILS[Math.floor(Math.random() * KITCHEN_FAILS.length)];
}

export function KitchenOverlay({ data }: { data: PortfolioData }) {
  const cooked = useGame((s) => s.progress.dishes);
  const burns = useGame((s) => s.progress.burns);
  const [pot, setPot] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const hints = useGame((s) => s.progress.hints ?? {});
  const [result, setResult] = useState<{ ok: true; recipe: Recipe } | { ok: false; msg: string; hint?: string } | null>(null);
  const [cooking, setCooking] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  // Book order: the three signature dishes (the puzzle), then the readable menu, then any secrets found.
  const SIGNATURE = RECIPES.filter((r) => r.signature);
  const bookOrder = (dishes: string[]) => [
    ...SIGNATURE,
    ...RECIPES.filter((r) => !r.signature && !r.secret),
    ...RECIPES.filter((r) => r.secret && dishes.includes(r.id)),
  ];
  const listed = bookOrder(cooked);
  const recipe = listed[Math.min(page, listed.length - 1)];
  const signatureDone = SIGNATURE.filter((r) => cooked.includes(r.id)).length;

  const toggle = (s: string) => {
    if (cooking) return;
    audio.sfx('blip');
    setResult(null);
    setPot((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));
  };

  const cook = () => {
    if (cooking) return;
    setCooking(true);
    setResult(null);
    audio.sfx('coffee');
    setTimeout(() => {
      setCooking(false);
      const match = RECIPES.find((r) => r.ingredients.length === pot.length && r.ingredients.every((i) => pot.includes(i)));
      if (match) {
        audio.sfx('success');
        setResult({ ok: true, recipe: match });
        window.dispatchEvent(new CustomEvent('tb:kitchen', { detail: { kind: 'success', color: DISH_COLORS[match.id] } }));
        const next = cooked.includes(match.id) ? cooked : [...cooked, match.id];
        store.progress({ dishes: next });
        if (match.secret) store.achieve('secret');
        if (match.signature) {
          store.achieve('chef');
          const done = SIGNATURE.filter((r) => next.includes(r.id)).length;
          if (done === SIGNATURE.length) {
            store.stamp('kitchen');
            store.achieve('masterchef');
          } else if (!cooked.includes(match.id)) {
            store.toast(`Signature dish ${done} / ${SIGNATURE.length}`, 'Cook all three to finish the kitchen.', '🍽');
          }
        }
        const idx = bookOrder(next).findIndex((r) => r.id === match.id);
        if (idx >= 0) setPage(idx);
      } else {
        audio.sfx('fail');
        // every burnt dish reveals one more ingredient of the recipe open in the book
        let hint: string | undefined;
        if (recipe.signature && !cooked.includes(recipe.id)) {
          const shown = hints[recipe.id] ?? 0;
          if (shown < recipe.ingredients.length) {
            hint = `The recipe book rustles. ${recipe.dish} needs ${recipe.ingredients[shown]}.`;
            store.progress((p) => ({ hints: { ...(p.hints ?? {}), [recipe.id]: shown + 1 } }));
          }
        }
        setResult({ ok: false, msg: failMessage(pot), hint });
        window.dispatchEvent(new CustomEvent('tb:kitchen', { detail: { kind: 'fail' } }));
        store.progress({ burns: burns + 1 });
        if (burns + 1 >= 3) store.achieve('smoke');
      }
      setPot([]);
    }, 1300);
  };

  return (
    <Modal wide="xl" eyebrow="The Kitchen · skills are ingredients, projects are dishes" title="What are we cooking?">
      <div className="tb-kitchen">
        <div className="tb-pantry">
          <h3>Pantry</h3>
          {Object.entries(data.skills).map(([cat, items]) => (
            <div key={cat} className="tb-shelf">
              <small>{cat}</small>
              <div className="tb-jars">
                {items.map((s) => (
                  <button
                    key={s}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', s)}
                    onClick={() => toggle(s)}
                    className={`tb-jar ${pot.includes(s) ? 'in' : ''}`}
                    style={{ ['--jar' as any]: CAT_COLORS[cat] ?? '#dd784b' }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="tb-small">Click, or drag, an ingredient into the pot.</p>
        </div>

        <div className="tb-potcol">
          <div
            className={`tb-pot ${cooking ? 'cooking' : ''} ${dragOver ? 'over' : ''} ${result && !result.ok ? 'burnt' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              const s = e.dataTransfer.getData('text/plain');
              if (s && !pot.includes(s)) toggle(s);
            }}
          >
            <div className="tb-steam">
              <span />
              <span />
              <span />
            </div>
            <div className="tb-pot-body">
              {pot.length === 0 && !result && <span className="tb-pot-empty">drop ingredients here</span>}
              {pot.map((s) => (
                <button key={s} className="tb-in-pot" onClick={() => toggle(s)}>
                  {s} ✕
                </button>
              ))}
            </div>
          </div>
          <div className="tb-row center">
            <button className="tb-btn" onClick={cook} disabled={cooking}>
              {cooking ? 'Simmering…' : '🔥 Cook'}
            </button>
            <button className="tb-btn ghost sm" onClick={() => setPot([])} disabled={cooking || pot.length === 0}>
              Empty pot
            </button>
          </div>
          {result && !result.ok && (
            <div className="tb-fail">
              <strong>💨 *cough*</strong>
              <p>{result.msg}</p>
              {result.hint && <p className="tb-hint-reveal">📖 {result.hint}</p>}
            </div>
          )}
          {result && result.ok && (
            <div className="tb-dish">
              <div className="tb-dish-plate">{result.recipe.emoji}</div>
              <p className="tb-eyebrow">{result.recipe.secret ? 'Secret recipe unlocked' : 'Order up!'}</p>
              <h3>{result.recipe.dish}</h3>
              <p>{result.recipe.blurb}</p>
              <a className="tb-btn sm" href={result.recipe.link} target="_blank" rel="noopener">
                {result.recipe.linkLabel} ↗
              </a>
            </div>
          )}
        </div>

        <div className="tb-book">
          <div className="tb-book-head">
            <h3>Recipe book</h3>
            <span>
              {signatureDone} / {SIGNATURE.length} signature dishes
            </span>
          </div>
          {/* Every page is stacked in the same grid cell and only the open one is
              visible, so the book is always as tall as its longest page and the
              page-turn buttons never move. */}
          <div className="tb-book-stack">
            {listed.map((r) => {
              const open = r.id === recipe.id;
              const cls = `tb-book-page ${open ? 'on' : ''}`;
              return r.signature ? (
                <div className={cls} key={r.id} aria-hidden={!open}>
                  <span className="tb-book-tag">Signature dish · cook it</span>
                  <span className="tb-book-emoji">{cooked.includes(r.id) ? r.emoji : '?'}</span>
                  <h4>{r.dish}</h4>
                  <p className="tb-book-hint">“{r.hint}”</p>
                  <p className="tb-book-count">{r.ingredients.length} ingredients</p>
                  <div className="tb-book-slots">
                    {r.ingredients.map((ing, i) => {
                      const known = cooked.includes(r.id) || i < (hints[r.id] ?? 0);
                      return (
                        <button
                          key={i}
                          className={`tb-book-slot ${known ? 'known' : ''}`}
                          disabled={!known || cooking}
                          onClick={() => known && !pot.includes(ing) && toggle(ing)}
                          title={known ? `Add ${ing} to the pot` : 'Burn a dish with this page open to reveal it'}
                        >
                          {known ? ing : '?'}
                        </button>
                      );
                    })}
                  </div>
                  {cooked.includes(r.id) && <span className="tb-book-done">COOKED ✓</span>}
                </div>
              ) : (
                <div className={cls} key={r.id} aria-hidden={!open}>
                  <span className="tb-book-tag menu">{r.secret ? 'Secret recipe' : 'From the menu · read it'}</span>
                  <span className="tb-book-emoji">{r.emoji}</span>
                  <h4>{r.dish}</h4>
                  <p className="tb-book-blurb">{r.blurb}</p>
                  <div className="tb-book-slots">
                    {r.ingredients.map((ing) => (
                      <span key={ing} className="tb-book-slot known static">
                        {ing}
                      </span>
                    ))}
                  </div>
                  <a className="tb-book-link" href={r.link} target="_blank" rel="noopener">
                    {r.linkLabel} ↗
                  </a>
                </div>
              );
            })}
          </div>
          <div className="tb-book-nav">
            <button className="tb-btn ghost sm" onClick={() => setPage((p) => (p - 1 + listed.length) % listed.length)}>
              ←
            </button>
            <span>
              {page + 1} / {listed.length}
            </span>
            <button className="tb-btn ghost sm" onClick={() => setPage((p) => (p + 1) % listed.length)}>
              →
            </button>
          </div>
          <p className="tb-small">Cook the three signature dishes to finish the kitchen. Stuck? Every burnt dish reveals one ingredient of the signature page that's open. Some recipes are not in the book at all.</p>
        </div>
      </div>
    </Modal>
  );
}
