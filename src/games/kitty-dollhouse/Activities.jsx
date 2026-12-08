// Room activities that grant a cat's wish. Each is a few big, simple steps
// with taps and rubs; no timers, no failing.
import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../../lib/sound.js';
import { CatArt } from './Art.jsx';

function Shell({ title, cat, steps, at, children, onCancel }) {
  return (
    <div className="kd-act">
      <div className="kd-act-top">
        <button className="small secondary" onClick={onCancel}>✕</button>
        <b>{title}</b>
        <span className="kd-steps">{steps.map((_, i) => <span key={i} className={i < at ? 'done' : i === at ? 'now' : ''} />)}</span>
      </div>
      <div className="kd-act-say">{steps[Math.min(at, steps.length - 1)]}</div>
      <div className="kd-act-stage">{children}</div>
      <div className="kd-act-cat">for <b>{cat.name}</b></div>
    </div>
  );
}

// Rubbing: counts how far your finger moves over an element.
function useRub(onRub) {
  const last = useRef(null);
  return {
    onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); last.current = { x: e.clientX, y: e.clientY }; },
    onPointerMove: (e) => {
      if (!last.current) return;
      const d = Math.hypot(e.clientX - last.current.x, e.clientY - last.current.y);
      last.current = { x: e.clientX, y: e.clientY };
      onRub(d, e);
    },
    onPointerUp: () => { last.current = null; },
    onPointerCancel: () => { last.current = null; },
  };
}

function Done({ cat, mood = 'happy', text, onDone }) {
  useEffect(() => { sfx.win(); }, []);
  return (
    <div className="kd-done">
      <div className="kd-hearts">❤️ ❤️ ❤️</div>
      <CatArt breed={cat.breed} mood={mood} size={170} />
      <h2 style={{ margin: 0 }}>{text}</h2>
      <button onClick={onDone}>Yay! 🐾</button>
    </div>
  );
}

// ---------------- Kitchen: bake kitty treats ----------------
const PANTRY = [['🐟', 'fish'], ['🥛', 'milk'], ['🥚', 'egg'], ['🧈', 'butter'], ['🌾', 'flour'], ['🍓', 'berries']];
const SHAPES = ['🐟', '⭐', '❤️', '🐾'];

