// 2000s Flash game style: bright cartoon colors, thick outlines, glossy buttons.
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import {
  W, H, MAP_BOTTOM, PATH, LAYERS, BOSS, TOWERS, MAX_LEVEL, MAX_WAVE, towerDef, statsOf, upgradeCost,
  newGame, step, tapMap, upgrade, sell, sendWave,
} from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
const PANEL = MAP_BOTTOM;

function balloon(x, bx, by, color, r = 13) {
  x.fillStyle = color;
  x.strokeStyle = '#1b1622';
  x.lineWidth = 2.5;
  x.beginPath(); x.ellipse(bx, by, r * 0.85, r, 0, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.55)';
  x.beginPath(); x.ellipse(bx - r * 0.3, by - r * 0.35, r * 0.22, r * 0.32, -0.4, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#1b1622';
  x.lineWidth = 1.5;
  x.beginPath(); x.moveTo(bx, by + r); x.quadraticCurveTo(bx + 4, by + r + 8, bx, by + r + 14); x.stroke();
}

function towerShape(x, kind, tx, ty, aim, level, s = 1) {
  const d = towerDef(kind);
  x.save();
  x.translate(tx, ty);
  x.scale(s, s);
  x.fillStyle = '#ffffff';
  x.strokeStyle = '#1b1622';
  x.lineWidth = 3;
  x.beginPath(); x.arc(0, 0, 19, 0, Math.PI * 2); x.fill(); x.stroke();
  x.rotate(aim);
  x.fillStyle = d.color;
  if (kind === 'dart') { x.beginPath(); x.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = '#888'; x.fillRect(10, -3, 14, 6); }
  if (kind === 'tack') { x.fillRect(-13, -11, 26, 22); x.strokeRect(-13, -11, 26, 22); x.fillStyle = '#ffd23d'; x.fillRect(-9, -13, 7, 5); x.fillRect(2, -13, 7, 5); }
  if (kind === 'ice') { x.beginPath(); x.moveTo(-8, -14); x.lineTo(8, -14); x.lineTo(8, 8); x.lineTo(0, 16); x.lineTo(-8, 8); x.closePath(); x.fill(); x.stroke(); }
  if (kind === 'bomb') { x.beginPath(); x.arc(0, 0, 13, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = '#ff9f43'; x.fillRect(10, -2, 8, 4); }
  x.restore();
  for (let i = 0; i < level - 1; i++) { x.fillStyle = '#ffd23d'; x.beginPath(); x.arc(tx - 8 + i * 16, ty + 22, 4, 0, Math.PI * 2); x.fill(); }
}

function draw(x, g) {
  // grass
  x.fillStyle = '#7ccf4a';
  x.fillRect(0, 0, W, PANEL);
  x.fillStyle = '#6cbf3a';
  for (let i = 0; i < 40; i++) x.fillRect((i * 97) % W, 70 + ((i * 53) % (PANEL - 80)), 10, 4);
  // path
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.strokeStyle = '#1b1622';
  x.lineWidth = 46;
  x.beginPath(); PATH.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
  x.strokeStyle = '#e8c38a';
  x.lineWidth = 40;
  x.stroke();
  // towers + selected range
  if (g.selected) {
    const s = statsOf(g.selected);
    x.fillStyle = 'rgba(255,255,255,.25)';
    x.beginPath(); x.arc(g.selected.x, g.selected.y, s.range, 0, Math.PI * 2); x.fill();
  }
  for (const t of g.towers) towerShape(x, t.kind, t.x, t.y, t.aim, t.level);
  for (const b of g.balloons) {
    if (b.boss) {
      balloon(x, b.x, b.y, BOSS.color, 26);
      text(x, 'OHIO', b.x, b.y + 5, { size: 12, color: '#fff', font: FONT });
      x.fillStyle = '#1b1622'; x.fillRect(b.x - 22, b.y - 40, 44, 6);
      x.fillStyle = '#3cff6a'; x.fillRect(b.x - 22, b.y - 40, (44 * b.hp) / (b.max || BOSS.hp), 6);
    } else balloon(x, b.x, b.y, LAYERS[b.layer].color);
    if (b.slow > 0) { x.strokeStyle = '#8fe0ff'; x.lineWidth = 3; x.beginPath(); x.arc(b.x, b.y, 16, 0, Math.PI * 2); x.stroke(); }
  }
  for (const s of g.shots) { x.fillStyle = s.color; x.fillRect(s.x - 3, s.y - 3, 6, 6); }
  for (const b of g.booms) {
    if (b.ring) { x.strokeStyle = b.color; x.lineWidth = 4; x.globalAlpha = 1 - (g.t - b.t) / 0.35; x.beginPath(); x.arc(b.x, b.y, b.ring * ((g.t - b.t) / 0.35), 0, Math.PI * 2); x.stroke(); x.globalAlpha = 1; } else text(x, 'POP!', b.x, b.y - (g.t - b.t) * 60, { size: 14, color: '#fff', font: FONT });
  }
  // top bar
  x.fillStyle = 'rgba(27,22,34,.7)';
  x.fillRect(0, 0, W, 54);
  text(x, `❤ ${g.lives}`, 14, 36, { size: 22, color: '#ff5c8a', align: 'left', font: FONT });
  text(x, `$${g.money}`, W / 2 - 30, 36, { size: 22, color: '#ffd23d', font: FONT });
  text(x, `WAVE ${g.wave}/${MAX_WAVE}`, W - 14, 36, { size: 20, color: '#fff', align: 'right', font: FONT });
  if (g.msgT > 0) text(x, g.msg, W / 2, 90, { size: 20, color: '#fff', font: FONT });

  // bottom panel
  x.fillStyle = '#5a3a1a';
  x.fillRect(0, PANEL, W, H - PANEL);
  x.fillStyle = '#7a4a24';
  x.fillRect(0, PANEL, W, 6);
  if (g.selected) {
    const t = g.selected;
    const d = towerDef(t.kind);
    text(x, `${d.name}  Lv ${t.level}`, 20, PANEL + 40, { size: 20, color: '#fff', align: 'left', font: FONT });
    const up = t.level < MAX_LEVEL ? `UPGRADE $${upgradeCost(t)}` : 'MAX LEVEL';
    button(x, 20, PANEL + 60, 210, 60, up, t.level < MAX_LEVEL && g.money >= upgradeCost(t) ? '#3cbf3c' : '#888');
    button(x, 250, PANEL + 60, 210, 60, `SELL $${Math.round(d.cost * 0.6 * t.level)}`, '#ff7a1a');
  } else {
    TOWERS.forEach((d, i) => {
      const bx = 10 + i * 92;
      const picked = g.picked === d.id;
      x.fillStyle = picked ? '#ffd23d' : '#7a4a24';
      x.fillRect(bx, PANEL + 16, 86, 100);
      towerShape(x, d.id, bx + 43, PANEL + 52, -Math.PI / 2, 1, 0.9);
      text(x, `$${d.cost}`, bx + 43, PANEL + 104, { size: 16, color: picked ? '#1b1622' : g.money >= d.cost ? '#fff' : '#ffb0b0', font: FONT });
    });
    const waiting = !g.queue.length && !g.balloons.length;
    button(x, 380, PANEL + 16, 90, 100, waiting ? 'GO!' : '...', waiting ? '#3cbf3c' : '#888');
    text(x, 'Pick a tower, then tap the grass', W / 2, H - 30, { size: 14, color: '#ffe0b0', font: FONT });
  }
  if (g.wave === 0 && g.t < 6) text(x, 'Tap GO! when ready', W / 2, 250, { size: 24, color: '#fff', font: FONT });
  if (g.over) {
    x.fillStyle = 'rgba(27,22,34,.85)';
    x.fillRect(0, 300, W, 120);
    text(x, g.won ? 'YOU WIN!' : 'POPPED OUT!', W / 2, 360, { size: 36, color: '#ffd23d', font: FONT });
    text(x, `Made it to wave ${g.wave}`, W / 2, 396, { size: 18, color: '#fff', font: FONT });
  }
}

function button(x, bx, by, w, h, label, color) {
  x.fillStyle = '#1b1622';
  x.fillRect(bx, by + 4, w, h);
  x.fillStyle = color;
  x.fillRect(bx, by, w, h);
  x.fillStyle = 'rgba(255,255,255,.3)';
  x.fillRect(bx + 4, by + 4, w - 8, h / 3);
  text(x, label, bx + w / 2, by + h / 2 + 8, { size: 20, color: '#fff', font: FONT });
}

function onTap(g, px, py) {
  const play = (s) => s && SOUNDS[s]?.();
  if (py < PANEL) { play(tapMap(g, px, py)); return; }
  if (g.selected) {
    if (px < 240) play(upgrade(g)); else play(sell(g));
    return;
  }
  if (px >= 380) { if (sendWave(g)) play('hop'); return; }
  const i = Math.floor((px - 10) / 92);
  if (TOWERS[i]) { g.picked = TOWERS[i].id; play('tap'); }
}

export default function PopDefense({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg="#5a3a1a" label="Pop Defense" endDelay={2000}
      input={{ tap: onTap, key: (g, code) => { if (code === 'Space' || code === 'Enter') sendWave(g); } }} />
  );
}
