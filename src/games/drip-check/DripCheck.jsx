// Drip Check (2024 dress-up contest style): soft gradients, a big paper doll,
// chunky chips, and a runway at the end of each round.
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sound.js';
import {
  ROUNDS, ROUND_SECONDS, SLOTS, SLOT_NAMES, COLORS, ITEMS, itemById, newGame, scoreRound, nextRound,
} from './engine.js';

const shade = (hex, k = 0.75) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
};
const ST = { stroke: '#1b1622', strokeWidth: 3, strokeLinejoin: 'round' };

function Back({ id, c }) {
  if (id === 'wings') return <g {...ST} fill={c} opacity="0.9"><ellipse cx="62" cy="150" rx="40" ry="55" transform="rotate(-20 62 150)" /><ellipse cx="138" cy="150" rx="40" ry="55" transform="rotate(20 138 150)" /></g>;
  if (id === 'cape') return <path {...ST} fill={c} d="M70 112 L130 112 L160 290 L40 290 Z" />;
  return null;
}

function Hat({ id, c }) {
  const d = shade(c);
  switch (id) {
    case 'cap': return <g {...ST}><path fill={c} d="M66 62 Q100 20 134 62 Z" /><path fill={d} d="M100 60 L156 60 L150 68 L100 68 Z" /></g>;
    case 'crown': return <path {...ST} fill={c} d="M70 50 L76 22 L88 40 L100 16 L112 40 L124 22 L130 50 Z" />;
    case 'beanie': return <g {...ST}><path fill={c} d="M64 64 Q100 8 136 64 Z" /><rect fill={d} x="62" y="56" width="76" height="12" rx="6" /><circle fill={d} cx="100" cy="22" r="9" /></g>;
    case 'sunhat': return <g {...ST}><ellipse fill={c} cx="100" cy="52" rx="62" ry="14" /><path fill={c} d="M72 52 Q100 14 128 52 Z" /><rect fill={d} x="74" y="42" width="52" height="7" /></g>;
    case 'helmet': return <g {...ST}><circle fill="rgba(190,230,255,.35)" cx="100" cy="70" r="46" /><path fill="none" stroke={c} strokeWidth="9" d="M58 92 Q100 124 142 92" /></g>;
    case 'witch': return <g {...ST}><ellipse fill={c} cx="100" cy="50" rx="56" ry="10" /><path fill={c} d="M74 50 L112 -4 L126 50 Z" /><rect fill={COLORS.purple} x="76" y="40" width="48" height="7" /></g>;
    case 'headphones': return <g {...ST}><path fill="none" stroke={c} strokeWidth="8" d="M64 74 Q100 10 136 74" /><rect fill={c} x="56" y="62" width="16" height="26" rx="6" /><rect fill={c} x="128" y="62" width="16" height="26" rx="6" /></g>;
    case 'flowers': return <g {...ST}>{[72, 86, 100, 114, 128].map((x, i) => <circle key={x} fill={i % 2 ? c : '#ffffff'} cx={x} cy={i % 2 ? 40 : 44} r="8" />)}</g>;
    default: return null;
  }
}

function Top({ id, c }) {
  const d = shade(c);
  const torso = <rect fill={c} x="66" y="108" width="68" height="94" rx="18" />;
  const longSleeves = <g><rect fill={c} x="46" y="112" width="22" height="78" rx="10" /><rect fill={c} x="132" y="112" width="22" height="78" rx="10" /></g>;
  const shortSleeves = <g><rect fill={c} x="46" y="112" width="24" height="34" rx="10" /><rect fill={c} x="130" y="112" width="24" height="34" rx="10" /></g>;
  switch (id) {
    case 'tee': return <g {...ST}>{shortSleeves}{torso}</g>;
    case 'jersey': return <g {...ST}>{shortSleeves}{torso}<text x="100" y="168" textAnchor="middle" fontSize="34" fontWeight="900" fill="#fff" stroke="none">10</text></g>;
    case 'hoodie': return <g {...ST}>{longSleeves}{torso}<rect fill={d} x="80" y="160" width="40" height="22" rx="8" /><path fill="none" d="M88 112 L92 132 M112 112 L108 132" /></g>;
    case 'sweater': return <g {...ST}>{longSleeves}{torso}{[128, 150, 172].map((y) => <rect key={y} fill="#fff" stroke="none" x="68" y={y} width="64" height="6" />)}</g>;
    case 'jacket': return <g {...ST}>{longSleeves}{torso}<path fill={d} d="M100 110 L80 110 L94 160 Z M100 110 L120 110 L106 160 Z" /></g>;
    case 'suit': return <g {...ST}>{longSleeves}{torso}<circle fill={COLORS.silver} cx="100" cy="146" r="14" /><circle fill={COLORS.red} cx="100" cy="146" r="5" /></g>;
    case 'tux': return <g {...ST}>{longSleeves}{torso}<path fill="#fff" d="M86 110 L114 110 L100 170 Z" /><path fill="#1b1622" d="M90 116 L100 122 L110 116 L110 128 L100 122 L90 128 Z" /></g>;
    case 'gown': return <g {...ST}><path fill={c} d="M70 110 L130 110 L134 180 L170 300 L30 300 L66 180 Z" /><rect fill={d} x="66" y="170" width="68" height="10" /></g>;
    default: return null;
  }
}