export function Baking({ cat, onDone, onCancel, rnd = Math.random }) {
  const recipe = useMemo(() => [...PANTRY].sort(() => rnd() - 0.5).slice(0, 3).map((p) => p[0]), [rnd]);
  const [at, setAt] = useState(0);
  const [inBowl, setInBowl] = useState([]);
  const [oops, setOops] = useState('');
  const [stir, setStir] = useState(0);
  const [shape, setShape] = useState(null);
  const [bake, setBake] = useState(0);
  const [sprinkles, setSprinkles] = useState([]);
  const steps = ['Add what the recipe card says!', 'Stir it up! Swirl your finger in the bowl', 'Pick a treat shape', 'Into the oven!', 'Tap the treats to add sprinkles', 'All done!'];
  const add = (e) => {
    if (inBowl.includes(e)) return;
    if (!recipe.includes(e)) { setOops('Hmm, that’s not on the recipe card'); sfx.bonk(); setTimeout(() => setOops(''), 1400); return; }
    const next = [...inBowl, e];
    setInBowl(next);
    sfx.point();
    if (next.length === recipe.length) setTimeout(() => setAt(1), 500);
  };
  const rub = useRub((d) => {
    if (at !== 1) return;
    setStir((s) => { const n = Math.min(100, s + d / 14); if (n >= 100 && s < 100) { sfx.win(); setTimeout(() => setAt(2), 400); } return n; });
  });
  useEffect(() => {
    if (at !== 3) return undefined;
    const t = setInterval(() => setBake((b) => Math.min(100, b + 4)), 100);
    return () => clearInterval(t);
  }, [at]);
  useEffect(() => { if (bake >= 100 && at === 3) sfx.win(); }, [bake, at]);

  if (at >= 5) return <Done cat={cat} text={`${cat.name} loves the ${shape} treats!`} onDone={onDone} />;
  return (
    <Shell title="Kitchen" cat={cat} steps={steps} at={at} onCancel={onCancel}>
      {at === 0 && (
        <>
          <div className="kd-card">📜 Recipe: {recipe.map((e) => <span key={e} className={inBowl.includes(e) ? 'got' : ''}>{e}</span>)}</div>
          <div className="kd-bowl">{inBowl.map((e) => <span key={e}>{e}</span>)}</div>
          <div className="kd-pantry">{PANTRY.map(([e, name]) => <button key={e} className={inBowl.includes(e) ? 'used' : ''} onClick={() => add(e)} aria-label={name}>{e}</button>)}</div>
          {oops && <div className="kd-oops">{oops}</div>}
        </>
      )}
      {at === 1 && (
        <>
          <div className="kd-bowl big" {...rub} style={{ touchAction: 'none', transform: `rotate(${stir * 7}deg)` }}><span>🥄</span>{inBowl.map((e) => <span key={e}>{e}</span>)}</div>
          <div className="kd-meter"><div style={{ width: `${stir}%` }} /></div>
          <button className="small secondary" onClick={() => setStir((s) => { const n = Math.min(100, s + 12); if (n >= 100) setTimeout(() => setAt(2), 300); return n; })}>Or tap to stir</button>
        </>
      )}
      {at === 2 && (
        <div className="kd-pantry">{SHAPES.map((s) => <button key={s} onClick={() => { setShape(s); sfx.point(); setAt(3); }}>{s}</button>)}</div>
      )}
      {at === 3 && (
        <>
          <div className={`kd-oven ${bake >= 100 ? 'ready' : ''}`}><div className="kd-oven-win">{bake >= 100 ? '✨' : '🔥'} {shape}{shape}{shape}</div></div>
          <div className="kd-meter"><div style={{ width: `${bake}%` }} /></div>
          {bake >= 100 && <button onClick={() => setAt(4)}>Ding! Take them out 🧤</button>}
        </>
      )}
      {at === 4 && (
        <>
          <div className="kd-tray" onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setSprinkles((s) => [...s, { x: e.clientX - r.left, y: e.clientY - r.top, c: ['#ff7ad8', '#3cb4ff', '#ffd23d', '#3cd8a0'][s.length % 4] }]);
            sfx.tap();
          }}>
            <span>{shape}</span><span>{shape}</span><span>{shape}</span>
            {sprinkles.map((p, i) => <i key={i} style={{ left: p.x, top: p.y, background: p.c }} />)}
          </div>
          {sprinkles.length >= 4 && <button onClick={() => setAt(5)}>Give them to {cat.name}! 🍪</button>}
        </>
      )}
    </Shell>
  );
}

