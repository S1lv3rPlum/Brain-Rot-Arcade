// Rizz Lemonade (2020s cozy tycoon style): pastel cards and chunky buttons for
// planning, a bright street scene for the selling day.
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sound.js';
import {
  DAYS, DAY_SECONDS, SUPPLIES, UPGRADES, DRINKS, WEATHER, CUPS_PER_PITCHER,
  newGame, weatherToday, buy, buyUpgrade, quality, startDay, serve, stepDay, nextMorning, money, has, drinkNow, finish,
} from './engine.js';

const W = 480;
const H = 440;
const BLOB = ['#ff7ad8', '#c9a0ff', '#f3f0ea', '#9fb8d0', '#8a8598', '#a5683a', '#ffd23d', '#e0a043'];

function tasteHint(g) {
  const { lemons, sugar, ice } = g.recipe;
  const w = weatherToday(g);
  if (lemons >= sugar + 3) return 'Way too sour! 😖';
  if (sugar >= lemons + 3) return 'Sugar overload! 🍭';
  if (lemons < 3) return 'Watery. More lemons?';
  if (sugar < 2) return 'A bit sour. More sugar?';
  if (ice < w.iceWant - 1) return `It's ${w.temp}°F. More ice!`;
  if (ice > w.iceWant + 1) return 'Brr, too much ice today';
  return 'Tastes great! 😋';
}

function Stepper({ label, value, set, min, max, step = 1, fmt = (v) => v }) {
  return (
    <div className="row lem-step">
      <span>{label}</span>
      <button className="lem-pm" aria-label={`Less ${label}`} onClick={() => set(Math.max(min, value - step))}>−</button>
      <b>{fmt(value)}</b>
      <button className="lem-pm" aria-label={`More ${label}`} onClick={() => set(Math.min(max, value + step))}>+</button>
    </div>
  );
}

function Header({ g }) {
  const w = weatherToday(g) || WEATHER.sunny;
  return (
    <div className="row lem-head">
      <span className="pill">Day {Math.min(g.dayNum + 1, DAYS)}/{DAYS}</span>
      <span className="pill">{money(g.money)}</span>
      <span className="pill">{w.emoji} {w.temp}°F</span>
      <span className="pill" title="Reputation">{'⭐'.repeat(Math.max(1, Math.round(g.rep * 5)))}</span>
    </div>
  );
}

function Morning({ g, redraw, onStart }) {
  const w = weatherToday(g);
  const q = quality(g);
  const iceNeed = g.recipe.ice * drinkNow(g).iceX;
  const cupsCanMake = Math.min(
    g.stock.cups,
    Math.floor(g.stock.ice / Math.max(1, iceNeed)),
    Math.floor(g.stock.lemons / g.recipe.lemons) * CUPS_PER_PITCHER,
    Math.floor(g.stock.sugar / g.recipe.sugar) * CUPS_PER_PITCHER,
  );
  const set = (fn) => { fn(); redraw(); };
  return (
    <div className="lem-cards">
      <div className="panel lem-card">
        <h3>Forecast</h3>
        <div className="row" style={{ gap: 8 }}>
          {g.forecast.slice(g.dayNum, g.dayNum + 3).map((id, i) => (
            <div key={i} className={`lem-day ${i === 0 ? 'on' : ''}`}><div style={{ fontSize: 28 }}>{WEATHER[id].emoji}</div><small>{i === 0 ? 'Today' : `Day ${g.dayNum + 1 + i}`}</small><small>{WEATHER[id].temp}°F</small></div>
          ))}
        </div>
      </div>
      <div className="panel lem-card">
        <h3>Supplies</h3>
        {Object.entries(SUPPLIES).map(([id, s]) => (
          <div key={id} className="row lem-supply">
            <span>{s.emoji} {s.name}: <b>{g.stock[id]}</b></span>
            <button className="small" disabled={g.money < s.cost} onClick={() => set(() => { buy(g, id); sfx.tap(); })}>+{s.pack} for {money(s.cost)}</button>
          </div>
        ))}
        <p className="small muted" style={{ margin: '6px 0 0' }}>Enough for about <b>{cupsCanMake}</b> cups. Ice melts overnight{has(g, 'cooler') ? ' (the Cooler saves half)' : ''}!</p>
      </div>
      <div className="panel lem-card">
        <h3>Recipe</h3>
        <Stepper label="🍋 Lemons per pitcher" value={g.recipe.lemons} min={1} max={8} set={(v) => set(() => { g.recipe.lemons = v; })} />
        <Stepper label="🍬 Sugar per pitcher" value={g.recipe.sugar} min={0} max={8} set={(v) => set(() => { g.recipe.sugar = v; })} />
        <Stepper label="🧊 Ice per cup" value={g.recipe.ice} min={0} max={8} set={(v) => set(() => { g.recipe.ice = v; })} />
        <div className="lem-meter"><div style={{ width: `${q * 100}%`, background: q > 0.75 ? '#3cbf8a' : q > 0.45 ? '#ffcc33' : '#ff5c5c' }} /></div>
        <p className="small" style={{ margin: '4px 0 0' }}>{tasteHint(g)}</p>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {DRINKS.filter((d) => !d.needs || has(g, d.needs)).map((d) => (
            <button key={d.id} className={`chip ${g.drink === d.id ? 'on' : ''}`} onClick={() => set(() => { g.drink = d.id; })}>{d.name}{d.bonus ? ` (+${d.bonus}¢)` : ''}</button>
          ))}
        </div>
      </div>
      <div className="panel lem-card">
        <h3>Price</h3>
        <Stepper label="Per cup" value={g.price} min={10} max={300} step={5} fmt={money} set={(v) => set(() => { g.price = v; })} />
        <p className="small muted" style={{ margin: '4px 0 0' }}>{w.temp >= 90 ? 'Hot days: people pay more.' : w.temp < 65 ? 'Chilly: keep it cheap.' : 'Nice day for lemonade.'}</p>
      </div>
      {cupsCanMake > 0
        ? <button className="lem-go" onClick={onStart}>Open the stand! 🍋</button>
        : <button className="lem-go" disabled>Buy lemons, sugar, ice and cups first</button>}
    </div>
  );
}

