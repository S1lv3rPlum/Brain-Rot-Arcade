// I Spy Rot (2020s hidden-object app style): bright cluttered pictures,
// a tidy find list at the bottom, gentle sparkles and pops when you find one.
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sound.js';
import { LEVELS, PEEK_COST, SPARKLE_COST, newGame, tap, peek, sparkle, stop } from './engine.js';
import { seeded } from '../duel/seed.js';

const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

function say(text) {
  try { const u = new SpeechSynthesisUtterance(text); u.rate = 0.9; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch { /* no speech */ }
}

function paintBackground(x, W, H, theme, rnd) {
  const grad = (stops) => { const gr = x.createLinearGradient(0, 0, 0, H); stops.forEach(([p, c]) => gr.addColorStop(p, c)); return gr; };
  if (theme === 'pile') {
    x.fillStyle = grad([[0, '#ffe9c9'], [1, '#f2c38f']]); x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(160,100,40,.18)'; x.lineWidth = 3;
    for (let y = 0; y < H; y += 60) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  } else if (theme === 'beach') {
    x.fillStyle = '#9fe3ff'; x.fillRect(0, 0, W, H * 0.3);
    x.fillStyle = '#3cb4e8'; x.fillRect(0, H * 0.3, W, H * 0.25);
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 4;
    for (let y = H * 0.33; y < H * 0.55; y += 34) { x.beginPath(); for (let xx = 0; xx <= W; xx += 20) x.lineTo(xx, y + Math.sin(xx / 30) * 5); x.stroke(); }
    x.fillStyle = '#ffe3a0'; x.fillRect(0, H * 0.55, W, H * 0.45);
  } else if (theme === 'space') {
    x.fillStyle = grad([[0, '#0b0b2a'], [1, '#2a1a6e']]); x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff';
    for (let i = 0; i < (W * H) / 3000; i++) { x.globalAlpha = 0.3 + rnd() * 0.7; x.fillRect(rnd() * W, rnd() * H, 2, 2); }
    x.globalAlpha = 1;
  } else if (theme === 'kitchen') {
    x.fillStyle = '#e8f6ff'; x.fillRect(0, 0, W, H * 0.45);
    x.strokeStyle = '#c4e2f4'; x.lineWidth = 2;
    for (let i = 0; i < W; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H * 0.45); x.stroke(); }
    for (let j = 0; j < H * 0.45; j += 40) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
    x.fillStyle = '#b07a4a'; x.fillRect(0, H * 0.45, W, H * 0.08);
    for (let i = 0; i < W; i += 60) for (let j = H * 0.53; j < H; j += 60) { x.fillStyle = ((i + j) / 60) % 2 < 1 ? '#fff' : '#ffd0e0'; x.fillRect(i, j, 60, 60); }
  } else if (theme === 'park') {
    x.fillStyle = '#bfe9ff'; x.fillRect(0, 0, W, H * 0.2);
    x.fillStyle = '#7ccf4a'; x.fillRect(0, H * 0.2, W, H * 0.8);
    x.strokeStyle = '#e8d6a8'; x.lineWidth = 60; x.beginPath(); x.moveTo(-20, H * 0.9); x.bezierCurveTo(W * 0.3, H * 0.4, W * 0.7, H, W + 20, H * 0.3); x.stroke();
  } else {
    x.fillStyle = grad([[0, '#2a2470'], [0.3, '#3a3a8a'], [1, '#2e5a3a']]); x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,200,.15)'; x.beginPath(); x.arc(W * 0.8, H * 0.1, 120, 0, 7); x.fill();
  }
}