function Bottom({ id, c }) {
  const d = shade(c);
  const legs = <g><rect fill={c} x="72" y="196" width="26" height="96" rx="10" /><rect fill={c} x="102" y="196" width="26" height="96" rx="10" /></g>;
  switch (id) {
    case 'shorts': return <g {...ST}><rect fill={c} x="70" y="194" width="30" height="40" rx="8" /><rect fill={c} x="100" y="194" width="30" height="40" rx="8" /></g>;
    case 'jeans': return <g {...ST}>{legs}<path fill="none" stroke={d} d="M85 210 L85 286 M115 210 L115 286" /></g>;
    case 'sweats': return <g {...ST}>{legs}<rect fill={d} x="72" y="280" width="26" height="12" rx="5" /><rect fill={d} x="102" y="280" width="26" height="12" rx="5" /></g>;
    case 'spacepants': return <g {...ST}>{legs}<rect fill={COLORS.silver} stroke="none" x="80" y="200" width="6" height="90" /><rect fill={COLORS.silver} stroke="none" x="114" y="200" width="6" height="90" /></g>;
    case 'skirt': return <path {...ST} fill={c} d="M70 194 L130 194 L146 248 L54 248 Z" />;
    case 'tutu': return <path {...ST} fill={c} d="M68 194 L132 194 L156 222 Q144 234 134 226 Q122 240 110 228 Q100 242 90 228 Q78 240 66 226 Q56 234 44 222 Z" />;
    default: return null;
  }
}

function Shoes({ id, c }) {
  const pair = (fn) => <g {...ST}>{fn(85)}{fn(115)}</g>;
  switch (id) {
    case 'sneakers': return pair((x) => <g key={x}><ellipse fill={c} cx={x} cy="298" rx="20" ry="11" /><rect fill="#fff" x={x - 20} y="300" width="40" height="6" rx="3" /></g>);
    case 'flipflops': return pair((x) => <g key={x}><ellipse fill={c} cx={x} cy="302" rx="18" ry="6" /><path fill="none" d={`M${x - 8} 300 L${x} 292 L${x + 8} 300`} /></g>);
    case 'boots': return pair((x) => <path key={x} fill={c} d={`M${x - 13} 262 L${x + 13} 262 L${x + 13} 296 L${x + 20} 296 L${x + 20} 306 L${x - 13} 306 Z`} />);
    case 'heels': return pair((x) => <g key={x}><path fill={c} d={`M${x - 14} 304 Q${x} 288 ${x + 16} 300 L${x + 16} 306 L${x - 14} 306 Z`} /><rect fill={c} x={x - 14} y="304" width="5" height="10" /></g>);
    case 'moonboots': return pair((x) => <rect key={x} fill={c} x={x - 18} y="270" width="36" height="38" rx="14" />);
    default: return null;
  }
}

function Extra({ id, c }) {
  switch (id) {
    case 'shades': return <g {...ST} fill={c}><rect x="72" y="62" width="24" height="14" rx="5" /><rect x="104" y="62" width="24" height="14" rx="5" /><path fill="none" d="M96 68 L104 68" /></g>;
    case 'scarf': return <g {...ST} fill={c}><rect x="66" y="102" width="68" height="16" rx="8" /><rect x="110" y="110" width="16" height="44" rx="6" /></g>;
    case 'wand': return <g {...ST}><path fill="none" stroke="#5a3a1a" strokeWidth="6" d="M150 186 L170 140" /><path fill={c} d="M170 122 L175 134 L188 134 L178 142 L182 155 L170 147 L158 155 L162 142 L152 134 L165 134 Z" /></g>;
    case 'bag': return <g {...ST}><path fill="none" d="M136 118 L152 196" /><rect fill={c} x="138" y="190" width="34" height="28" rx="6" /></g>;
    case 'guitar': return <g {...ST}><rect fill="#5a3a1a" x="116" y="110" width="10" height="70" transform="rotate(35 121 145)" /><ellipse fill={c} cx="92" cy="178" rx="26" ry="20" transform="rotate(35 92 178)" /><circle fill="#1b1622" cx="92" cy="178" r="6" /></g>;
    case 'trophy': return <g {...ST} fill={c}><path d="M146 160 L174 160 L170 184 L150 184 Z" /><rect x="154" y="184" width="12" height="10" /><rect x="148" y="194" width="24" height="6" /></g>;
    default: return null;
  }
}