function drawDay(x, g) {
  const d = g.day;
  const w = weatherToday(g);
  const sky = x.createLinearGradient(0, 0, 0, 260);
  sky.addColorStop(0, w.temp >= 90 ? '#ffb070' : w.temp < 62 ? '#8a9ab0' : w.temp < 70 ? '#b8d0e8' : '#8fd3ff');
  sky.addColorStop(1, '#fff6e0');
  x.fillStyle = sky; x.fillRect(0, 0, W, 260);
  // houses in the back
  ['#ffb3d9', '#9fd8ff', '#c9f0a0', '#ffe066'].forEach((c, i) => {
    x.fillStyle = c; x.fillRect(20 + i * 120, 140, 90, 120);
    x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(45 + i * 120, 180, 40, 40);
  });
  x.fillStyle = '#c9c4d6'; x.fillRect(0, 260, W, 60);
  x.fillStyle = '#7ccf4a'; x.fillRect(0, 320, W, H - 320);
  if (w.temp < 62) { x.strokeStyle = 'rgba(80,120,200,.5)'; x.lineWidth = 2; for (let i = 0; i < 40; i++) { const rx = (i * 53 + d.t * 50) % W; const ry = (i * 37 + d.t * 400) % 300; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 4, ry + 12); x.stroke(); } }
  // the stand
  x.fillStyle = '#ffffff'; x.fillRect(240, 200, 130, 90);
  for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#ffe066' : '#ff7ad8'; x.fillRect(232 + i * 25, 170, 25, 30); }
  x.fillStyle = '#1b1622'; x.font = '900 20px "Lilita One", sans-serif'; x.textAlign = 'center';
  x.fillText(`RIZZ LEMONADE ${money(g.price)}`, 305, 224);
  x.fillText(drinkNow(g).name.toUpperCase(), 305, 246);
  if (has(g, 'sign')) { x.fillStyle = '#ffcc33'; x.fillRect(390, 150, 70, 50); x.fillStyle = '#1b1622'; x.font = '900 16px sans-serif'; x.fillText('W DRINK', 425, 180); }
  if (has(g, 'mascot')) { x.fillStyle = '#e0a043'; x.beginPath(); x.arc(400, 290, 22, 0, Math.PI * 2); x.fill(); x.fillStyle = '#1b1622'; x.beginPath(); x.arc(394, 284, 3, 0, Math.PI * 2); x.arc(406, 284, 3, 0, Math.PI * 2); x.fill(); }
  // customers
  const qPos = (i) => 200 - i * 38;
  const drawBlob = (c, cx) => {
    const cy = 290 + Math.sin(d.t * 10 + c.hue * 9) * (c.state === 'queue' ? 0 : 3);
    x.fillStyle = BLOB[Math.floor(c.hue * BLOB.length)];
    x.beginPath(); x.ellipse(cx, cy, 16, 20, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#1b1622'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx - 5, cy - 5, 4, 0, Math.PI * 2); x.arc(cx + 5, cy - 5, 4, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#1b1622'; x.beginPath(); x.arc(cx - 4, cy - 4, 2, 0, Math.PI * 2); x.arc(cx + 6, cy - 4, 2, 0, Math.PI * 2); x.fill();
    const bubble = c.state === 'happy' ? '😋' : c.state === 'pricey' ? '💸' : c.state === 'tired' ? '😤' : null;
    if (bubble) { x.font = '22px sans-serif'; x.fillText(bubble, cx, cy - 30); }
    if (c.state === 'queue') {
      const left = 1 - c.wait / 4.5;
      x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(cx - 16, cy - 34, 32, 5);
      x.fillStyle = left > 0.4 ? '#3cbf8a' : '#ff5c5c'; x.fillRect(cx - 16, cy - 34, 32 * Math.max(0, left), 5);
    }
  };
  d.queue.forEach((c, i) => drawBlob(c, qPos(i)));
  for (const c of d.walkers) if (c.state !== 'queue') drawBlob(c, c.x);
  // time bar
  x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(20, 16, W - 40, 12);
  x.fillStyle = '#ffcc33'; x.fillRect(20, 16, (W - 40) * Math.min(1, d.t / DAY_SECONDS), 12);
  x.fillStyle = '#1b1622'; x.font = '900 18px "Lilita One", sans-serif'; x.textAlign = 'left';
  x.fillText(`Sold ${d.sold}   +${money(d.earned)}`, 20, 56);
  x.textAlign = 'right';
  x.fillText(`🍋${g.stock.lemons} 🍬${g.stock.sugar} 🧊${g.stock.ice} 🥤${g.stock.cups}`, W - 20, 56);
  if (d.msgT > 0) { x.fillStyle = 'rgba(27,11,58,.85)'; x.fillRect(80, 90, W - 160, 44); x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(d.msg, W / 2, 120); }
}

