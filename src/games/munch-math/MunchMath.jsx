// Munch Math (cozy 2020s learning-app style): soft pastels, a big friendly
// buddy, chunky snack buttons, counting dots for the early levels.
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sound.js';
import { LEVELS, PER_LEVEL, TO_PASS, newGame, answer, advance, finish } from './engine.js';
import { seeded } from '../duel/seed.js';

const SAY = { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by' };
function speak(p) {
  try {
    const u = new SpeechSynthesisUtterance(`${p.a} ${SAY[p.sym]} ${p.b}`);
    u.rate = 0.85;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch { /* no speech on this device */ }
}

function Chompy({ mood, full }) {
  // mood: 'ask' | 'yum' | 'oops' | 'done'
  const open = mood === 'ask';
  const s = 1 + full * 0.18;
  return (
    <svg viewBox="0 0 200 180" className={`chompy ${mood}`} role="img" aria-label="Chompy the hungry buddy">
      <g transform={`translate(100 100) scale(${s} 1) translate(-100 -100)`}>
        <ellipse cx="100" cy="104" rx="78" ry="68" fill="#8a6cff" stroke="#1b1622" strokeWidth="5" />
        <ellipse cx="100" cy="128" rx="44" ry="30" fill="#b9a6ff" />
      </g>
      <path d="M40 52 L30 18 L62 42 Z M160 52 L170 18 L138 42 Z" fill="#8a6cff" stroke="#1b1622" strokeWidth="5" strokeLinejoin="round" />
      {mood === 'oops' ? (
        <g stroke="#1b1622" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M60 72 Q72 64 84 72" /><path d="M116 72 Q128 64 140 72" /></g>
      ) : mood === 'yum' || mood === 'done' ? (
        <g stroke="#1b1622" strokeWidth="5" strokeLinecap="round" fill="none"><path d="M60 76 Q72 62 84 76" /><path d="M116 76 Q128 62 140 76" /></g>
      ) : (
        <g><circle cx="72" cy="72" r="14" fill="#fff" stroke="#1b1622" strokeWidth="4" /><circle cx="128" cy="72" r="14" fill="#fff" stroke="#1b1622" strokeWidth="4" /><circle cx="75" cy="75" r="6" fill="#1b1622" /><circle cx="131" cy="75" r="6" fill="#1b1622" /></g>
      )}
      {open ? (
        <g><ellipse cx="100" cy="114" rx="34" ry="24" fill="#3a1030" stroke="#1b1622" strokeWidth="5" /><ellipse cx="100" cy="126" rx="18" ry="9" fill="#ff7a9a" /><rect x="84" y="90" width="12" height="10" fill="#fff" /><rect x="104" y="90" width="12" height="10" fill="#fff" /></g>
      ) : mood === 'oops' ? (
        <path d="M78 120 Q100 108 122 120" stroke="#1b1622" strokeWidth="5" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M70 108 Q100 140 130 108" stroke="#1b1622" strokeWidth="5" fill="#ff7a9a" strokeLinecap="round" />
      )}
      <circle cx="52" cy="98" r="9" fill="#ff9fc8" opacity="0.7" /><circle cx="148" cy="98" r="9" fill="#ff9fc8" opacity="0.7" />
    </svg>
  );
}

// Counting help: dots for small adding and taking away, rows for small times.
function Dots({ p }) {
  if ((p.sym === '+' || p.sym === '−') && p.a <= 10 && p.b <= 10) {
    const a = Array.from({ length: p.a }, (_, i) => <span key={`a${i}`} className={`mm-dot ${p.sym === '−' && i >= p.a - p.b ? 'gone' : ''}`} />);
    const b = p.sym === '+' ? Array.from({ length: p.b }, (_, i) => <span key={`b${i}`} className="mm-dot two" />) : [];
    return <div className="mm-dots">{a}{b.length > 0 && <span className="mm-gap" />}{b}</div>;
  }
  if (p.sym === '×' && p.a * p.b <= 25) {
    return (
      <div className="mm-rows">
        {Array.from({ length: p.a }, (_, r) => <div key={r} className="mm-dots">{Array.from({ length: p.b }, (_, i) => <span key={i} className="mm-dot" />)}</div>)}
      </div>
    );
  }
  return null;
}

// seed + onProgress: race mode. Each kid's numbers still adapt to them, so
// siblings of different ages can race fairly.
export default function MunchMath({ onEnd, level = 0, onBeat, seed, onProgress }) {
  const race = seed != null;
  const game = useRef(null);
  if (!game.current) game.current = newGame(level, race ? seeded(seed) : Math.random);
  const g = game.current;
  const [, force] = useState(0);
  const redraw = () => force((n) => n + 1);
  const ended = useRef(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const pick = (v) => {
    const r = answer(g, v);
    if (!r) return;
    if (r === 'yum') sfx.point(); else sfx.tap();
    redraw();
    onProgress?.(g.score, { done: g.n + 1, of: PER_LEVEL, right: g.correct });
    timer.current = setTimeout(() => { advance(g); if (g.over) { sfx.win(); } redraw(); }, r === 'yum' ? 1100 : 2600);
  };
  const stop = () => { clearTimeout(timer.current); finish(g); redraw(); };
  const end = () => {
    if (ended.current) return;
    ended.current = true;
    if (g.won) onBeat?.(level);
    onEnd(g.score);
  };

  if (g.phase === 'done' && race) { if (!ended.current) { ended.current = true; setTimeout(() => onEnd(g.score), 0); } return <div className="screen mm"><h2>Done! 😋</h2></div>; }
  if (g.phase === 'done') {
    return (
      <div className="screen mm">
        <div className="mm-buddy"><Chompy mood="done" full={1} /></div>
        <h1 style={{ margin: 0 }}>{g.n >= PER_LEVEL ? 'Chompy is full! 😋' : 'Great snacking!'}</h1>
        <p style={{ margin: 0 }}>You got <b>{g.correct}</b> right{g.best >= 3 ? ` · best streak ${g.best} 🔥` : ''}</p>
        <p style={{ margin: 0 }}>{g.won ? (level + 1 < LEVELS.length ? `You unlocked ${LEVELS[level + 1].name}! 🎉` : 'You beat the last level! 🏆') : `Get ${TO_PASS} right to unlock the next level. You can try again anytime!`}</p>
        <button onClick={end}>See your score</button>
      </div>
    );
  }

  const p = g.prob;
  return (
    <div className="screen top mm">
      <div className="mm-top">
        <span className="pill">{LEVELS[level].name}</span>
        <span className="pill">⭐ {g.score}</span>
      </div>
      <div className="mm-plate" aria-label={`Snack ${g.n + 1} of ${PER_LEVEL}`}>
        {Array.from({ length: PER_LEVEL }, (_, i) => {
          const done = g.log[i];
          return <span key={i} className={`mm-pip ${done ? (done.right ? 'yes' : 'no') : i === g.n ? 'now' : ''}`} />;
        })}
      </div>
      <div className="mm-buddy"><Chompy mood={g.phase} full={g.correct / PER_LEVEL} /></div>
      <div className="mm-problem">
        <span>{p.text} = {g.phase === 'ask' ? '?' : <b className={g.phase === 'yum' ? 'mm-right' : 'mm-show'}>{p.ans}</b>}</span>
        <button className="mm-say" aria-label="Read it to me" onClick={() => speak(p)}>🔊</button>
      </div>
      {g.phase === 'ask' && <Dots p={p} />}
      {g.phase === 'yum' && <div className="mm-bubble">{['Yum! 😋', 'Nom nom!', 'So good!', 'Delicious!', 'More please!'][g.n % 5]}{g.streak >= 3 ? ` 🔥 ${g.streak} in a row!` : ''}</div>}
      {g.phase === 'oops' && <div className="mm-bubble soft">Hmm, not that one. <b>{p.text} = {p.ans}</b></div>}
      <div className="mm-snacks">
        {g.choices.map((c) => {
          const state = g.phase === 'ask' ? '' : c.v === p.ans ? (g.phase === 'yum' ? 'eaten' : 'glow') : c.v === g.picked ? 'wrong' : 'dim';
          return (
            <button key={c.v} className={`mm-snack ${state}`} onClick={() => pick(c.v)} disabled={g.phase !== 'ask'} aria-label={`${c.v}`}>
              <span className="mm-emoji">{c.snack}</span>
              <span className="mm-num">{c.v}</span>
            </button>
          );
        })}
      </div>
      <button className="ghost small" style={{ alignSelf: 'center' }} onClick={stop}>Done for now (keep my points)</button>
    </div>
  );
}
