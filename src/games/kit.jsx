// Shared bits for the canvas games: the game loop, mapping taps and swipes
// into game coordinates, keyboard keys, and big on-screen buttons.
import { useEffect, useRef } from 'react';
import { sfx, beep } from '../lib/sound.js';

// Default sounds for common events a game's step() can return.
export const SOUNDS = {
  point: () => sfx.point(),
  bonk: () => sfx.bonk(),
  win: () => sfx.win(),
  tap: () => sfx.tap(),
  pop: () => beep({ freq: 900, to: 300, dur: 0.08, type: 'square', vol: 0.12 }),
  shoot: () => beep({ freq: 1200, to: 400, dur: 0.07, type: 'square', vol: 0.08 }),
  boom: () => beep({ freq: 160, to: 40, dur: 0.3, type: 'sawtooth', vol: 0.15 }),
  line: () => { beep({ freq: 520, dur: 0.08 }); setTimeout(() => beep({ freq: 780, dur: 0.08 }), 80); setTimeout(() => beep({ freq: 1040, dur: 0.12 }), 160); },
  coin: () => beep({ freq: 1320, to: 1760, dur: 0.08, type: 'triangle', vol: 0.1 }),
  hop: () => beep({ freq: 440, to: 660, dur: 0.06, type: 'square', vol: 0.08 }),
};

// Turn a pointer event into game coordinates (the canvas keeps its shape).
function toGame(canvas, W, H, e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = r.left + (r.width - W * scale) / 2;
  const oy = r.top + (r.height - H * scale) / 2;
  return { x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale };
}

const SWIPE = 24; // screen pixels before a drag counts as a swipe

/**
 * props:
 *  W, H        canvas size in game units
 *  init()      makes a new game state
 *  step(g, dt) advances the game; returns a list of event names (sounds)
 *  draw(ctx, g)
 *  onEnd(score); the game is over when g.over is true (score from g.score)
 *  input: { tap(g,x,y), down(g,x,y), move(g,x,y), up(g,x,y), swipe(g,dir), key(g,code), keyUp(g,code) }
 *  buttons: [{ label, at: 'left'|'right'|'center'|..., down(g), up(g) }]
 */