// The paper doll. skin = the kid's character color.
export function Doll({ look, skin = '#e0a043', size = 200 }) {
  const get = (s) => look[s] && { id: look[s].id, c: COLORS[look[s].color] || '#ccc' };
  const hat = get('hat'); const top = get('top'); const bottom = get('bottom'); const shoes = get('shoes'); const extra = get('extra');
  const gown = top && itemById(top.id)?.full;
  return (
    <svg viewBox="-10 -10 220 330" width={size} height={size * 1.5} role="img" aria-label="Your outfit">
      {extra && ['wings', 'cape'].includes(extra.id) && <Back id={extra.id} c={extra.c} />}
      {/* body */}
      <g {...ST} fill={skin}>
        <rect x="48" y="112" width="20" height="78" rx="10" />
        <rect x="132" y="112" width="20" height="78" rx="10" />
        <rect x="74" y="190" width="22" height="104" rx="10" />
        <rect x="104" y="190" width="22" height="104" rx="10" />
        <rect x="68" y="106" width="64" height="96" rx="20" />
        <circle cx="100" cy="68" r="38" />
      </g>
      <g>
        <circle fill="#fff" cx="86" cy="66" r="8" /><circle fill="#fff" cx="114" cy="66" r="8" />
        <circle fill="#1b1622" cx="88" cy="67" r="4" /><circle fill="#1b1622" cx="116" cy="67" r="4" />
        <path fill="none" stroke="#1b1622" strokeWidth="3" strokeLinecap="round" d="M88 86 Q100 96 112 86" />
      </g>
      {bottom && !gown && <Bottom id={bottom.id} c={bottom.c} />}
      {shoes && <Shoes id={shoes.id} c={shoes.c} />}
      {top && <Top id={top.id} c={top.c} />}
      {hat && <Hat id={hat.id} c={hat.c} />}
      {extra && !['wings', 'cape'].includes(extra.id) && <Extra id={extra.id} c={extra.c} />}
    </svg>
  );
}

function Dress({ g, skin, onDone }) {
  const [slot, setSlot] = useState('hat');
  const [color, setColor] = useState('pink');
  const [, force] = useState(0);
  const [left, setLeft] = useState(ROUND_SECONDS);
  const theme = g.themes[g.round];
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const end = Date.now() + ROUND_SECONDS * 1000;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s <= 0) { clearInterval(t); doneRef.current(); }
    }, 250);
    return () => clearInterval(t);
  }, []);
  const wear = (id) => {
    const cur = g.look[slot];
    if (cur?.id === id) delete g.look[slot]; else g.look[slot] = { id, color };
    if (slot === 'top' && itemById(id)?.full) delete g.look.bottom;
    if (slot === 'bottom' && g.look.top && itemById(g.look.top.id)?.full) delete g.look.top;
    sfx.tap();
    force((n) => n + 1);
  };
  const paint = (c) => {
    setColor(c);
    if (g.look[slot]) { g.look[slot] = { ...g.look[slot], color: c }; force((n) => n + 1); }
  };
  return (
    <div className="drip-dress">
      <div className="drip-theme">
        <b>{theme.emoji} {theme.name}</b>
        <span className={`pill ${left <= 10 ? 'drip-hurry' : ''}`}>⏱ {left}s</span>
      </div>
      <div className="drip-doll"><Doll look={g.look} skin={skin} size={170} /></div>
      <div className="row drip-tabs">
        {SLOTS.map((s) => <button key={s} className={`chip ${slot === s ? 'on' : ''}`} onClick={() => setSlot(s)}>{SLOT_NAMES[s]}</button>)}
      </div>
      <div className="drip-items">
        {ITEMS.filter((i) => i.slot === slot).map((i) => (
          <button key={i.id} className={`chip ${g.look[slot]?.id === i.id ? 'on' : ''}`} onClick={() => wear(i.id)}>{i.name}</button>
        ))}
      </div>
      <div className="drip-colors" role="radiogroup" aria-label="Color">
        {Object.entries(COLORS).map(([name, hex]) => (
          <button key={name} role="radio" aria-checked={color === name} aria-label={name} className={`drip-swatch ${color === name ? 'on' : ''}`} style={{ background: hex }} onClick={() => paint(name)} />
        ))}
      </div>
      <button className="drip-go" onClick={onDone}>Walk the runway ✨</button>
    </div>
  );
}

