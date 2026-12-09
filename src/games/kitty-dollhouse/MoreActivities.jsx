// More room activities: craft room, music room, rooftop garden, garage.
// Same rules as the others: big simple steps, taps and rubs, no failing.
import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx, beep } from '../../lib/sound.js';
import { CatArt } from './Art.jsx';
import { Shell, useRub, Done, Baking, Spa, Bedtime } from './Activities.jsx';

// ---------------- Craft room: paint a picture ----------------
const PAPERS = ['#ffffff', '#fff3c4', '#d9f6f4', '#ffd9ef'];
const CRAYONS = ['#ff5c8a', '#ffb02e', '#ffd23d', '#3cbf6a', '#3cb4ff', '#8a4fe0', '#6a3a18'];
const STICKERS = ['🐟', '⭐', '❤️', '🌈', '🐾', '🦋'];
const FRAMES = [['Gold', '#e8b830'], ['Pink', '#ff7ad8'], ['Wood', '#a0622e']];
const PAINT_GOAL = 900; // how much painting before you can move on

export function Craft({ cat, onDone, onCancel }) {
  const [at, setAt] = useState(0);
  const [paper, setPaper] = useState(PAPERS[0]);
  const [crayon, setCrayon] = useState(CRAYONS[0]);
  const [painted, setPainted] = useState(0);
  const [sticker, setSticker] = useState(STICKERS[0]);
  const [stamps, setStamps] = useState([]);
  const [frame, setFrame] = useState(null);
  const [pic, setPic] = useState(null);
  const canvas = useRef();
  const paperEl = useRef();
  const last = useRef(null);
  const steps = ['Pick your paper', 'Paint with your finger!', 'Tap the picture to add stickers', 'Pick a frame', 'What a masterpiece!'];

  const spot = (e) => { const r = paperEl.current.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 280, y: ((e.clientY - r.top) / r.height) * 200 }; };
  const paintDown = (e) => {
    if (at !== 1) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    last.current = spot(e);
    const x = canvas.current.getContext('2d');
    x.fillStyle = crayon; x.beginPath(); x.arc(last.current.x, last.current.y, 6, 0, 7); x.fill();
  };
  const paintMove = (e) => {
    if (at !== 1 || !last.current) return;
    const p = spot(e);
    const x = canvas.current.getContext('2d');
    x.strokeStyle = crayon; x.lineWidth = 12; x.lineCap = 'round';
    x.beginPath(); x.moveTo(last.current.x, last.current.y); x.lineTo(p.x, p.y); x.stroke();
    const d = Math.hypot(p.x - last.current.x, p.y - last.current.y);
    last.current = p;
    setPainted((v) => Math.min(PAINT_GOAL, v + d));
  };
  const paintUp = () => { last.current = null; };
  const stamp = (e) => {
    if (at !== 2) return;
    const p = spot(e);
    setStamps((s) => [...s, { ...p, e: sticker }]);
    sfx.tap();
  };
  useEffect(() => {
    if (at !== 1 || !canvas.current) return;
    const x = canvas.current.getContext('2d');
    x.fillStyle = paper; x.fillRect(0, 0, 280, 200);
  }, [at, paper]);
  const nextFromPaint = () => { setPic(canvas.current.toDataURL()); sfx.point(); setAt(2); };

  const picture = (
    <div className="kd-paper" ref={paperEl} style={{ background: paper, borderColor: frame ? frame[1] : 'transparent' }}>
      {at === 1
        ? <canvas ref={canvas} width={280} height={200} onPointerDown={paintDown} onPointerMove={paintMove} onPointerUp={paintUp} onPointerCancel={paintUp} style={{ touchAction: 'none' }} aria-label="Paper to paint on" />
        : pic ? <img src={pic} alt="" draggable={false} onPointerDown={stamp} /> : <div onPointerDown={stamp} style={{ width: '100%', height: '100%' }} />}
      {stamps.map((s, i) => <span key={i} className="kd-stamp" style={{ left: `${(s.x / 280) * 100}%`, top: `${(s.y / 200) * 100}%` }}>{s.e}</span>)}
    </div>
  );

  if (at >= 4) {
    return (
      <Done cat={cat} text={`${cat.name} hung your picture on the wall!`} onDone={onDone}>
        {picture}
      </Done>
    );
  }
  return (
    <Shell title="Craft Room" cat={cat} steps={steps} at={at} onCancel={onCancel}>
      {at === 0 && (
        <div className="kd-swatches">
          {PAPERS.map((c) => <button key={c} style={{ background: c }} aria-label="Paper" onClick={() => { setPaper(c); sfx.point(); setAt(1); }} />)}
        </div>
      )}
      {at >= 1 && picture}
      {at === 1 && (
        <>
          <div className="kd-swatches small">
            {CRAYONS.map((c) => <button key={c} className={c === crayon ? 'on' : ''} style={{ background: c }} aria-label="Crayon" onClick={() => { setCrayon(c); sfx.tap(); }} />)}
          </div>
          <div className="kd-meter"><div style={{ width: `${(painted / PAINT_GOAL) * 100}%` }} /></div>
          {painted >= PAINT_GOAL * 0.6 && <button onClick={nextFromPaint}>All done painting! 🖌️</button>}
        </>
      )}
      {at === 2 && (
        <>
          <div className="kd-pantry">{STICKERS.map((s) => <button key={s} className={s === sticker ? 'on' : ''} onClick={() => { setSticker(s); sfx.tap(); }}>{s}</button>)}</div>
          {stamps.length >= 3 && <button onClick={() => setAt(3)}>Pick a frame 🖼️</button>}
        </>
      )}
      {at === 3 && (
        <div className="kd-names">
          {FRAMES.map((f) => <button key={f[0]} style={{ background: f[1] }} onClick={() => { setFrame(f); sfx.win(); setTimeout(() => setAt(4), 600); }}>{f[0]}</button>)}
        </div>
      )}
    </Shell>
  );
}