export function CanvasGame({ W, H, init, step, draw, onEnd, input = {}, buttons = [], bg = '#000', label, pixel = false, endDelay = 1000, sounds = SOUNDS }) {
  const canvas = useRef();
  const game = useRef(null);
  if (!game.current) game.current = init();
  const drag = useRef(null);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c.getContext('2d');
    let raf;
    let last = performance.now();
    let ended = false;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = game.current;
      // one bad frame shouldn't freeze the whole game
      try {
        for (const e of step(g, dt) || []) sounds[e]?.();
        ctx.imageSmoothingEnabled = !pixel;
        draw(ctx, g);
      } catch (err) {
        if (!loop.warned) { loop.warned = true; console.error(err); }
      }
      if (g.over && !ended) { ended = true; setTimeout(() => onEnd(Math.max(0, Math.round(g.score))), endDelay); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const down = (e) => {
      if (e.repeat) return;
      const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
      if (keys.includes(e.code)) e.preventDefault();
      input.key?.(game.current, e.code);
    };
    const up = (e) => input.keyUp?.(game.current, e.code);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
    // The game's functions are module-level and never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onEnd]);

  const onDown = (e) => {
    const p = toGame(canvas.current, W, H, e);
    drag.current = { sx: e.clientX, sy: e.clientY, swiped: false };
    input.down?.(game.current, p.x, p.y);
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const p = toGame(canvas.current, W, H, e);
    input.move?.(game.current, p.x, p.y);
    const d = drag.current;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    // Swipes fire as soon as the finger has moved far enough, and can chain.
    if (input.swipe && Math.hypot(dx, dy) > SWIPE) {
      input.swipe(game.current, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      d.sx = e.clientX;
      d.sy = e.clientY;
      d.swiped = true;
    }
  };
  const onUp = (e) => {
    if (!drag.current) return;
    const p = toGame(canvas.current, W, H, e);
    if (!drag.current.swiped) input.tap?.(game.current, p.x, p.y);
    input.up?.(game.current, p.x, p.y);
    drag.current = null;
  };

  return (
    <div className="screen" style={{ padding: 0, background: bg, position: 'relative' }}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <canvas ref={canvas} width={W} height={H} aria-label={label}
        style={{ height: '100%', maxWidth: '100%', objectFit: 'contain', touchAction: 'none', imageRendering: pixel ? 'pixelated' : 'auto' }} />
      {buttons.length > 0 && (
        <div className="game-buttons">
          {buttons.map((b) => (
            <button key={b.label} className={`game-btn ${b.at || ''}${b.label.length > 2 ? ' word' : ''}`} aria-label={b.aria || b.label}
              onPointerDown={(e) => { e.stopPropagation(); b.down?.(game.current); }}
              onPointerUp={(e) => { e.stopPropagation(); b.up?.(game.current); }}
              onPointerLeave={() => b.up?.(game.current)}
              onPointerCancel={() => b.up?.(game.current)}>
              {b.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Small drawing helpers.
export function text(ctx, str, x, y, { size = 16, color = '#fff', align = 'center', font = '"Press Start 2P", monospace', weight = '' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

// Draw a little pixel sprite from strings ('.' = clear).
export function sprite(ctx, rows, x, y, palette, p = 4) {
  rows.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      const ch = row[rx];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(Math.round(x + rx * p), Math.round(y + ry * p), p, p);
    }
  });
}

export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Level games: tell the level picker when this level was beaten (g.won).
export const withBeat = (step, level, onBeat) => (g, dt) => {
  const ev = step(g, dt);
  if (g.over && g.won && !g.beatSent) { g.beatSent = true; onBeat?.(level); }
  return ev;
};

// Endless games: stages that change the scenery and add something new as the
// score climbs. stages = [{ at, name, note }...]. Call updateStage every step.
export function stageOf(stages, score) {
  let i = 0;
  for (let k = 0; k < stages.length; k++) if (score >= stages[k].at) i = k;
  return i;
}
export function updateStage(g, stages, score, dt) {
  g.stageT = Math.max(0, (g.stageT || 0) - dt);
  const i = stageOf(stages, score);
  if (i > (g.stage || 0)) { g.stage = i; g.stageT = 2.6; return true; }
  if (g.stage == null) g.stage = i;
  return false;
}
// The "STAGE 2: SUNSET FRY TOWN" banner.
export function drawStageBanner(x, g, stages, W, y, font = '"Lilita One", "Arial Black", sans-serif', pixel = false) {
  if (!(g.stageT > 0) || !g.stage) return;
  const s = stages[g.stage];
  const a = Math.min(1, g.stageT * 2);
  x.save();
  x.globalAlpha = a;
  x.fillStyle = 'rgba(27,11,58,.88)';
  x.fillRect(0, y - 44, W, s.note ? 92 : 64);
  // pixel fonts are about twice as wide per letter
  const k = pixel ? 0.9 : 1.6;
  text(x, `STAGE ${g.stage + 1}: ${s.name.toUpperCase()}`, W / 2, y, { size: Math.min(pixel ? 16 : 30, (W * k) / (s.name.length + 9)), color: '#ffd23d', font });
  if (s.note) text(x, s.note, W / 2, y + 32, { size: pixel ? Math.min(11, (W * 0.9) / s.note.length) : 18, color: '#fff', font });
  x.restore();
}

// One way out of every game: the Exit button in the corner. A game hands it
// leave(goBack): save, then show the tickets screen with onEnd(points) if
// anything was earned, or call goBack() to go straight back to the world.
export function useExitButton(exitRef, leave) {
  const latest = useRef(leave);
  latest.current = leave;
  useEffect(() => {
    if (!exitRef) return undefined;
    exitRef.current = (goBack) => latest.current(goBack);
    return () => { exitRef.current = null; };
  }, [exitRef]);
}
