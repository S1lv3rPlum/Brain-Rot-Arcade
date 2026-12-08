// Atari 2600 style: wide chunky blocks, bold flat colors, horizontal bands.
import { CanvasGame, text, SOUNDS, drawStageBanner } from '../kit.jsx';
import { W, H, HUD, CELL, ROWS, STAGES, newGame, step, hop, sunk } from './engine.js';

const F = '"Press Start 2P", monospace';
const BUS = ['#ffcc00', '#ff8c1a', '#e8402f', '#3d6bff', '#ffcc00'];

function draw(x, g) {
  x.fillStyle = '#000';
  x.fillRect(0, 0, W, H);
  text(x, `SCORE ${g.score}`, 96, 44, { size: 14, color: '#ffcc00', align: 'left', font: F });
  text(x, `LV ${g.level}`, W - 12, 44, { size: 14, color: '#ffcc00', align: 'right', font: F });
  for (let r = 0; r < ROWS; r++) {
    const y = HUD + r * CELL;
    const st = STAGES[g.stage || 0];
    let c = st.road;
    if (r === 0) c = st.grass;
    else if (r <= 5) c = st.river;
    else if (r === 6 || r === ROWS - 1) c = '#8a5ad0';
    x.fillStyle = c;
    x.fillRect(0, y, W, CELL);
    if (r >= 7 && r <= 11) { x.fillStyle = '#ffffff'; for (let i = 0; i < W; i += 40) x.fillRect(i, y + CELL - 3, 20, 3); }
    if (r >= 1 && r <= 5) { x.fillStyle = st.wave; for (let i = (g.t * 30 + r * 17) % 60; i < W; i += 60) x.fillRect(i, y + 20, 18, 4); }
  }
  text(x, 'OHIO', W / 2, HUD + 36, { size: 18, color: '#ffff66', font: F });
  for (const l of g.lanes) {
    const y = HUD + l.row * CELL;
    for (const t of l.things) {
      const px = t.x * CELL;
      const w = t.len * CELL;
      if (l.kind === 'river') {
        const raft = STAGES[g.stage || 0].raft;
        if (sunk(g, t)) { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(px + 6, y + 18, w - 12, 6); continue; }
        if (raft !== 'pizza') {
          // ice floes or lava rocks
          x.fillStyle = raft === 'ice' ? '#e8f6ff' : '#4a3a3a';
          x.fillRect(px + 2, y + 8, w - 4, CELL - 16);
          x.fillStyle = raft === 'ice' ? '#bfe6ff' : '#6a5a5a';
          x.fillRect(px + 8, y + 12, w - 16, 6);
          if (t.sink != null && Math.sin(g.t * 1.2 + t.sink) > 0.45) { x.fillStyle = 'rgba(255,0,0,.35)'; x.fillRect(px + 2, y + 8, w - 4, CELL - 16); }
          continue;
        }
        // floating pizza
        x.fillStyle = '#c8893c';
        x.fillRect(px + 2, y + 8, w - 4, CELL - 16);
        x.fillStyle = '#ffcf4a';
        x.fillRect(px + 6, y + 14, w - 12, CELL - 28);
        x.fillStyle = '#d7261e';
        for (let i = 0; i < t.len; i++) x.fillRect(px + i * CELL + 16, y + 20, 10, 10);
      } else {
        // flying school bus
        const c = BUS[l.row % BUS.length];
        x.fillStyle = c;
        x.fillRect(px + 2, y + 8, w - 4, CELL - 18);
        x.fillStyle = '#000';
        for (let i = 8; i < w - 12; i += 16) x.fillRect(px + i, y + 13, 10, 10);
        x.fillStyle = '#ffffff';
        x.fillRect(l.speed > 0 ? px + w - 8 : px + 2, y + 26, 6, 6);
        // little wings: it's flying
        x.fillStyle = '#ffffff';
        x.fillRect(px + w / 2 - 12, y + 2, 24, 6);
      }
    }
  }
  // you: a chunky nugget
  if (!(g.dead > 0 && Math.floor(g.t * 10) % 2)) {
    const px = g.px * CELL;
    const py = HUD + g.py * CELL - (g.hop > 0 ? 8 : 0);
    x.fillStyle = g.dead > 0 ? '#ff4040' : '#e0a043';
    x.fillRect(px + 12, py + 10, CELL - 24, CELL - 18);
    x.fillRect(px + 8, py + 16, CELL - 16, CELL - 30);
    x.fillStyle = '#000';
    x.fillRect(px + 18, py + 18, 6, 6);
    x.fillRect(px + 28, py + 18, 6, 6);
  }
  for (let i = 0; i < g.lives; i++) { x.fillStyle = '#e0a043'; x.fillRect(W - 30 - i * 28, HUD + ROWS * CELL + 8, 18, 14); }
  // Night Drive: dark except around you
  if (STAGES[g.stage || 0].night) {
    const cx = g.px * CELL + CELL / 2; const cy = HUD + g.py * CELL + CELL / 2;
    const dark = x.createRadialGradient(cx, cy, CELL * 1.5, cx, cy, CELL * 4.5);
    dark.addColorStop(0, 'rgba(0,0,10,0)'); dark.addColorStop(1, 'rgba(0,0,10,.75)');
    x.fillStyle = dark; x.fillRect(0, HUD, W, ROWS * CELL);
  }
  if (g.t < 2.5) text(x, 'SWIPE OR TAP ARROWS', W / 2, HUD + 6.6 * CELL, { size: 11, color: '#fff', font: F });
  drawStageBanner(x, g, STAGES, W, HUD + 6.4 * CELL, F, true);
  if (g.over) {
    x.fillStyle = '#000';
    x.fillRect(0, HUD + 5.6 * CELL, W, CELL * 1.6);
    text(x, 'GAME OVER', W / 2, HUD + 6.6 * CELL, { size: 22, color: '#ffcc00', font: F });
  }
}

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
const go = (g, dir) => { const s = hop(g, dir); if (s) SOUNDS[s]?.(); };

export default function OhioCrossing({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg="#000" pixel label="Ohio Crossing"
      input={{ swipe: go, tap: (g) => go(g, 'up'), key: (g, code) => KEYS[code] && go(g, KEYS[code]) }}
      buttons={[
        { label: '◀', aria: 'Left', down: (g) => go(g, 'left') },
        { label: '▼', aria: 'Back', down: (g) => go(g, 'down') },
        { label: '▲', aria: 'Hop', down: (g) => go(g, 'up') },
        { label: '▶', aria: 'Right', down: (g) => go(g, 'right') },
      ]} />
  );
}