// ---------------- Spa: bubble bath ----------------
export function Spa({ cat, onDone, onCancel }) {
  const [at, setAt] = useState(0);
  const [water, setWater] = useState(0);
  const [bubbles, setBubbles] = useState(0);
  const [dry, setDry] = useState(0);
  const steps = ['Tap the faucet to fill the tub', 'Scrub-a-dub! Rub the kitty with bubbles', 'Tap the shower to rinse', 'Rub with the fluffy towel to dry off', 'So clean!'];
  useEffect(() => {
    if (at !== 0 || water === 0 || water >= 100) return undefined;
    const t = setInterval(() => setWater((w) => { const n = Math.min(100, w + 5); if (n >= 100) setTimeout(() => setAt(1), 300); return n; }), 80);
    return () => clearInterval(t);
  }, [at, water]);
  const scrub = useRub((d) => { if (at === 1) setBubbles((b) => { const n = Math.min(14, b + d / 40); if (n >= 14 && b < 14) { sfx.win(); setTimeout(() => setAt(2), 400); } return n; }); });
  const towel = useRub((d) => { if (at === 3) setDry((v) => { const n = Math.min(100, v + d / 10); if (n >= 100 && v < 100) setTimeout(() => setAt(4), 300); return n; }); });
  const rinse = () => {
    sfx.point();
    const t = setInterval(() => setBubbles((b) => { const n = Math.max(0, b - 1); if (n === 0) { clearInterval(t); setTimeout(() => setAt(3), 300); } return n; }), 110);
  };
  if (at >= 4) return <Done cat={cat} text={`${cat.name} is squeaky clean and fluffy!`} onDone={onDone} />;
  return (
    <Shell title="Spa" cat={cat} steps={steps} at={at} onCancel={onCancel}>
      <div className="kd-tub">
        {at === 0 && <button className="kd-faucet" onClick={() => { if (!water) { setWater(1); sfx.tap(); } }}>🚰</button>}
        {at === 2 && <button className="kd-faucet" onClick={rinse}>🚿</button>}
        <div className="kd-cat-in" {...(at === 1 ? scrub : at === 3 ? towel : {})} style={{ touchAction: 'none' }}>
          <CatArt breed={cat.breed} mood={at >= 1 ? 'happy' : 'idle'} size={150} bubbles={Math.round(bubbles)} wet={at >= 2 && at < 4 && dry < 60} />
          {at === 3 && <span className="kd-towel">🧺</span>}
        </div>
        <div className="kd-water" style={{ height: `${at === 0 ? water * 0.45 : 45}%` }} />
      </div>
      {at === 1 && <div className="kd-meter"><div style={{ width: `${(bubbles / 14) * 100}%` }} /></div>}
      {at === 3 && <div className="kd-meter"><div style={{ width: `${dry}%` }} /></div>}
    </Shell>
  );
}

// ---------------- Bedroom: bedtime ----------------
export function Bedtime({ cat, onDone, onCancel }) {
  const [at, setAt] = useState(0);
  const [fluff, setFluff] = useState(0);
  const [tuck, setTuck] = useState(0);
  const [dark, setDark] = useState(false);
  const steps = ['Fluff the pillow (tap it 3 times)', 'Pull the blanket up to tuck them in', 'Tap the lamp for lights out', 'Sweet dreams!'];
  const drag = useRub((d, e) => { if (at === 1) setTuck((v) => { const n = Math.min(100, v + d / 3); if (n >= 100 && v < 100) { sfx.point(); setTimeout(() => setAt(2), 300); } return n; }); void e; });
  useEffect(() => { if (at === 3) { const t = setTimeout(() => setAt(4), 2200); return () => clearTimeout(t); } return undefined; }, [at]);
  if (at >= 4) return <Done cat={cat} mood="sleepy" text={`${cat.name} is fast asleep. Shhh!`} onDone={onDone} />;
  return (
    <Shell title="Bedroom" cat={cat} steps={steps} at={at} onCancel={onCancel}>
      <div className={`kd-bed-room ${dark ? 'dark' : ''}`}>
        <button className="kd-lamp" onClick={() => { if (at === 2) { setDark(true); sfx.tap(); setAt(3); } }} aria-label="Lamp">{dark ? '🌙' : '💡'}</button>
        <div className="kd-bed">
          <button className="kd-pillow" style={{ transform: `scale(${1 + fluff * 0.12})` }} onClick={() => { if (at === 0) { sfx.tap(); setFluff((f) => { if (f + 1 >= 3) setTimeout(() => setAt(1), 300); return f + 1; }); } }} aria-label="Pillow" />
          <div className="kd-bed-cat"><CatArt breed={cat.breed} mood={at >= 3 ? 'sleepy' : 'idle'} size={110} /></div>
          <div className="kd-blanket" {...drag} style={{ touchAction: 'none', height: `${25 + tuck * 0.45}%` }}>{at === 1 && tuck < 100 && <span>⬆️ drag up</span>}</div>
        </div>
        {at === 3 && <div className="kd-zzz">💤</div>}
      </div>
    </Shell>
  );
}

export const ACTIVITY_FOR = { kitchen: Baking, spa: Spa, bedroom: Bedtime };
