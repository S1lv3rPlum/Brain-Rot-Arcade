// Splat Art (2000s Flash style): pick a paint color, tap to fling paintballs
// at the outlined picture. Scored on how much is the right color.
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import { PICTURES, PAINTS, PAINT_IDS, tracePath, hintSpot, accuracy } from './pictures.js';

export const W = 480;
export const H = 800;
const PIC = { x: 40, y: 110, k: 1 }; // the picture sits in a 400 x 400 box
const BALLS = 45;
const SPLAT = 30;
const GRID = 8; // sample spacing for scoring
const FONT = '"Lilita One", "Arial Black", sans-serif';

function makeCanvas() {
  const c = document.createElement('canvas');
  c.width = 400;
  c.height = 400;
  return c;
}

// Which color each sample point should be (later shapes sit on top).
function sampleTarget(pic) {
  const c = makeCanvas();
  const x = c.getContext('2d', { willReadFrequently: true });
  const ids = [];
  pic.shapes.forEach((s, i) => {
    x.fillStyle = `rgb(${i + 1},0,0)`;
    tracePath(x, s, 0, 0, 1);
    x.fill();
  });
  const data = x.getImageData(0, 0, 400, 400).data;
  for (let y = GRID / 2; y < 400; y += GRID) for (let xx = GRID / 2; xx < 400; xx += GRID) {
    const r = data[(y * 400 + xx) * 4];
    ids.push(r ? pic.shapes[r - 1].color : null);
  }
  return ids;
}

function samplePaint(paint) {
  const data = paint.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, 400, 400).data;
  const rgb = Object.fromEntries(PAINT_IDS.map((id) => [id, [1, 3, 5].map((i) => parseInt(PAINTS[id].slice(i, i + 2), 16))]));
  const ids = [];
  for (let y = GRID / 2; y < 400; y += GRID) for (let xx = GRID / 2; xx < 400; xx += GRID) {
    const o = (y * 400 + xx) * 4;
    if (data[o + 3] < 128) { ids.push(null); continue; }
    let best = null;
    let bd = 60;
    for (const id of PAINT_IDS) {
      const [r, g, b] = rgb[id];
      const d = Math.abs(r - data[o]) + Math.abs(g - data[o + 1]) + Math.abs(b - data[o + 2]);
      if (d < bd) { bd = d; best = id; }
    }
    ids.push(best);
  }
  return ids;
}

function init() {
  const pic = PICTURES[Math.floor(Math.random() * PICTURES.length)];
  return { pic, target: sampleTarget(pic), paint: makeCanvas(), color: pic.shapes[0].color, balls: BALLS, flying: [], t: 0, score: 0, over: false, done: false, pct: null };
}

function splat(g, px, py, color) {
  const x = g.paint.getContext('2d');
  x.fillStyle = PAINTS[color];
  x.beginPath();
  // a lumpy blob
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = SPLAT * (0.8 + Math.random() * 0.35);
    if (i) x.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r); else x.moveTo(px + Math.cos(a) * r, py + Math.sin(a) * r);
  }
  x.fill();
  for (let i = 0; i < 5; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = SPLAT + Math.random() * 14;
    x.beginPath(); x.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, 3 + Math.random() * 4, 0, Math.PI * 2); x.fill();
  }
}

function finish(g) {
  g.done = true;
  g.pct = accuracy(g.target, samplePaint(g.paint));
  g.score = g.pct;
  g.endT = g.t;
}

function step(g, dt) {
  const ev = [];
  g.t += dt;
  for (const b of g.flying) {
    b.p += dt / 0.35;
    if (b.p >= 1 && !b.landed) {
      b.landed = true;
      splat(g, b.tx - PIC.x, b.ty - PIC.y, b.color);
      ev.push('pop');
    }
  }
  g.flying = g.flying.filter((b) => !b.landed);
  if (!g.done && g.balls <= 0 && !g.flying.length) finish(g);
  if (g.done && g.t - g.endT > 1.6) g.over = true;
  return ev;
}

const swatchX = (i) => 20 + i * 64;
const SWATCH_Y = 600;
const DONE = { x: 400, y: SWATCH_Y - 26, w: 70, h: 52 };

