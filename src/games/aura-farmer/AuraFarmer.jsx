// Game Boy Color style: bright limited colors, chunky pixels, a tiny farm.
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import { W, H, SEASON, UPGRADES, CROP, shopRow, priceOf, newGame, step, farm, buy, tapPower, ratePerSec } from './engine.js';

const F = '"Press Start 2P", monospace';
const fmt = (n) => Math.floor(n).toLocaleString('en-US');

function draw(x, g) {
  // sky and field
  x.fillStyle = '#9be7ff';
  x.fillRect(0, 0, W, 180);
  x.fillStyle = '#6cd04a';
  x.fillRect(0, 180, W, 270);
  x.fillStyle = '#4fae38';
  for (let i = 0; i < W; i += 24) for (let j = 190; j < 450; j += 24) if ((i + j) % 48 === 0) x.fillRect(i, j, 8, 8);
  // glowing barn
  x.fillStyle = '#e8402f';
  x.fillRect(22, 120, 90, 70);
  x.fillStyle = '#ffd166';
  x.fillRect(22, 104, 90, 18);
  x.fillStyle = '#fff6b0';
  x.fillRect(54, 150, 26, 40);
  // owned helpers stand in the field
  const helpers = UPGRADES.filter((u) => u.rate && g.owned[u.id] > 0);
  helpers.forEach((u, i) => {
    const hx = 330 + (i % 3) * 48;
    const hy = 200 + Math.floor(i / 3) * 50;
    x.fillStyle = { scarecrow: '#c8893c', cow: '#ffffff', tractor: '#ff5c8a', tree: '#ffcc33' }[u.id];
    x.fillRect(hx, hy, 32, 32);
    x.fillStyle = '#1b1622';
    x.fillRect(hx + 6, hy + 8, 6, 6);
    x.fillRect(hx + 20, hy + 8, 6, 6);
    text(x, `x${g.owned[u.id]}`, hx + 16, hy + 46, { size: 9, color: '#1b1622', font: F });
  });
  // the big aura crop
  const s = 1 + g.pulse * 0.08;
  const grd = x.createRadialGradient(CROP.x, CROP.y, 10, CROP.x, CROP.y, CROP.r * 1.2);
  grd.addColorStop(0, 'rgba(255,240,120,.9)');
  grd.addColorStop(1, 'rgba(255,240,120,0)');
  x.fillStyle = grd;
  x.beginPath(); x.arc(CROP.x, CROP.y, CROP.r * 1.2 * s, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#3cbf3c';
  x.fillRect(CROP.x - 6, CROP.y + 10, 12, 60);
  x.fillRect(CROP.x - 40, CROP.y + 30, 34, 14);
  x.fillRect(CROP.x + 6, CROP.y + 20, 34, 14);
  x.fillStyle = '#b07cff';
  x.beginPath(); x.arc(CROP.x, CROP.y - 10, 48 * s, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#ffe680';
  x.fillRect(CROP.x - 20, CROP.y - 26, 10, 10);
  x.fillRect(CROP.x + 10, CROP.y - 26, 10, 10);
  x.fillRect(CROP.x - 12, CROP.y + 4, 24, 6);
  for (const p of g.pops) text(x, `+${p.n}`, p.x, p.y - (g.t - p.t) * 70, { size: 14, color: '#fff', font: F });
  // top bar
  x.fillStyle = 'rgba(27,22,34,.75)';
  x.fillRect(0, 0, W, 86);
  text(x, `AURA ${fmt(g.aura)}`, 96, 34, { size: 16, color: '#ffe680', align: 'left', font: F });
  text(x, `+${tapPower(g)}/TAP  +${ratePerSec(g)}/SEC`, 96, 66, { size: 10, color: '#fff', align: 'left', font: F });
  const left = Math.max(0, Math.ceil(SEASON - g.t));
  text(x, `${left}s`, W - 14, 34, { size: 16, color: left <= 10 ? '#ff5c5c' : '#fff', align: 'right', font: F });
  // shop
  x.fillStyle = '#ffd166';
  x.fillRect(0, 450, W, H - 450);
  text(x, 'UPGRADES', W / 2, 470, { size: 12, color: '#7a3d00', font: F });
  UPGRADES.forEach((u, i) => {
    const r = shopRow(i);
    const price = priceOf(u, g.owned[u.id]);
    const can = g.aura >= price;
    x.fillStyle = can ? '#fff6e0' : '#e6c27a';
    x.fillRect(r.x, r.y + 8, r.w, r.h);
    x.fillStyle = '#7a3d00';
    x.fillRect(r.x, r.y + 8 + r.h - 4, r.w, 4);
    text(x, u.name, r.x + 12, r.y + 32, { size: 11, color: can ? '#1b1622' : '#7a5a2a', align: 'left', font: F });
    text(x, u.what, r.x + 12, r.y + 52, { size: 9, color: '#7a5a2a', align: 'left', font: F });
    text(x, fmt(price), r.x + r.w - 12, r.y + 42, { size: 12, color: can ? '#3c8a1a' : '#7a5a2a', align: 'right', font: F });
  });
  if (g.t < 3) text(x, 'TAP THE AURA CROP!', W / 2, 440, { size: 12, color: '#1b1622', font: F });
  if (g.over) {
    x.fillStyle = 'rgba(27,22,34,.85)';
    x.fillRect(0, 240, W, 110);
    text(x, 'HARVEST DONE!', W / 2, 286, { size: 20, color: '#ffe680', font: F });
    text(x, `${fmt(g.score)} AURA`, W / 2, 324, { size: 14, color: '#fff', font: F });
  }
}

function onTap(g, px, py) {
  if (Math.hypot(px - CROP.x, py - CROP.y) < CROP.r) { SOUNDS[farm(g, px, py)]?.(); return; }
  UPGRADES.forEach((u, i) => {
    const r = shopRow(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y + 8 && py <= r.y + 8 + r.h) SOUNDS[buy(g, u.id)]?.();
  });
}

export default function AuraFarmer({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg="#ffd166" pixel label="Aura Farmer" endDelay={1800}
      // Count taps on finger-down so fast tapping feels good.
      input={{ down: onTap, key: (g, code) => { if (code === 'Space') SOUNDS[farm(g, CROP.x, CROP.y)]?.(); } }} />
  );
}
