// Garden Rot (2009 tower-defense style, original): bright cartoon lawn, chunky
// seed packets, and goofy Brain Rots with big eyes.
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import {
  W, H, LANES, ROWS, LANE_W, GRID_TOP, ROW_H, HOUSE_Y, BAR_Y, PLANTS, WORLDS,
  laneX, rowY, newGame, step, tap, pickSeed,
} from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
const SKY = ['#8fd3ff', '#1b1446', '#7ad8ff'];
const GRASS = [['#7ccf4a', '#6cc24a'], ['#2f5a3a', '#284e33'], ['#7ccf4a', '#8fd8a0']];

function eyes(x, cx, cy, s = 1) {
  x.fillStyle = '#fff';
  x.beginPath(); x.arc(cx - 6 * s, cy, 5 * s, 0, Math.PI * 2); x.arc(cx + 6 * s, cy, 5 * s, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#1b1622';
  x.beginPath(); x.arc(cx - 5 * s, cy + 1, 2.4 * s, 0, Math.PI * 2); x.arc(cx + 7 * s, cy + 1, 2.4 * s, 0, Math.PI * 2); x.fill();
}

function drawPlant(x, kind, cx, cy, t, size = 1) {
  x.save();
  x.translate(cx, cy);
  x.scale(size, size);
  x.lineWidth = 2.5;
  x.strokeStyle = '#1b1622';
  const bob = Math.sin(t * 3 + cx) * 2;
  if (kind !== 'wall' && kind !== 'lily') {
    x.fillStyle = '#3a8a3a';
    x.fillRect(-3, 0, 6, 22);
  }
  switch (kind) {
    case 'sprout':
      x.fillStyle = '#ffd23d';
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + t * 0.5; x.beginPath(); x.ellipse(Math.cos(a) * 14, -6 + bob + Math.sin(a) * 14, 7, 4, a, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#e0a043'; x.beginPath(); x.arc(0, -6 + bob, 11, 0, Math.PI * 2); x.fill(); x.stroke();
      eyes(x, 0, -8 + bob, 0.7);
      break;
    case 'pea':
    case 'ice':
      x.fillStyle = kind === 'pea' ? '#5bd15b' : '#8fe0ff';
      x.beginPath(); x.arc(0, -8 + bob, 15, 0, Math.PI * 2); x.fill(); x.stroke();
      x.beginPath(); x.ellipse(0, -24 + bob, 8, 6, 0, 0, Math.PI * 2); x.fill(); x.stroke(); // the shooter mouth points up
      x.fillStyle = '#1b1622'; x.beginPath(); x.ellipse(0, -26 + bob, 4, 3, 0, 0, Math.PI * 2); x.fill();
      eyes(x, 0, -6 + bob, 0.7);
      if (kind === 'ice') { x.fillStyle = '#fff'; x.beginPath(); x.arc(-9, -16 + bob, 3, 0, Math.PI * 2); x.fill(); }
      break;
    case 'corn':
      x.fillStyle = '#ffd23d'; x.beginPath(); x.ellipse(0, -10 + bob, 11, 18, 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = '#e8b020'; for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) x.fillRect(j * 6 - 2, -10 + i * 6 + bob - 2, 4, 4);
      x.fillStyle = '#3cbf3c'; x.beginPath(); x.moveTo(-12, 6); x.quadraticCurveTo(-18, -14, -6, -20); x.lineTo(-4, 6); x.fill();
      eyes(x, 0, -14 + bob, 0.6);
      break;
    case 'wall':
      x.fillStyle = '#e0a043';
      x.beginPath(); x.moveTo(-20, 18); x.lineTo(-24, -4); x.lineTo(-12, -22); x.lineTo(10, -24); x.lineTo(24, -6); x.lineTo(20, 18); x.closePath(); x.fill(); x.stroke();
      eyes(x, 0, -6, 0.9);
      break;
    case 'chili':
      x.fillStyle = '#e8402f'; x.beginPath(); x.ellipse(0, -8 + bob, 9, 18, 0.3, 0, Math.PI * 2); x.fill(); x.stroke();
      eyes(x, 0, -10 + bob, 0.6);
      break;
    case 'lily':
      x.fillStyle = 'rgba(60,220,90,.55)'; x.beginPath(); x.ellipse(0, 10, 30, 12, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#ff9ad0'; for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; x.beginPath(); x.ellipse(Math.cos(a) * 8, 2 + Math.sin(a) * 4, 7, 5, a, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#ffd23d'; x.beginPath(); x.arc(0, 2, 4, 0, Math.PI * 2); x.fill();
      break;
    default:
  }
  x.restore();
}

function drawRot(x, r, t) {
  const cx = laneX(r.lane);
  const wob = Math.sin(t * 8 + r.lane) * 3;
  const cy = r.y;
  x.save();
  x.translate(cx, cy);
  x.lineWidth = 2.5;
  x.strokeStyle = '#1b1622';
  if (!r.dug) {
    // a Mewing Mole digging: just a dirt bump
    x.fillStyle = '#7a4a24'; x.beginPath(); x.ellipse(0, 6, 22, 9, 0, 0, Math.PI * 2); x.fill();
    x.restore();
    return;
  }
  const big = r.kind === 'boss' ? 1.9 : 1;
  x.scale(big, big);
  if (r.slow > 0) { x.fillStyle = 'rgba(143,224,255,.5)'; x.beginPath(); x.arc(0, 0, 26, 0, Math.PI * 2); x.fill(); }
  switch (r.kind) {
    case 'snail':
      x.fillStyle = '#ffd6a0'; x.beginPath(); x.ellipse(0, 10, 14, 8, 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = '#ff7ad8'; x.beginPath(); x.arc(0, -4 + wob * 0.3, 14, 0, Math.PI * 2); x.fill(); x.stroke();
      x.strokeStyle = '#b07cff'; x.beginPath(); x.arc(0, -4, 7, 0, Math.PI * 1.5); x.stroke();
      eyes(x, 0, 14, 0.6);
      break;
    case 'gnome':
    case 'boss':
      x.fillStyle = r.kind === 'boss' ? '#b07cff' : '#c9a0ff';
      x.beginPath(); x.ellipse(0, 6, 15, 14, 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-12, 10); x.quadraticCurveTo(0, 30, 12, 10); x.fill();
      x.fillStyle = '#e8402f'; x.beginPath(); x.moveTo(-14, -4); x.lineTo(0, -30 + wob); x.lineTo(14, -4); x.closePath(); x.fill(); x.stroke();
      eyes(x, 0, 2, 0.7);
      break;
    case 'goat':
      x.fillStyle = '#f3f0ea'; x.beginPath(); x.ellipse(0, 4, 15, 15, 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.strokeStyle = '#a5683a'; x.lineWidth = 4;
      x.beginPath(); x.arc(-10, -10, 7, Math.PI, Math.PI * 1.8); x.stroke(); x.beginPath(); x.arc(10, -10, 7, Math.PI * 1.2, 0); x.stroke();
      eyes(x, 0, 4, 0.7);
      break;
    case 'mole':
      x.fillStyle = '#7a5c40'; x.beginPath(); x.ellipse(0, 4, 15, 14, 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = '#ff9ad0'; x.beginPath(); x.arc(0, 12, 4, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-9, 14, 18, 3); // the mewing jaw
      eyes(x, 0, 2, 0.6);
      break;
    case 'floatie':
      x.fillStyle = '#ff7a1a'; x.beginPath(); x.ellipse(0, 12, 20, 8, 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = '#8fe0ff'; x.beginPath(); x.arc(0, 0, 14, 0, Math.PI * 2); x.fill(); x.stroke();
      eyes(x, 0, 0, 0.7);
      break;
    default:
  }
  x.restore();
  // health bar
  if (r.hp < r.max) {
    const w = r.kind === 'boss' ? 70 : 34;
    x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(cx - w / 2, cy - 34 * big, w, 5);
    x.fillStyle = '#3cff6a'; x.fillRect(cx - w / 2, cy - 34 * big, (w * Math.max(0, r.hp)) / r.max, 5);
  }
}

function draw(x, g) {
  const w = g.world;
  x.fillStyle = SKY[w];
  x.fillRect(0, 0, W, H);
  // lawn
  for (let l = 0; l < LANES; l++) {
    for (let r = 0; r < ROWS; r++) {
      x.fillStyle = GRASS[w][(l + r) % 2];
      if (w === 2 && (l === 1 || l === 3)) x.fillStyle = (l + r) % 2 ? '#5ab8e8' : '#4fb0e0'; // pool lanes
      x.fillRect(l * LANE_W, GRID_TOP + r * ROW_H, LANE_W, ROW_H);
    }
  }
  if (w === 1) { x.fillStyle = '#fff6b0'; x.beginPath(); x.arc(400, 50, 22, 0, Math.PI * 2); x.fill(); }
  // highlight where the picked seed can go
  if (g.picked || g.shovel) { x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, GRID_TOP, W, HOUSE_Y - GRID_TOP); }
  // house strip with Leaf Blowers
  x.fillStyle = '#c98d55'; x.fillRect(0, HOUSE_Y, W, BAR_Y - HOUSE_Y);
  for (let l = 0; l < LANES; l++) {
    if (!g.blowers[l]) continue;
    x.fillStyle = '#ff5c5c'; x.fillRect(laneX(l) - 14, HOUSE_Y + 6, 28, 16);
    x.fillStyle = '#1b1622'; x.beginPath(); x.arc(laneX(l), HOUSE_Y + 14, 5, 0, Math.PI * 2); x.fill();
  }
  for (const b of g.blowing) { const p = (g.t - b.t) / 1.2; x.fillStyle = `rgba(255,255,255,${0.5 * (1 - p)})`; x.fillRect(b.lane * LANE_W, GRID_TOP + (1 - p) * (HOUSE_Y - GRID_TOP), LANE_W, (HOUSE_Y - GRID_TOP) * p); }
  // plants, Brain Rots, shots
  for (const p of g.plants) {
    drawPlant(x, p.kind, laneX(p.lane), rowY(p.row) + 6, g.t);
    if (p.hp < PLANTS[p.kind].hp) { x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(laneX(p.lane) - 16, rowY(p.row) + 28, (32 * Math.max(0, p.hp)) / PLANTS[p.kind].hp, 4); }
  }
  for (const s of g.shots) {
    x.fillStyle = s.kind === 'ice' ? '#bfefff' : s.kind === 'corn' ? '#ffd23d' : '#5bd15b';
    x.strokeStyle = '#1b1622'; x.lineWidth = 2;
    x.beginPath(); x.arc(laneX(s.lane), s.y, s.kind === 'corn' ? 9 : 7, 0, Math.PI * 2); x.fill(); x.stroke();
  }
  for (const r of g.rots) drawRot(x, r, g.t);
  for (const b of g.booms) {
    const p = (g.t - b.t) / 0.6;
    if (b.kind === 'chili') { x.fillStyle = `rgba(255,120,40,${0.7 * (1 - p)})`; x.fillRect(b.lane * LANE_W, GRID_TOP, LANE_W, HOUSE_Y - GRID_TOP); continue; }
    x.strokeStyle = `rgba(255,255,255,${1 - p})`; x.lineWidth = 3;
    x.beginPath(); x.arc(b.x, b.y, 10 + p * 26, 0, Math.PI * 2); x.stroke();
  }
  // sunbeans
  for (const s of g.suns) {
    x.fillStyle = '#ffe066'; x.strokeStyle = '#e0a000'; x.lineWidth = 3;
    x.beginPath(); x.arc(s.x, s.y, 18 + Math.sin(g.t * 5) * 2, 0, Math.PI * 2); x.fill(); x.stroke();
    eyes(x, s.x, s.y - 2, 0.6);
  }
  // top HUD
  x.fillStyle = 'rgba(27,11,58,.75)'; x.fillRect(0, 0, W, GRID_TOP - 6);
  text(x, `${WORLDS[w]} ${(g.level % 5) + 1}`, 92, 34, { size: 20, color: '#fff', align: 'left', font: FONT });
  text(x, `☀ ${g.sun}`, W - 16, 34, { size: 26, color: '#ffe066', align: 'right', font: FONT });
  text(x, '❤'.repeat(Math.max(0, g.hearts)), 92, 70, { size: 20, color: '#ff5c8a', align: 'left', font: FONT });
  const prog = g.total ? g.popped / g.total : 0;
  x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(W - 176, 58, 160, 12);
  x.fillStyle = '#ff5c8a'; x.fillRect(W - 176, 58, 160 * prog, 12);
  // seed packets
  x.fillStyle = '#5a3a1a'; x.fillRect(0, BAR_Y, W, H - BAR_Y);
  const slots = [...g.seeds, 'shovel'];
  const sw = W / slots.length;
  slots.forEach((k, i) => {
    const sx = i * sw;
    const on = k === 'shovel' ? g.shovel : g.picked === k;
    const P = PLANTS[k];
    const ready = !P || ((g.cooldown[k] || 0) <= g.t && g.sun >= P.cost);
    x.fillStyle = on ? '#ffd23d' : ready ? '#f3e2c0' : '#a09080';
    x.fillRect(sx + 3, BAR_Y + 4, sw - 6, H - BAR_Y - 8);
    if (k === 'shovel') { text(x, '🪏', sx + sw / 2, BAR_Y + 50, { size: 28 }); return; }
    drawPlant(x, k, sx + sw / 2, BAR_Y + 38, 0, 0.75);
    text(x, String(P.cost), sx + sw / 2, H - 10, { size: 14, color: '#1b1622', font: FONT });
    const cd = (g.cooldown[k] || 0) - g.t;
    if (cd > 0) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(sx + 3, BAR_Y + 4, sw - 6, ((H - BAR_Y - 8) * cd) / P.cool); }
  });
  if (g.msgT > 0) {
    x.fillStyle = 'rgba(27,11,58,.85)'; x.fillRect(30, 360, W - 60, 60);
    text(x, g.msg, W / 2, 398, { size: 18, color: '#fff', font: FONT });
  }
  if (g.t < 4 && !g.over) {
    x.fillStyle = 'rgba(27,11,58,.85)'; x.fillRect(20, 300, W - 40, 110);
    text(x, 'Pick a seed below, then tap the lawn.', W / 2, 340, { size: 18, color: '#fff', font: FONT });
    text(x, 'Tap sunbeans ☀ to collect them!', W / 2, 375, { size: 18, color: '#ffe066', font: FONT });
  }
  if (g.over) {
    x.fillStyle = 'rgba(27,11,58,.85)'; x.fillRect(0, 330, W, 110);
    text(x, g.won ? 'GARDEN SAVED!' : 'TOO MUCH MESS!', W / 2, 385, { size: 34, color: g.won ? '#ffd23d' : '#ff8a8a', font: FONT });
    text(x, `Score ${g.score}`, W / 2, 420, { size: 20, color: '#fff', font: FONT });
  }
}

function onTap(g, x, y) {
  if (y >= BAR_Y) {
    const slots = [...g.seeds, 'shovel'];
    const k = slots[Math.floor(x / (W / slots.length))];
    if (k === 'shovel') { g.shovel = !g.shovel; g.picked = null; return 'tap'; }
    return pickSeed(g, k);
  }
  return tap(g, x, y);
}

export default function GardenRot({ onEnd, level = 0, onBeat }) {
  return (
    <CanvasGame W={W} H={H} label="Garden Rot" bg={SKY[Math.floor(level / 5)]} endDelay={1800}
      init={() => newGame(level)}
      step={(g, dt) => { const ev = step(g, dt); if (g.over && g.won && !g.reported) { g.reported = true; onBeat?.(level); } return ev; }}
      draw={draw}
      onEnd={onEnd}
      input={{ tap: (g, x, y) => { const e = onTap(g, x, y); if (e) SOUNDS[e]?.(); } }} />
  );
}