function renderScene(scene, level) {
  const { W, H } = scene;
  const q = Math.min(2, 4096 / Math.max(W, H));
  const c = document.createElement('canvas');
  c.width = Math.round(W * q); c.height = Math.round(H * q);
  const x = c.getContext('2d');
  x.scale(q, q);
  let s = level * 9973 + 1;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  paintBackground(x, W, H, scene.theme, rnd);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.globalAlpha = 1;
  x.fillStyle = '#000'; // emoji take the fill's see-through-ness, so make it solid
  for (const t of scene.things) {
    x.save(); x.translate(t.x, t.y); x.rotate(t.rot);
    x.font = `${Math.round(t.s)}px ${EMOJI_FONT}`;
    x.fillText(t.e, 0, t.s * 0.04);
    x.restore();
  }
  return c;
}

// seed + onProgress: race mode (the same picture for both kids; first to find everything)
export default function ISpy({ onEnd, level = 0, onBeat, seed, onProgress }) {
  const L = LEVELS[level];
  const race = seed != null;
  const game = useRef(null);
  if (!game.current) game.current = newGame(level, race ? seeded(seed) : Math.random);
  const g = game.current;
  const [, force] = useState(0);
  const redraw = () => force((n) => n + 1);
  const [sel, setSel] = useState(null);
  const [toast, setToast] = useState(null);
  const [touched, setTouched] = useState(false);
  const wrap = useRef();
  const canvas = useRef();
  const view = useRef(null);
  const fx = useRef([]);
  const ended = useRef(false);
  const toastT = useRef(null);
  useEffect(() => () => clearTimeout(toastT.current), []);
  const riddle = L.clue === 'riddle';

  useEffect(() => {
    const off = renderScene(g.scene, level);
    const { W, H } = g.scene;
    const c = canvas.current;
    const ctx = c.getContext('2d');
    let raf;
    const fit = () => {
      const r = wrap.current.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = r.width * dpr; c.height = r.height * dpr;
      c.style.width = `${r.width}px`; c.style.height = `${r.height}px`;
      const s0 = Math.min(r.width / W, r.height / H);
      const v = view.current;
      if (!v || v.cw !== r.width || v.ch !== r.height) {
        view.current = { s0, s: s0, ox: (r.width - W * s0) / 2, oy: (r.height - H * s0) / 2, cw: r.width, ch: r.height, dpr };
      }
    };
    fit();
    const loop = () => {
      const v = view.current;
      ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
      ctx.fillStyle = '#1b1622'; ctx.fillRect(0, 0, v.cw, v.ch);
      ctx.drawImage(off, v.ox, v.oy, W * v.s, H * v.s);
      ctx.save(); ctx.translate(v.ox, v.oy); ctx.scale(v.s, v.s);
      const now = performance.now() / 1000;
      // found ones get a green ring
      for (const t of g.scene.things) {
        if (!t.target || !g.scene.targets.find((q) => q.e === t.e).found) continue;
        ctx.strokeStyle = '#3cbf6a'; ctx.lineWidth = 6 / Math.sqrt(v.s); ctx.beginPath(); ctx.arc(t.x, t.y, t.s * 0.58, 0, 7); ctx.stroke();
      }
      if (g.sparkle) {
        const t = g.scene.things.find((q) => q.target && q.e === g.sparkle);
        if (t) {
          const r = t.s * (0.75 + 0.2 * Math.sin(now * 6));
          const lw = 7 / v.s;
          ctx.fillStyle = 'rgba(255,210,61,.25)'; ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, 7); ctx.fill();
          ctx.lineWidth = lw * 1.8; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, 7); ctx.stroke();
          ctx.lineWidth = lw; ctx.strokeStyle = '#ff3ea5'; ctx.setLineDash([lw * 3, lw * 2]);
          ctx.beginPath(); ctx.arc(t.x, t.y, r, now, now + 7); ctx.stroke(); ctx.setLineDash([]);
          // sparkles around it
          ctx.fillStyle = '#ffd23d';
          for (let i = 0; i < 6; i++) { const a = now * 2 + i; ctx.beginPath(); ctx.arc(t.x + Math.cos(a) * r * 1.25, t.y + Math.sin(a) * r * 1.25, lw * 1.1, 0, 7); ctx.fill(); }
        }
      }
      fx.current = fx.current.filter((f) => now - f.t0 < f.life);
      for (const f of fx.current) {
        const k = (now - f.t0) / f.life;
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = f.good ? '#ffd23d' : '#ffffff'; ctx.lineWidth = (f.good ? 10 : 4) / Math.sqrt(v.s);
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.6 + k * (f.good ? 1.4 : 0.6)), 0, 7); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const ro = new ResizeObserver(() => { view.current = null; fit(); });
    ro.observe(wrap.current);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [g, level]);

  // ---- zoom and pan ----
  const clamp = (v) => {
    const { W, H } = g.scene;
    v.s = Math.max(v.s0, Math.min(v.s0 * Math.max(2.5, L.zoom * 1.8), v.s));
    v.ox = W * v.s <= v.cw ? (v.cw - W * v.s) / 2 : Math.min(0, Math.max(v.cw - W * v.s, v.ox));
    v.oy = H * v.s <= v.ch ? (v.ch - H * v.s) / 2 : Math.min(0, Math.max(v.ch - H * v.s, v.oy));
  };
  const zoomAt = (k, mx, my) => {
    const v = view.current;
    const wx = (mx - v.ox) / v.s; const wy = (my - v.oy) / v.s;
    v.s *= k;
    clamp(v);
    v.ox = mx - wx * v.s; v.oy = my - wy * v.s;
    clamp(v);
  };
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const local = (e) => { const r = wrap.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const onDown = (e) => {
    if (!touched) setTouched(true);
    wrap.current.setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    const pts = [...pointers.current.values()];
    const v = view.current;
    if (pts.length === 2) {
      gesture.current = { pinch: true, d0: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), s0: v.s, mid: { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 }, ox: v.ox, oy: v.oy };
    } else if (pts.length === 1) gesture.current = { start: pts[0], ox: v.ox, oy: v.oy, moved: false };
  };
  const onMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, local(e));
    const gs = gesture.current; const v = view.current;
    if (!gs) return;
    const pts = [...pointers.current.values()];
    if (gs.pinch && pts.length >= 2) {
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const wx = (gs.mid.x - gs.ox) / gs.s0; const wy = (gs.mid.y - gs.oy) / gs.s0;
      v.s = gs.s0 * (d / gs.d0); clamp(v);
      v.ox = gs.mid.x - wx * v.s; v.oy = gs.mid.y - wy * v.s; clamp(v);
    } else if (!gs.pinch) {
      const p = pts[0];
      if (Math.hypot(p.x - gs.start.x, p.y - gs.start.y) > 10) gs.moved = true;
      if (gs.moved) { v.ox = gs.ox + p.x - gs.start.x; v.oy = gs.oy + p.y - gs.start.y; clamp(v); }
    }
  };
  const onUp = (e) => {
    const gs = gesture.current;
    const p = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) { if (gs?.pinch) gesture.current = { pinchDone: true }; return; }
    gesture.current = null;
    if (!gs || gs.pinch || gs.pinchDone || gs.moved || !p) return;
    const v = view.current;
    doTap((p.x - v.ox) / v.s, (p.y - v.oy) / v.s);
  };
  const onWheel = (e) => { setTouched(true); const p = local(e); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); };

  const show = (msg, good) => { setToast({ msg, good }); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(null), 1800); };
  const doTap = (wx, wy) => {
    const r = tap(g, wx, wy);
    if (!r) return;
    const now = performance.now() / 1000;
    if (r.found) {
      onProgress?.(g.score, { done: g.found, of: g.scene.targets.length });
      if (race && g.over) setTimeout(() => finishUp(), 900);
      fx.current.push({ x: r.thing.x, y: r.thing.y, r: r.thing.s, t0: now, life: 0.8, good: true });
      sfx.win();
      show(`You found the ${r.found.e} ${r.found.name}!`, true);
      say(`You found the ${r.found.name}!`);
      if (sel === r.found.e) setSel(null);
    } else {
      fx.current.push({ x: wx, y: wy, r: 30, t0: now, life: 0.4 });
      if (r.miss && !g.scene.targets.some((q) => q.e === r.miss.e)) show(`That's a ${r.miss.e} ${r.miss.name}. Keep looking!`);
    }
    redraw();
  };
  const finishUp = () => {
    if (ended.current) return;
    ended.current = true;
    if (g.won) onBeat?.(level);
    onEnd(g.score);
  };
  const clueText = (t) => (riddle ? `I spy something ${t.riddle}.` : `Find the ${t.name}!`);

  const selected = g.scene.targets.find((t) => t.e === sel && !t.found);
  return (
    <div className="ispy">
      <div className="ispy-top">
        <span className="pill">{L.name}</span>
        <span className="pill">👀 {g.found}/{g.scene.targets.length}</span>
        <span className="pill">⭐ {g.score}</span>
      </div>
      <div className="ispy-pic" ref={wrap} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel}>
        <canvas ref={canvas} aria-label={`${L.name} picture`} />
        <div className="ispy-zoom">
          <button aria-label="Zoom in" onClick={(e) => { e.stopPropagation(); setTouched(true); const v = view.current; zoomAt(1.4, v.cw / 2, v.ch / 2); }} onPointerDown={(e) => e.stopPropagation()}>＋</button>
          <button aria-label="Zoom out" onClick={(e) => { e.stopPropagation(); const v = view.current; zoomAt(1 / 1.4, v.cw / 2, v.ch / 2); }} onPointerDown={(e) => e.stopPropagation()}>－</button>
        </div>
        {L.zoom > 1 && !touched && !toast && <div className="ispy-tip">Pinch or tap ＋ to zoom, drag to look around</div>}
        {toast && <div className={`ispy-toast ${toast.good ? 'good' : ''}`}>{toast.msg}</div>}
        {g.over && (
          <div className="ispy-done">
            <h2 style={{ margin: 0 }}>{g.won ? 'You found everything! 🎉' : 'Nice spying!'}</h2>
            <p style={{ margin: 0 }}>{g.won ? (level + 1 < LEVELS.length ? `Next up: ${LEVELS[level + 1].name}` : 'You beat every picture! 🏆') : `You found ${g.found} of ${g.scene.targets.length}.`}</p>
            <button onClick={finishUp}>See your score</button>
          </div>
        )}
      </div>
      {selected && (
        <div className="ispy-clue">
          <span className="ispy-cluetext">{selected.peeked || !riddle ? <><b className="ispy-big">{selected.e}</b> </> : null}{clueText(selected)}</span>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="small secondary" onClick={() => say(clueText(selected))}>🔊 Read it</button>
            {riddle && !selected.peeked && <button className="small secondary" onClick={() => { peek(g, selected.e); sfx.tap(); redraw(); }}>👀 Show picture (-{PEEK_COST})</button>}
            <button className="small secondary" onClick={() => {
              const t = sparkle(g, selected.e);
              if (t) {
                const v = view.current;
                v.ox = v.cw / 2 - t.x * v.s; v.oy = v.ch / 2 - t.y * v.s; clamp(v);
                sfx.point();
              }
              redraw();
            }}>✨ Help me (-{SPARKLE_COST})</button>
          </div>
        </div>
      )}
      <div className="ispy-list">
        {g.scene.targets.map((t, i) => (
          <button key={t.e} className={`ispy-find ${t.found ? 'found' : ''} ${sel === t.e ? 'on' : ''}`}
            onClick={() => { if (t.found) return; setSel(t.e); say(clueText(t)); }}>
            {t.found || !riddle || t.peeked ? <span className="ispy-emoji">{t.e}</span> : <span className="ispy-q">❓</span>}
            <span className="ispy-word">{t.found || !riddle ? t.name : `Riddle ${i + 1}`}</span>
            {t.found && <span className="ispy-check">✓</span>}
          </button>
        ))}
        {!g.over && <button className="ispy-find stop" onClick={() => { stop(g); redraw(); }}>Done for now</button>}
      </div>
    </div>
  );
}
