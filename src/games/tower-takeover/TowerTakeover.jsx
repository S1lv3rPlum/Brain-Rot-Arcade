// 2010s mobile strategy style: soft gradients, round shapes, bold numbers.
import { CanvasGame, text, SOUNDS, withBeat } from '../kit.jsx';
import { W, H, LEVELS, ME, newGame, step, tap, toggleLine, towerAt, neighbors } from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
export const COLORS = { 0: '#a7a1ab', 1: '#3d9bff', 2: '#ff5c5c', 3: '#ffb020' };

export function drawTower(x, g, meId = ME) {
  const ME_ = meId;
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#bfe9ff');
  bg.addColorStop(1, '#9ee27a');
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  // dotted roads: the only ways to walk
  x.strokeStyle = 'rgba(255,255,255,.7)';
  x.setLineDash([4, 10]);
  x.lineWidth = 4;
  for (const [i, j] of g.roads) { const p = g.towers[i]; const q = g.towers[j]; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); }
  x.setLineDash([]);
  // lines: solid team color with little arrows marching toward the target
  for (const l of g.lines) {
    const p = g.towers[l.from]; const q = g.towers[l.to];
    const side = l.from < l.to ? 1 : -1;
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    const nx = (-(q.y - p.y) / len) * 6 * side; const ny = ((q.x - p.x) / len) * 6 * side;
    x.strokeStyle = COLORS[l.owner];
    x.globalAlpha = 0.55;
    x.lineWidth = 7;
    x.lineCap = 'round';
    x.beginPath(); x.moveTo(p.x + nx, p.y + ny); x.lineTo(q.x + nx, q.y + ny); x.stroke();
    x.globalAlpha = 1;
    const ang = Math.atan2(q.y - p.y, q.x - p.x);
    x.fillStyle = '#fff';
    for (let d = ((g.t * 40) % 36) + 34; d < len - 34; d += 36) {
      const ax = p.x + nx + Math.cos(ang) * d; const ay = p.y + ny + Math.sin(ang) * d;
      x.beginPath(); x.moveTo(ax + Math.cos(ang) * 5, ay + Math.sin(ang) * 5);
      x.lineTo(ax + Math.cos(ang + 2.4) * 5, ay + Math.sin(ang + 2.4) * 5);
      x.lineTo(ax + Math.cos(ang - 2.4) * 5, ay + Math.sin(ang - 2.4) * 5); x.fill();
    }
  }
  // the tower you picked, and where it can draw a line
  const sel = g.selected != null ? g.towers[g.selected] : null;
  if (sel) {
    x.strokeStyle = '#ffd23d'; x.lineWidth = 5;
    x.beginPath(); x.arc(sel.x, sel.y, 46, 0, Math.PI * 2); x.stroke();
    x.setLineDash([6, 6]); x.lineWidth = 3;
    for (const n of neighbors(g, sel)) { x.beginPath(); x.arc(n.x, n.y, 44 + Math.sin(g.t * 6) * 3, 0, Math.PI * 2); x.stroke(); }
    x.setLineDash([]);
  }
  // drag line
  if (g.drag && g.drag.moved) {
    x.strokeStyle = COLORS[ME_];
    x.lineWidth = 6;
    x.lineCap = 'round';
    x.beginPath(); x.moveTo(g.drag.from.x, g.drag.from.y); x.lineTo(g.drag.x, g.drag.y); x.stroke();
  }
  // units
  for (const u of g.units) {
    if (u.delay > 0) continue;
    x.fillStyle = COLORS[u.owner];
    x.beginPath(); x.arc(u.x, u.y, 5, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1.5; x.stroke();
  }
  // towers
  for (const t of g.towers) {
    const c = COLORS[t.owner];
    x.fillStyle = 'rgba(0,0,0,.15)';
    x.beginPath(); x.ellipse(t.x, t.y + 30, 34, 10, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = c;
    x.beginPath(); x.roundRect ? x.roundRect(t.x - 26, t.y - 30, 52, 60, 10) : x.rect(t.x - 26, t.y - 30, 52, 60); x.fill();
    // battlements
    for (let i = 0; i < 3; i++) x.fillRect(t.x - 26 + i * 20, t.y - 40, 12, 12);
    // flag
    x.fillStyle = '#5a3a1a';
    x.fillRect(t.x + 18, t.y - 66, 3, 28);
    x.fillStyle = c;
    x.beginPath(); x.moveTo(t.x + 21, t.y - 66); x.lineTo(t.x + 40, t.y - 59); x.lineTo(t.x + 21, t.y - 52); x.fill();
    text(x, String(t.units), t.x, t.y + 12, { size: 24, color: '#fff', font: FONT });
    if (t.owner === ME_) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.roundRect ? x.roundRect(t.x - 26, t.y - 30, 52, 60, 10) : x.rect(t.x - 26, t.y - 30, 52, 60); x.stroke(); }
  }
  if (g.duel) return;
  // HUD
  text(x, `LEVEL ${g.level + 1}/${LEVELS.length}`, 96, 40, { size: 22, color: '#1b1622', align: 'left', font: FONT });
  text(x, `SCORE ${g.score}`, W - 16, 40, { size: 22, color: '#1b1622', align: 'right', font: FONT });
  const mine = g.towers.filter((t) => t.owner === ME_).length;
  text(x, `Your towers: ${mine}/${g.towers.length}`, W / 2, H - 24, { size: 18, color: '#1b1622', font: FONT });
  const hint = g.msgT > 0 ? g.msg : sel ? 'Now tap a glowing tower to draw a line' : g.lines.some((l) => l.owner === ME_) ? 'Tap a line to cut it' : 'Tap a BLUE tower to start';
  text(x, hint, W / 2, 74, { size: 17, color: '#1b1622', font: FONT });
  if (g.banner > 0) {
    x.fillStyle = 'rgba(27,22,34,.75)';
    x.fillRect(0, H / 2 - 70, W, 130);
    text(x, `LEVEL ${g.level + 1}: ${LEVELS[g.level].name.toUpperCase()}`, W / 2, H / 2 - 16, { size: 30, color: '#fff', font: FONT });
    text(x, 'Tap your tower, then a tower next to it.', W / 2, H / 2 + 22, { size: 18, color: '#bfe9ff', font: FONT });
    text(x, 'Guys march along the dotted road!', W / 2, H / 2 + 46, { size: 18, color: '#bfe9ff', font: FONT });
  }
  if (g.result) {
    x.fillStyle = 'rgba(27,22,34,.8)';
    x.fillRect(0, H / 2 - 60, W, 110);
    text(x, g.result === 'win' ? 'TAKEN OVER! W' : 'TAKEN DOWN!', W / 2, H / 2 + 10, { size: 36, color: g.result === 'win' ? '#ffd23d' : '#ff8a8a', font: FONT });
  }
}

