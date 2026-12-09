// Block Blitz (2023 block puzzle style): glossy jelly blocks, big combo
// callouts, a bit of screen shake when lines blast.
import { CanvasGame, drawStageBanner, text } from '../kit.jsx';
import { seeded } from '../duel/seed.js';
import {
  N, W, H, CELL, BX, BY, TRAY_Y, TRAY_CELL, STAGES, newGame, step, place, fits, dropCell, slotAt, slotCenter, pieceSize,
} from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
// The dragged piece floats above the finger so it isn't hidden.
const LIFT = 110;

function block(x, px, py, s, color, alpha = 1) {
  x.globalAlpha = alpha;
  const r = s * 0.18;
  x.fillStyle = color;
  x.beginPath(); x.roundRect(px + 1, py + 1, s - 2, s - 2, r); x.fill();
  x.fillStyle = 'rgba(255,255,255,.35)';
  x.beginPath(); x.roundRect(px + s * 0.12, py + s * 0.1, s * 0.76, s * 0.28, r * 0.7); x.fill();
  x.fillStyle = 'rgba(0,0,0,.18)';
  x.fillRect(px + s * 0.1, py + s * 0.82, s * 0.8, s * 0.08);
  x.globalAlpha = 1;
}

function dragTopLeft(d) {
  const sz = pieceSize(d.piece);
  return { x: d.x - (sz.w * CELL) / 2, y: d.y - LIFT - (sz.h * CELL) / 2 };
}

function draw(x, g) {
  const st = STAGES[g.stage];
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, st.bg[0]); bg.addColorStop(1, st.bg[1]);
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  // floating background sparkles
  x.fillStyle = 'rgba(255,255,255,.08)';
  for (let i = 0; i < 14; i++) { const sx = (i * 83) % W; const sy = ((i * 131) + g.t * 12 * (1 + (i % 3))) % H; x.beginPath(); x.arc(sx, H - sy, 6 + (i % 4) * 4, 0, 7); x.fill(); }
  x.save();
  if (g.shake > 0) x.translate((Math.random() - 0.5) * 10 * g.shake * 4, (Math.random() - 0.5) * 10 * g.shake * 4);
  text(x, String(g.score), W / 2, 90, { size: 54, font: FONT });
  text(x, g.combo > 1 ? `combo x${g.combo}` : `${g.lines} lines`, W / 2, 124, { size: 18, color: 'rgba(255,255,255,.7)', font: FONT });
  // board
  x.fillStyle = 'rgba(0,0,0,.35)';
  x.beginPath(); x.roundRect(BX - 8, BY - 8, CELL * N + 16, CELL * N + 16, 16); x.fill();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (g.board[r][c]) block(x, BX + c * CELL, BY + r * CELL, CELL, g.board[r][c]);
    else { x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.roundRect(BX + c * CELL + 2, BY + r * CELL + 2, CELL - 4, CELL - 4, 8); x.fill(); }
  }
  // ghost where the dragged piece would land, and the lines it would clear
  const d = g.drag;
  if (d) {
    const tl = dragTopLeft(d);
    const { col, row } = dropCell(tl.x, tl.y);
    if (fits(g, d.piece, col, row)) {
      for (const [cx, cy] of d.piece.cells) block(x, BX + (col + cx) * CELL, BY + (row + cy) * CELL, CELL, d.piece.color, 0.35);
      const cells = new Set(d.piece.cells.map(([cx, cy]) => `${row + cy},${col + cx}`));
      const filled = (r, c) => g.board[r][c] || cells.has(`${r},${c}`);
      x.fillStyle = 'rgba(255,255,255,.22)';
      for (let k = 0; k < N; k++) {
        if ([...Array(N).keys()].every((c) => filled(k, c))) x.fillRect(BX, BY + k * CELL, CELL * N, CELL);
        if ([...Array(N).keys()].every((r) => filled(r, k))) x.fillRect(BX + k * CELL, BY, CELL, CELL * N);
      }
    }
  }
  // blast pops
  for (const p of g.pops) {
    const k = p.t / 0.5;
    const s = CELL * (1 + k * 0.6);
    block(x, BX + p.c * CELL + CELL / 2 - s / 2, BY + p.r * CELL + CELL / 2 - s / 2, s, '#ffffff', 1 - k);
  }
  x.restore();
  // tray
  x.fillStyle = 'rgba(0,0,0,.2)';
  x.beginPath(); x.roundRect(12, TRAY_Y - 10, W - 24, 140, 20); x.fill();
  g.hand.forEach((p, i) => {
    if (!p || (d && d.i === i)) return;
    const sz = pieceSize(p);
    const c = slotCenter(i);
    const dead = !(() => { for (let r = 0; r < N; r++) for (let cc = 0; cc < N; cc++) if (fits(g, p, cc, r)) return true; return false; })();
    for (const [cx, cy] of p.cells) block(x, c.x - (sz.w * TRAY_CELL) / 2 + cx * TRAY_CELL, c.y - (sz.h * TRAY_CELL) / 2 + cy * TRAY_CELL, TRAY_CELL, dead ? '#777' : p.color, dead ? 0.6 : 1);
  });
  if (d) {
    const tl = dragTopLeft(d);
    for (const [cx, cy] of d.piece.cells) block(x, tl.x + cx * CELL, tl.y + cy * CELL, CELL, d.piece.color);
  }
  if (g.callout) {
    const a = Math.min(1, g.callout.t * 2);
    const s = 1 + (1.2 - g.callout.t) * 0.3;
    x.save(); x.globalAlpha = a; x.translate(W / 2, BY + CELL * 4); x.scale(s, s);
    text(x, g.callout.text, 0, 0, { size: 48, color: '#ffd23d', font: FONT });
    text(x, `+${g.callout.pts}`, 0, 40, { size: 28, font: FONT });
    x.restore();
  }
  drawStageBanner(x, g, STAGES, W, BY + 140);
  if (g.over) {
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, H / 2 - 70, W, 120);
    text(x, 'NO MORE MOVES', W / 2, H / 2, { size: 40, font: FONT });
  }
}

const input = {
  down(g, px, py) {
    if (g.over) return;
    const i = slotAt(px, py);
    if (i < 0 || !g.hand[i]) return;
    g.drag = { i, piece: g.hand[i], x: px, y: py };
  },
  move(g, px, py) { if (g.drag) { g.drag.x = px; g.drag.y = py; } },
  up(g) {
    const d = g.drag;
    g.drag = null;
    if (!d) return;
    const tl = dragTopLeft(d);
    const { col, row } = dropCell(tl.x, tl.y);
    g.pending = place(g, d.i, col, row);
  },
};

function stepWithEvents(g, dt) {
  const ev = g.pending || [];
  g.pending = null;
  return [...ev, ...step(g, dt)];
}

// seed + onProgress: race mode (both kids get the same pieces; the score is shared live)
export default function BlockBlitz({ onEnd, seed, onProgress }) {
  const step = (g, dt) => {
    const ev = stepWithEvents(g, dt);
    if (onProgress && g.score !== g.sent) { g.sent = g.score; onProgress(g.score); }
    return ev;
  };
  return <CanvasGame W={W} H={H} init={() => newGame(seed != null ? seeded(seed) : Math.random)} step={step} draw={draw} onEnd={onEnd} input={input} bg="#2a1a5e" label="Block Blitz board" endDelay={seed != null ? 300 : 1600} />;
}