function Day({ g, onDone }) {
  const canvas = useRef();
  const [, force] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    let raf;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const e of stepDay(g, dt)) { if (e === 'coin') sfx.point(); if (e === 'bonk') sfx.bonk(); }
      // day over: move on before drawing, so nothing can get stuck on the street
      if (g.phase !== 'day') { done.current(); return; }
      const c = canvas.current;
      if (c && g.day) drawDay(c.getContext('2d'), g);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [g]);
  const doServe = () => { const r = serve(g); if (r === 'coin') sfx.point(); else if (r === 'bonk') sfx.bonk(); force((n) => n + 1); };
  useEffect(() => {
    const k = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); doServe(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="lem-dayview">
      <canvas ref={canvas} width={W} height={H} style={{ width: '100%', borderRadius: 18 }} onPointerDown={doServe} aria-label="Lemonade stand street" />
      <button className="lem-serve" onPointerDown={(e) => { e.preventDefault(); doServe(); }}>SERVE 🥤</button>
      <p className="small muted" style={{ textAlign: 'center', margin: 0 }}>Tap SERVE when someone is in line, before their bar runs out!</p>
    </div>
  );
}

function Evening({ g, redraw, onNext }) {
  const h = g.history[g.history.length - 1];
  return (
    <div className="lem-cards">
      <div className="panel lem-card">
        <h3>Day {h.day} results {WEATHER[h.weather].emoji}</h3>
        <p style={{ margin: 0 }}>Sold <b>{h.sold}</b> cups for <b>{money(h.earned)}</b></p>
        <p className="small" style={{ margin: '6px 0 0' }}>💸 {h.pricey} said too pricey · 😤 {h.waited} got tired of waiting{h.melted ? ` · 🧊 ${h.melted} ice melted` : ''}</p>
      </div>
      <div className="panel lem-card">
        <h3>Upgrades</h3>
        {UPGRADES.map((u) => (
          <div key={u.id} className="row lem-supply">
            <span>{u.emoji} <b>{u.name}</b><br /><small className="muted">{u.about}</small></span>
            {has(g, u.id) ? <span className="pill">Owned</span>
              : <button className="small" disabled={g.money < u.cost} onClick={() => { buyUpgrade(g, u.id); sfx.win(); redraw(); }}>{money(u.cost)}</button>}
          </div>
        ))}
      </div>
      <button className="lem-go" onClick={onNext}>Next morning ☀️</button>
    </div>
  );
}

export default function RizzLemonade({ onEnd }) {
  const game = useRef(null);
  if (!game.current) game.current = newGame();
  const g = game.current;
  const [, setTick] = useState(0);
  const redraw = () => setTick((n) => n + 1);
  const ended = useRef(false);

  if (g.phase === 'done') {
    const best = g.history.reduce((a, b) => (!a || b.earned > a.earned ? b : a), null);
    return (
      <div className="screen top lem">
        <Header g={g} />
        <div className="lem-cards">
          <div className="panel lem-card" style={{ textAlign: 'center' }}>
            <h2>Week done! 🍋</h2>
            <p>You ended with <b>{money(g.money)}</b>. {best ? `Best day: Day ${best.day} (${money(best.earned)}).` : ''}</p>
            <button onClick={() => { if (!ended.current) { ended.current = true; onEnd(g.score); } }}>See your score</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="screen top lem">
      <Header g={g} />
      {g.phase === 'morning' && <Morning g={g} redraw={redraw} onStart={() => { startDay(g); sfx.win(); redraw(); }} />}
      {g.phase === 'day' && <Day g={g} onDone={redraw} />}
      {g.phase === 'evening' && <Evening g={g} redraw={redraw} onNext={() => { nextMorning(g); redraw(); }} />}
      {g.phase !== 'day' && (
        <button className="ghost small" style={{ alignSelf: 'center' }} onClick={() => { finish(g); g.phase = 'done'; redraw(); }}>End the week early</button>
      )}
    </div>
  );
}