function Runway({ res, skin, last, onNext }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (shown >= res.entries.length) return undefined;
    const t = setTimeout(() => { setShown((n) => n + 1); sfx.point(); }, 900);
    return () => clearTimeout(t);
  }, [shown, res.entries.length]);
  const all = shown >= res.entries.length;
  return (
    <div className="drip-runway">
      <h2 style={{ margin: 0 }}>{res.theme.emoji} {res.theme.name}</h2>
      <div className="drip-models">
        {res.entries.map((e, i) => (
          <div key={e.name} className={`drip-model ${e.me ? 'me' : ''}`} style={{ opacity: i < shown ? 1 : 0.25 }}>
            <Doll look={e.look} skin={e.me ? skin : ['#ff7ad8', '#8a8598', '#ffd23d'][i - 1]} size={70} />
            <b>{e.name}</b>
            {i < shown && <span className="drip-score">{e.scores.map((s) => s.score).join(' · ')} = {e.total}</span>}
          </div>
        ))}
      </div>
      {all && (
        <div className="panel drip-verdict">
          <b>{['🥇 You won the round!', '🥈 2nd place!', '🥉 3rd place', '4th place. Next time!'][res.place]}</b> +{res.pts} points
          {res.entries[0].scores.map((s) => <div key={s.judge} className="small">{s.judge}: “{s.quote}” <b>{s.score}</b></div>)}
          <button style={{ marginTop: 10, width: '100%' }} onClick={onNext}>{last ? 'See final score' : 'Next theme ▶'}</button>
        </div>
      )}
    </div>
  );
}

export default function DripCheck({ onEnd, look }) {
  const game = useRef(null);
  if (!game.current) game.current = newGame();
  const g = game.current;
  const [phase, setPhase] = useState('intro');
  const [res, setRes] = useState(null);
  const skin = look?.color || '#e0a043';
  const theme = g.themes[Math.min(g.round, g.themes.length - 1)];
  const ended = useRef(false);

  if (phase === 'intro') {
    return (
      <div className="screen drip">
        <p className="muted" style={{ margin: 0 }}>Round {g.round + 1} of {ROUNDS}</p>
        <div className="drip-big">{theme.emoji}</div>
        <h1 style={{ margin: 0 }}>{theme.name}</h1>
        <p>Dress for the theme. Pick colors that fit and go together. You have {ROUND_SECONDS} seconds!</p>
        <button className="drip-go" onClick={() => { sfx.win(); setPhase('dress'); }}>Start ✨</button>
      </div>
    );
  }
  if (phase === 'dress') {
    return <div className="screen top drip"><Dress g={g} skin={skin} onDone={() => { setRes(scoreRound(g)); setPhase('runway'); sfx.win(); }} /></div>;
  }
  if (phase === 'runway') {
    const last = g.round + 1 >= ROUNDS;
    return (
      <div className="screen top drip">
        <Runway res={res} skin={skin} last={last} onNext={() => {
          nextRound(g);
          if (g.over) setPhase('final'); else setPhase('intro');
        }} />
      </div>
    );
  }
  const wins = g.results.filter((r) => r.place === 0).length;
  return (
    <div className="screen drip">
      <h1 style={{ margin: 0 }}>Drip Check done! 💅</h1>
      <p>{wins ? `You won ${wins} of ${ROUNDS} rounds!` : 'Fierce effort!'} Total: <b>{g.total}</b> points.</p>
      <div className="row" style={{ gap: 8 }}>{g.results.map((r) => <div key={r.theme.id} className="drip-model"><Doll look={r.entries[0].look} skin={skin} size={70} /><span className="small">{r.theme.emoji} {['1st', '2nd', '3rd', '4th'][r.place]}</span></div>)}</div>
      <button onClick={() => { if (!ended.current) { ended.current = true; onEnd(g.score); } }}>See your score</button>
    </div>
  );
}