// ---------------- Music room: play a song ----------------
// Rainbow keys, low to high: C D E F G A B C
export const KEYS = [
  ['C', 262, '#ff5c5c'], ['D', 294, '#ffb02e'], ['E', 330, '#ffd23d'], ['F', 349, '#3cbf6a'],
  ['G', 392, '#3cd8c8'], ['A', 440, '#3cb4ff'], ['B', 494, '#8a6cff'], ['C2', 523, '#ff7ad8'],
];
// Old public-domain tunes, as key numbers
export const SONGS = [
  { name: 'Twinkle Twinkle', emoji: '⭐', notes: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { name: 'Mary Had a Little Lamb', emoji: '🐑', notes: [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4] },
  { name: 'Hot Cross Buns', emoji: '🥯', notes: [2, 1, 0, 2, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 1, 0] },
  { name: 'Row Your Boat', emoji: '🚣', notes: [0, 0, 0, 1, 2, 2, 1, 2, 3, 4] },
];
const INSTRUMENTS = [['Piano', '🎹', 'triangle'], ['Xylophone', '🔔', 'sine'], ['Robot', '🤖', 'square']];
const play = (k, type) => beep({ freq: KEYS[k][1], dur: 0.35, type, vol: 0.14 });

export function Music({ cat, onDone, onCancel }) {
  const [at, setAt] = useState(0);
  const [song, setSong] = useState(null);
  const [inst, setInst] = useState(INSTRUMENTS[0]);
  const [n, setN] = useState(0);
  const [hit, setHit] = useState(null);
  const steps = ['Pick a song', 'Tap the key that lights up!', 'Take a bow!', 'Bravo!'];
  const press = (k) => {
    play(k, inst[2]);
    setHit(k); setTimeout(() => setHit((h) => (h === k ? null : h)), 160);
    if (at !== 1 || k !== song.notes[n]) return;
    const next = n + 1;
    setN(next);
    if (next >= song.notes.length) setTimeout(() => { sfx.win(); setAt(2); }, 400);
  };
  if (at >= 3) return <Done cat={cat} text={`${cat.name} loved ${song.name}!`} onDone={onDone} />;
  return (
    <Shell title="Music Room" cat={cat} steps={steps} at={at} onCancel={onCancel}>
      {at === 0 && (
        <>
          <div className="kd-names">
            {INSTRUMENTS.map((i) => <button key={i[0]} className={i === inst ? '' : 'secondary'} onClick={() => { setInst(i); play(4, i[2]); }}>{i[1]} {i[0]}</button>)}
          </div>
          <div className="kd-songs">
            {SONGS.map((s) => <button key={s.name} onClick={() => { setSong(s); setN(0); sfx.point(); setAt(1); }}><span>{s.emoji}</span>{s.name}</button>)}
          </div>
        </>
      )}
      {at >= 1 && (
        <>
          <div className={`kd-dancer ${at === 2 ? 'bow' : n > 0 ? 'dance' : ''}`} key={n}><CatArt breed={cat.breed} mood={n > 0 ? 'happy' : 'idle'} size={130} /></div>
          {at === 1 && <div className="kd-meter"><div style={{ width: `${(n / song.notes.length) * 100}%` }} /></div>}
          <div className="kd-piano">
            {KEYS.map(([name, , color], k) => (
              <button key={name} aria-label={name} style={{ background: color }}
                className={`${at === 1 && song.notes[n] === k ? 'next' : ''} ${hit === k ? 'hit' : ''}`}
                onPointerDown={() => press(k)} />
            ))}
          </div>
          {at === 2 && <button onClick={() => { sfx.win(); setAt(3); }}>🙇 Take a bow!</button>}
        </>
      )}
    </Shell>
  );
}

// ---------------- Rooftop garden: play outside ----------------
const FLOWERS = ['🌷', '🌻', '🌸', '🌼', '🌹'];
const BUTTERFLIES = 5;

export function Garden({ cat, onDone, onCancel, rnd = Math.random }) {
  const [at, setAt] = useState(0);
  const [can, setCan] = useState(false);
  const [grown, setGrown] = useState([0, 0, 0]);
  const blooms = useMemo(() => [0, 1, 2].map(() => FLOWERS[Math.floor(rnd() * FLOWERS.length)]), [rnd]);
  const [flies, setFlies] = useState(() => Array.from({ length: BUTTERFLIES }, () => ({ x: 10 + rnd() * 80, y: 10 + rnd() * 50, said: false })));
  const [toss, setToss] = useState(0);
  const [rolling, setRolling] = useState(false);
  const steps = ['Tap the watering can, then water each sprout', 'Tap each butterfly to say hi!', 'Toss the yarn ball 3 times!', 'What a fun day!'];

  useEffect(() => {
    if (at !== 1) return undefined;
    const t = setInterval(() => setFlies((fs) => fs.map((f) => (f.said ? f : {
      ...f, x: Math.max(5, Math.min(90, f.x + (rnd() - 0.5) * 14)), y: Math.max(5, Math.min(60, f.y + (rnd() - 0.5) * 10)),
    }))), 700);
    return () => clearInterval(t);
  }, [at, rnd]);

  const water = (i) => {
    if (at !== 0 || !can || grown[i] >= 3) return;
    sfx.tap();
    const g = grown.map((v, j) => (j === i ? v + 1 : v));
    setGrown(g);
    if (g[i] >= 3) sfx.point();
    if (g.every((v) => v >= 3)) setTimeout(() => setAt(1), 700);
  };
  const hi = (i) => {
    if (flies[i].said) return;
    sfx.point();
    const fs = flies.map((f, j) => (j === i ? { ...f, said: true } : f));
    setFlies(fs);
    if (fs.every((f) => f.said)) setTimeout(() => setAt(2), 700);
  };
  const throwYarn = () => {
    if (rolling) return;
    setRolling(true); sfx.flap();
    setTimeout(() => { setRolling(false); setToss((v) => { if (v + 1 >= 3) setTimeout(() => setAt(3), 500); return v + 1; }); }, 900);
  };

  if (at >= 3) return <Done cat={cat} text={`${cat.name} had the best time in the garden!`} onDone={onDone} />;
  return (
    <Shell title="Rooftop Garden" cat={cat} steps={steps} at={at} onCancel={onCancel}>
      <div className="kd-garden">
        {at === 0 && <button className={`kd-can ${can ? 'on' : ''}`} onClick={() => { setCan(true); sfx.tap(); }} aria-label="Watering can">🚿</button>}
        {at === 1 && flies.map((f, i) => (
          <button key={i} className={`kd-fly ${f.said ? 'said' : ''}`} style={{ left: `${f.x}%`, top: `${f.y}%` }} onPointerDown={() => hi(i)} aria-label="Butterfly">
            {f.said ? '💖' : '🦋'}
          </button>
        ))}
        <div className="kd-beds">
          {grown.map((g, i) => (
            <button key={i} className="kd-sprout" onPointerDown={() => water(i)} aria-label="Sprout">
              <span style={{ fontSize: 26 + g * 10 }}>{g >= 3 ? blooms[i] : '🌱'}</span>
              {at === 0 && can && g < 3 && <i>💧</i>}
            </button>
          ))}
        </div>
        {at === 2 && (
          <>
            <div className={`kd-yarn ${rolling ? 'go' : ''}`}>🧶</div>
            <div className={`kd-chaser ${rolling ? 'go' : ''}`}><CatArt breed={cat.breed} mood="happy" size={90} /></div>
          </>
        )}
      </div>
      {at === 2 && <button onClick={throwYarn} disabled={rolling}>Toss! 🧶 ({toss}/3)</button>}
    </Shell>
  );
}

// ---------------- Garage: go for a drive ----------------
const CAR_COLORS = ['#ff5c8a', '#3cb4ff', '#ffd23d', '#3cbf6a', '#8a4fe0'];
const TRIP = 100;
const SIGHTS = ['🌳', '🏠', '🌳', '🌷', '🏫', '🌳', '⛲', '🏡'];

function Car({ color, cat, bubbles = 0, wet }) {
  return (
    <svg viewBox="0 0 220 120" width="240" height="131" aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d="M20 80 Q20 58 44 56 L68 30 Q74 24 84 24 L146 24 Q156 24 162 32 L182 56 Q206 58 206 80 L206 92 L20 92 Z" fill={color} stroke="#2a1a24" strokeWidth="4" strokeLinejoin="round" />
      <path d="M78 36 L104 36 L104 56 L60 56 Z" fill="#cfefff" stroke="#2a1a24" strokeWidth="3" />
      <path d="M114 36 L146 36 L166 56 L114 56 Z" fill="#cfefff" stroke="#2a1a24" strokeWidth="3" />
      <CatArt breed={cat.breed} mood="happy" size={40} x={120} y={14} />
      <circle cx="62" cy="94" r="18" fill="#2a2433" /><circle cx="62" cy="94" r="7" fill="#c0c8d4" />
      <circle cx="166" cy="94" r="18" fill="#2a2433" /><circle cx="166" cy="94" r="7" fill="#c0c8d4" />
      <circle cx="200" cy="72" r="5" fill="#fff3a0" />
      {wet && <path d="M30 64 q90 -8 170 0" stroke="#9fd8ff" strokeWidth="6" fill="none" opacity=".7" />}
      {Array.from({ length: Math.round(bubbles) }, (_, i) => <circle key={i} cx={30 + ((i * 37) % 170)} cy={40 + ((i * 23) % 48)} r={8 + (i % 3) * 3} fill="#fff" stroke="#9fd8ff" strokeWidth="2" />)}
    </svg>
  );
}

export function Drive({ cat, onDone, onCancel }) {
  const [at, setAt] = useState(0);
  const [bubbles, setBubbles] = useState(0);
  const [rinse, setRinse] = useState(false);
  const [color, setColor] = useState(CAR_COLORS[0]);
  const [gas, setGas] = useState(false);
  const [trip, setTrip] = useState(0);
  const steps = ['Rub the car to wash it', 'Tap the hose to rinse', 'Pick a car color', 'Hold the gas pedal to drive!', 'Ice cream time!'];
  const scrub = useRub((d) => { if (at === 0) setBubbles((b) => { const n = Math.min(12, b + d / 45); if (n >= 12 && b < 12) { sfx.win(); setTimeout(() => setAt(1), 400); } return n; }); });
  useEffect(() => {
    if (at !== 3 || !gas) return undefined;
    const t = setInterval(() => setTrip((v) => { const n = Math.min(TRIP, v + 1.6); if (n >= TRIP && v < TRIP) { sfx.win(); setGas(false); setTimeout(() => setAt(4), 500); } return n; }), 50);
    return () => clearInterval(t);
  }, [at, gas]);
  const doRinse = () => {
    if (rinse) return;
    setRinse(true); sfx.point();
    const t = setInterval(() => setBubbles((b) => { const n = Math.max(0, b - 1); if (n === 0) { clearInterval(t); setTimeout(() => setAt(2), 300); } return n; }), 110);
  };
  const honk = () => { beep({ freq: 392, dur: 0.18, type: 'square', vol: 0.1 }); setTimeout(() => beep({ freq: 392, dur: 0.18, type: 'square', vol: 0.1 }), 200); };

  if (at >= 4) return <Done cat={cat} text={`${cat.name} got a fish-flavored ice cream! 🍦`} onDone={onDone} />;
  return (
    <Shell title="Garage" cat={cat} steps={steps} at={at} onCancel={onCancel}>
      {at < 3 && (
        <div className="kd-wash" {...(at === 0 ? scrub : {})} style={{ touchAction: 'none' }}>
          <Car color={color} cat={cat} bubbles={bubbles} wet={at === 1 && rinse} />
        </div>
      )}
      {at === 0 && <div className="kd-meter"><div style={{ width: `${(bubbles / 12) * 100}%` }} /></div>}
      {at === 1 && <button className="kd-big" onClick={doRinse}>🚿 Rinse!</button>}
      {at === 2 && (
        <div className="kd-swatches">
          {CAR_COLORS.map((c) => <button key={c} style={{ background: c }} aria-label="Car color" onClick={() => { setColor(c); sfx.point(); setTimeout(() => setAt(3), 400); }} />)}
        </div>
      )}
      {at === 3 && (
        <>
          <div className="kd-road">
            <div className="kd-sights" style={{ transform: `translateX(${-trip * 9}px)` }}>
              {SIGHTS.map((s, i) => <span key={i}>{s}</span>)}<span className="kd-shop">🍦</span>
            </div>
            <div className={`kd-drive-car ${gas ? 'go' : ''}`}><Car color={color} cat={cat} /></div>
            <div className="kd-lines" style={{ backgroundPositionX: `${-trip * 30}px` }} />
          </div>
          <div className="kd-meter"><div style={{ width: `${trip}%` }} /></div>
          <div className="kd-pedals">
            <button className="secondary" onClick={honk}>📯 Honk</button>
            <button className="kd-gas" onPointerDown={() => setGas(true)} onPointerUp={() => setGas(false)} onPointerLeave={() => setGas(false)} onPointerCancel={() => setGas(false)}>🦶 Gas</button>
          </div>
        </>
      )}
    </Shell>
  );
}

export const ACTIVITY_FOR = { kitchen: Baking, spa: Spa, bedroom: Bedtime, craft: Craft, music: Music, garden: Garden, garage: Drive };
