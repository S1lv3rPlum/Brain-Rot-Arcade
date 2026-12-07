// 2010s mobile strategy style: soft gradients, round shapes, bold numbers.
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import { W, H, LEVELS, ME, newGame, step, send, towerAt } from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
const COLORS = { 0: '#a7a1ab', 1: '#3d9bff', 2: '#ff5c5c', 3: '#ffb020' };

function draw(x, g) {
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#bfe9ff');
  bg.addColorStop(1, '#9ee27a');
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  // dotted roads between towers
  x.strokeStyle = 'rgba(255,255,255,.5)';
  x.setLineDash([4, 10]);
  x.lineWidth = 3;
  for (const a of g.towers) for (const b of g.towers) if (a.id < b.id && Math.hypot(a.x - b.x, a.y - b.y) < 260) { x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
  x.setLineDash([]);
  // drag line
  if (g.drag) {
    x.strokeStyle = '#3d9bff';
    x.lineWidth = 8;
    x.lineCap = 'round';
    x.beginPath(); x.moveTo(g.drag.from.x, g.drag.from.y); x.lineTo(g.drag.x, g.drag.y); x.stroke();
    const target = towerAt(g, g.drag.x, g.drag.y);
    if (target && target !== g.drag.from) { x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(target.x, target.y, 44, 0, Math.PI * 2); x.stroke(); }
  }
  // units
  for (const u of g.units) {
    if (u.delay > 0) continue;
    x.fillStyle = COLORS[u.owner];
    x.beginPath(); x.arc(u.x + u.off * 3, u.y - u.off * 2, 5, 0, Math.PI * 2); x.fill();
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
    if (t.owner === ME) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.roundRect ? x.roundRect(t.x - 26, t.y - 30, 52, 60, 10) : x.rect(t.x - 26, t.y - 30, 52, 60); x.stroke(); }
  }
  // HUD
  text(x, `LEVEL ${g.level + 1}/${LEVELS.length}`, 16, 40, { size: 22, color: '#1b1622', align: 'left', font: FONT });
  text(x, `SCORE ${g.score}`, W - 16, 40, { size: 22, color: '#1b1622', align: 'right', font: FONT });
  const mine = g.towers.filter((t) => t.owner === ME).length;
  text(x, `Your towers: ${mine}/${g.towers.length}`, W / 2, H - 24, { size: 18, color: '#1b1622', font: FONT });
  if (g.banner > 0) {
    x.fillStyle = 'rgba(27,22,34,.75)';
    x.fillRect(0, H / 2 - 70, W, 130);
    text(x, `LEVEL ${g.level + 1}`, W / 2, H / 2 - 16, { size: 36, color: '#fff', font: FONT });
    text(x, 'Drag from a BLUE tower to send your team!', W / 2, H / 2 + 26, { size: 18, color: '#bfe9ff', font: FONT });
  }
  if (g.result) {
    x.fillStyle = 'rgba(27,22,34,.8)';
    x.fillRect(0, H / 2 - 60, W, 110);
    text(x, g.result === 'win' ? 'TAKEN OVER! W' : 'TAKEN DOWN!', W / 2, H / 2 + 10, { size: 36, color: g.result === 'win' ? '#ffd23d' : '#ff8a8a', font: FONT });
  }
}

export default function TowerTakeover({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg="#9ee27a" label="Tower Takeover" endDelay={600}
      input={{
        down: (g, px, py) => { const t = towerAt(g, px, py); if (t && t.owner === ME && !g.result) g.drag = { from: t, x: px, y: py }; },
        move: (g, px, py) => { if (g.drag) { g.drag.x = px; g.drag.y = py; } },
        up: (g, px, py) => {
          if (!g.drag) return;
          const to = towerAt(g, px, py);
          if (send(g, g.drag.from, to)) SOUNDS.hop();
          g.drag = null;
        },
      }} />
  );
}

