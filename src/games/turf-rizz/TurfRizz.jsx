// 2010s .io game style: bright flat colors, chunky outlines, big readable text.
import { CanvasGame, text } from '../kit.jsx';
import { N, ROUND, SPEED, COLORS, ME, newGame, step, turn, me, percent } from './engine.js';

const W = 480;
const H = 800;
const CELL = 22;
const FONT = '"Lilita One", "Arial Black", sans-serif';

const light = (hex) => `${hex}88`;

export function drawTurf(x, g, meId = ME, hud = true) {
  const p = me(g, meId) || g.ents[0];
  const f = Math.min(1, g.tick * SPEED);
  const lerp = (e) => [(e.px + (e.x - e.px) * f) * CELL, (e.py + (e.y - e.py) * f) * CELL];
  const [cx, cy] = lerp(p);
  const ox = Math.round(W / 2 - cx - CELL / 2);
  const oy = Math.round(H / 2 - cy - CELL / 2);
  x.fillStyle = '#2a2140';
  x.fillRect(0, 0, W, H);
  // board
  x.fillStyle = '#f4f1ea';
  x.fillRect(ox, oy, N * CELL, N * CELL);
  x.fillStyle = '#e6e1d6';
  for (let j = 0; j < N; j++) for (let i = (j % 2); i < N; i += 2) x.fillRect(ox + i * CELL, oy + j * CELL, CELL, CELL);
  for (let k = 0; k < N * N; k++) {
    const o = g.owner[k];
    const t = g.trail[k];
    if (!o && !t) continue;
    const i = k % N;
    const j = (k - i) / N;
    const sx = ox + i * CELL;
    const sy = oy + j * CELL;
    if (sx < -CELL || sy < -CELL || sx > W || sy > H) continue;
    if (o) { x.fillStyle = COLORS[o]; x.fillRect(sx, sy, CELL, CELL); }
    if (t) { x.fillStyle = light(COLORS[t]); x.fillRect(sx + 3, sy + 3, CELL - 6, CELL - 6); }
  }
  // players
  for (const e of g.ents) {
    if (!e.alive) continue;
    const [ex, ey] = lerp(e);
    const sx = ox + ex;
    const sy = oy + ey;
    x.fillStyle = '#1b1622';
    x.fillRect(sx - 3, sy - 3, CELL + 6, CELL + 6);
    x.fillStyle = e.id === meId ? '#e0a043' : COLORS[e.id];
    x.fillRect(sx, sy, CELL, CELL);
    x.fillStyle = '#1b1622';
    x.fillRect(sx + 5, sy + 6, 4, 4);
    x.fillRect(sx + 13, sy + 6, 4, 4);
  }
  for (const pop of g.pops) text(x, pop.text, ox + pop.x * CELL, oy + pop.y * CELL - (g.t - pop.t) * 40, { size: 20, color: '#fff', font: FONT });
  if (!hud) return;
  // HUD
  x.fillStyle = 'rgba(27,22,34,.75)';
  x.fillRect(0, 0, W, 60);
  text(x, `${percent(g, ME).toFixed(1)}%`, 16, 42, { size: 28, color: COLORS[ME], align: 'left', font: FONT });
  const left = Math.max(0, Math.ceil((g.round || ROUND) - g.t));
  text(x, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, W - 16, 42, { size: 28, color: '#fff', align: 'right', font: FONT });
  // minimap
  const m = 3;
  const mx = W - N * m - 12;
  const my = 70;
  x.fillStyle = 'rgba(244,241,234,.85)';
  x.fillRect(mx, my, N * m, N * m);
  for (let k = 0; k < N * N; k++) if (g.owner[k]) { x.fillStyle = COLORS[g.owner[k]]; x.fillRect(mx + (k % N) * m, my + Math.floor(k / N) * m, m, m); }
  x.fillStyle = '#1b1622';
  x.fillRect(mx + p.x * m - 1, my + p.y * m - 1, m + 2, m + 2);
  if (g.t < 3) {
    text(x, 'SWIPE TO STEER', W / 2, H - 140, { size: 26, color: '#1b1622', font: FONT });
    text(x, 'Leave your land, loop back to claim it!', W / 2, H - 106, { size: 18, color: '#1b1622', font: FONT });
  }
  if (g.over) {
    x.fillStyle = 'rgba(27,22,34,.85)';
    x.fillRect(0, H / 2 - 60, W, 120);
    text(x, me(g).alive ? 'TIME!' : 'TRAIL CUT!', W / 2, H / 2 - 6, { size: 36, color: '#ffd23d', font: FONT });
    text(x, `Best: ${g.score}% of the map`, W / 2, H / 2 + 32, { size: 20, color: '#fff', font: FONT });
  }
}

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };

export default function TurfRizz({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={drawTurf} onEnd={onEnd} bg="#2a2140" label="Turf Rizz" endDelay={1600}
      input={{ swipe: turn, key: (g, code) => KEYS[code] && turn(g, KEYS[code]) }} />
  );
}