function draw(x, g) {
  // studio wall
  x.fillStyle = '#fff4e0';
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffe0b0';
  for (let i = 0; i < W; i += 60) x.fillRect(i, 0, 30, H);
  text(x, `SPLAT ART: ${g.pic.name.toUpperCase()}`, W / 2, 44, { size: 24, color: '#9b5cff', font: FONT });
  text(x, `Paintballs: ${g.balls}`, W / 2, 80, { size: 18, color: '#5a3a1a', font: FONT });
  // canvas paper
  x.fillStyle = '#ffffff';
  x.fillRect(PIC.x - 10, PIC.y - 10, 420, 420);
  x.drawImage(g.paint, PIC.x, PIC.y);
  // outlines and color hints
  x.strokeStyle = '#1b1622';
  x.lineWidth = 4;
  for (const s of g.pic.shapes) { tracePath(x, s, PIC.x, PIC.y, 1); x.stroke(); }
  for (const s of g.pic.shapes) {
    const [hx, hy] = hintSpot(s);
    x.fillStyle = PAINTS[s.color];
    x.strokeStyle = '#1b1622';
    x.lineWidth = 2;
    x.beginPath(); x.arc(PIC.x + hx, PIC.y + hy, 7, 0, Math.PI * 2); x.fill(); x.stroke();
  }
  // flying paintballs
  for (const b of g.flying) {
    const bx = W / 2 + (b.tx - W / 2) * b.p;
    const by = H - 70 + (b.ty - (H - 70)) * b.p - Math.sin(b.p * Math.PI) * 120;
    x.fillStyle = PAINTS[b.color];
    x.beginPath(); x.arc(bx, by, 12 - b.p * 4, 0, Math.PI * 2); x.fill();
  }
  // palette
  PAINT_IDS.forEach((id, i) => {
    const on = g.color === id;
    x.fillStyle = '#1b1622';
    x.beginPath(); x.arc(swatchX(i) + 26, SWATCH_Y, on ? 30 : 24, 0, Math.PI * 2); x.fill();
    x.fillStyle = PAINTS[id];
    x.beginPath(); x.arc(swatchX(i) + 26, SWATCH_Y, on ? 26 : 20, 0, Math.PI * 2); x.fill();
  });
  x.fillStyle = g.done ? '#888' : '#9b5cff';
  x.fillRect(DONE.x, DONE.y, DONE.w, DONE.h);
  text(x, 'DONE', DONE.x + DONE.w / 2, DONE.y + 34, { size: 18, color: '#fff', font: FONT });
  // launcher
  x.fillStyle = '#5a3a1a';
  x.fillRect(W / 2 - 30, H - 90, 60, 40);
  x.fillStyle = PAINTS[g.color];
  x.beginPath(); x.arc(W / 2, H - 92, 16, 0, Math.PI * 2); x.fill();
  text(x, 'Pick a color, then tap the picture!', W / 2, H - 20, { size: 16, color: '#5a3a1a', font: FONT });
  if (g.done) {
    x.fillStyle = 'rgba(27,22,34,.8)';
    x.fillRect(0, 260, W, 120);
    text(x, `${g.pct}% RIGHT!`, W / 2, 322, { size: 40, color: '#ffd23d', font: FONT });
    text(x, g.pct >= 80 ? 'Masterpiece!' : g.pct >= 50 ? 'Nice art!' : 'Abstract art?', W / 2, 360, { size: 20, color: '#fff', font: FONT });
  }
}

function tap(g, px, py) {
  if (g.done) return;
  if (py > SWATCH_Y - 34 && py < SWATCH_Y + 34) {
    if (px >= DONE.x) { if (g.flying.length === 0) { finish(g); SOUNDS.win(); } return; }
    const i = Math.floor((px - 20) / 64);
    if (PAINT_IDS[i]) { g.color = PAINT_IDS[i]; SOUNDS.tap(); }
    return;
  }
  if (g.balls <= 0 || px < PIC.x - 10 || px > PIC.x + 410 || py < PIC.y - 10 || py > PIC.y + 410) return;
  g.balls -= 1;
  g.flying.push({ tx: px + (Math.random() - 0.5) * 10, ty: py + (Math.random() - 0.5) * 10, color: g.color, p: 0 });
  SOUNDS.shoot();
}

export default function SplatArt({ onEnd }) {
  return <CanvasGame W={W} H={H} init={init} step={step} draw={draw} onEnd={onEnd} bg="#fff4e0" label="Splat Art" endDelay={400} input={{ down: tap }} />;
}