export default function TowerTakeover({ onEnd, level = 0, onBeat }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame(Math.random, level)} step={withBeat(step, level, onBeat)} draw={drawTower} onEnd={onEnd} bg="#9ee27a" label="Tower Takeover" endDelay={600}
      input={{
        down: (g, px, py) => {
          const t = towerAt(g, px, py);
          g.drag = { from: t && t.owner === ME ? t : null, x: px, y: py, x0: px, y0: py, moved: false };
        },
        move: (g, px, py) => {
          if (!g.drag) return;
          g.drag.x = px; g.drag.y = py;
          if (g.drag.from && Math.hypot(px - g.drag.x0, py - g.drag.y0) > 24) g.drag.moved = true;
        },
        up: (g, px, py) => {
          const d = g.drag;
          g.drag = null;
          if (!d) return;
          let r;
          // dragging from your tower to a neighbor draws the line too
          if (d.moved && d.from) { const to = towerAt(g, px, py); r = to && to !== d.from ? toggleLine(g, d.from, to) : null; if (!r && to) { g.msg = 'Only along the dotted roads!'; g.msgT = 1.6; } g.selected = null; }
          else r = tap(g, d.x0, d.y0);
          if (r === 'line') SOUNDS.hop(); else if (r === 'cut') SOUNDS.tap(); else if (r === 'tap') SOUNDS.tap(); else if (r === 'bonk') SOUNDS.bonk();
        },
      }} />
  );
}

