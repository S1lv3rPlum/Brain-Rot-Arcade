// Brain Rot Snap (late-90s console style): soft parallax scenery, chunky
// round buddies, and a camera viewfinder.
import { CanvasGame, text, SOUNDS, withBeat } from '../kit.jsx';
import {
  W, H, TOP, VIEW_H, GROUND, FRAME, FILM, BUDDIES, RIDE_LEN,
  newGame, step, snap, throwNugget, setAim, screenPos, zoneAt, goalText, goalProgress,
} from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
const SNAP_BTN = { x: W - 150, y: TOP + VIEW_H + 40, w: 136, h: 96 };
const NUG_BTN = { x: 14, y: TOP + VIEW_H + 40, w: 136, h: 96 };

function buddy(x, b, p, t) {
  const def = BUDDIES[b.kind];
  const r = p.r;
  const silly = b.state === 'silly';
  const happy = b.state === 'happy';
  x.save();
  x.translate(p.x, p.y);
  if (silly) x.rotate(Math.sin(t * 10) * 0.35);
  x.strokeStyle = '#1b1622';
  x.lineWidth = 3;
  x.fillStyle = def.color;
  // body
  x.beginPath();
  if (b.kind === 'seal' || b.kind === 'rizzard' || b.kind === 'cat') x.ellipse(0, 0, r * 1.3, r * 0.8, 0, 0, Math.PI * 2);
  else if (b.kind === 'fish') x.ellipse(0, 0, r * 1.2, r * 0.7, 0, 0, Math.PI * 2);
  else x.arc(0, 0, r, 0, Math.PI * 2);
  x.fill(); x.stroke();
  // features
  if (b.kind === 'bunny' || b.kind === 'cat') { for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * 0.45, -r * (b.kind === 'bunny' ? 1.3 : 0.9), r * 0.22, r * (b.kind === 'bunny' ? 0.55 : 0.3), 0, 0, Math.PI * 2); x.fill(); x.stroke(); } }
  if (b.kind === 'crab') { for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * 1.2, -r * 0.4, r * 0.4, 0, Math.PI * 2); x.fill(); x.stroke(); } }
  if (b.kind === 'fish') { x.beginPath(); x.moveTo(r * 1.1, 0); x.lineTo(r * 1.7, -r * 0.6); x.lineTo(r * 1.7, r * 0.6); x.closePath(); x.fill(); x.stroke(); }
  if (b.kind === 'owl') { for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * 1.05, 0, r * 0.35, r * 0.7, s * 0.4, 0, Math.PI * 2); x.fill(); x.stroke(); } }
  if (b.kind === 'dino') { x.fillStyle = '#c8893c'; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * r * 0.3 - 8, -r * 0.9); x.lineTo(i * r * 0.3, -r * 1.25); x.lineTo(i * r * 0.3 + 8, -r * 0.9); x.fill(); } }
  if (b.kind === 'blob') { x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(-r * 0.4, -r * 0.4, r * 0.25, 0, Math.PI * 2); x.fill(); }
  // face
  if (b.state === 'sleep') {
    x.strokeStyle = '#1b1622';
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * 0.3, -r * 0.15, r * 0.14, 0, Math.PI); x.stroke(); }
    text(x, 'z', r * 0.9, -r - 6 - (t * 20) % 16, { size: 18, color: '#fff', font: FONT });
  } else {
    for (const s of [-1, 1]) {
      x.fillStyle = '#fff'; x.beginPath(); x.arc(s * r * 0.3, -r * 0.2, r * 0.2, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = '#1b1622'; x.beginPath(); x.arc(s * r * 0.3 + 2, -r * 0.18, r * 0.09, 0, Math.PI * 2); x.fill();
    }
    if (b.kind === 'rizzard') { x.fillStyle = '#1b1622'; x.fillRect(-r * 0.6, -r * 0.35, r * 1.2, r * 0.25); }
    x.strokeStyle = '#1b1622';
    x.beginPath();
    if (happy || silly) x.arc(0, r * 0.2, r * 0.3, 0, Math.PI);
    else { x.moveTo(-r * 0.2, r * 0.3); x.lineTo(r * 0.2, r * 0.3); }
    x.stroke();
    if (b.kind === 'owl') { x.fillStyle = '#ffb020'; x.beginPath(); x.moveTo(-5, r * 0.05); x.lineTo(5, r * 0.05); x.lineTo(0, r * 0.3); x.fill(); }
  }
  if (happy) text(x, '♥', 0, -r - 10, { size: 22, color: '#ff5c8a', font: 'sans-serif' });
  if (silly) text(x, '♪', r, -r, { size: 22, color: '#fff', font: 'sans-serif' });
  x.restore();
}

function scenery(x, g) {
  const z = zoneAt(g.x);
  const sky = x.createLinearGradient(0, TOP, 0, TOP + VIEW_H);
  sky.addColorStop(0, z.sky[0]);
  sky.addColorStop(1, z.sky[1]);
  x.fillStyle = sky;
  x.fillRect(0, TOP, W, VIEW_H);
  // far hills
  x.fillStyle = z.far;
  for (let i = -1; i < 6; i++) {
    const hx = i * 120 - ((g.x * 0.2) % 120);
    x.beginPath(); x.arc(hx, GROUND - 120, 90, Math.PI, 0); x.fill();
  }
  // ground
  x.fillStyle = z.ground;
  x.fillRect(0, GROUND - 130, W, TOP + VIEW_H - (GROUND - 130));
  // near bushes / waves / candy
  for (let i = -1; i < 8; i++) {
    const bx = i * 80 - ((g.x * 1.1) % 80);
    if (z.name === 'River Boat') { x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.beginPath(); x.arc(bx, GROUND + 40, 16, Math.PI, 0); x.stroke(); } else if (z.name === 'Candy Cave') { x.fillStyle = ['#ffcc33', '#3cbf8a', '#3d9bff'][((i % 3) + 3) % 3]; x.beginPath(); x.arc(bx, GROUND + 60, 14, 0, Math.PI * 2); x.fill(); } else { x.fillStyle = '#2e7d32'; x.beginPath(); x.arc(bx, GROUND + 70, 34, Math.PI, 0); x.fill(); }
  }
  // the ride itself: jeep hood, boat bow, or cart front
  x.fillStyle = z.name === 'River Boat' ? '#a5683a' : z.name === 'Candy Cave' ? '#ff5c8a' : '#3a7d3a';
  x.beginPath(); x.moveTo(0, TOP + VIEW_H); x.lineTo(60, TOP + VIEW_H - 60); x.lineTo(W - 60, TOP + VIEW_H - 60); x.lineTo(W, TOP + VIEW_H); x.fill();
}

function draw(x, g) {
  x.fillStyle = '#1b1622';
  x.fillRect(0, 0, W, H);
  scenery(x, g);
  const visible = g.buddies.map((b) => ({ b, p: screenPos(g, b) })).filter(({ p }) => p.x > -80 && p.x < W + 80).sort((a, b) => a.b.depth - b.b.depth);
  for (const { b, p } of visible) buddy(x, b, p, g.t);
  for (const l of g.lures) { x.fillStyle = '#e0a043'; x.strokeStyle = '#1b1622'; x.lineWidth = 2; x.beginPath(); x.ellipse(l.x, l.y, 12, 9, 0, 0, Math.PI * 2); x.fill(); x.stroke(); }
  // keep a thumbnail of the last photo
  if (g.shot && !g.shot.img) {
    const c = document.createElement('canvas');
    c.width = 114; c.height = 85;
    c.getContext('2d').drawImage(x.canvas, (g.shot.aim.x - FRAME.w / 2) * (x.canvas.width / W), (g.shot.aim.y - FRAME.h / 2) * (x.canvas.height / H), FRAME.w * (x.canvas.width / W), FRAME.h * (x.canvas.height / H), 0, 0, 114, 85);
    g.shot.img = c;
    g.photos.push(g.shot);
  }
  // Night Safari: everything a bit darker
  if (g.night) { x.fillStyle = 'rgba(10,6,40,.45)'; x.fillRect(0, TOP, W, VIEW_H); }
  // viewfinder
  const fx = g.aim.x - FRAME.w / 2;
  const fy = g.aim.y - FRAME.h / 2;
  x.strokeStyle = '#fff';
  x.lineWidth = 4;
  const k = 22;
  for (const [cx, cy, sx, sy] of [[fx, fy, 1, 1], [fx + FRAME.w, fy, -1, 1], [fx, fy + FRAME.h, 1, -1], [fx + FRAME.w, fy + FRAME.h, -1, -1]]) {
    x.beginPath(); x.moveTo(cx + sx * k, cy); x.lineTo(cx, cy); x.lineTo(cx, cy + sy * k); x.stroke();
  }
  x.beginPath(); x.moveTo(g.aim.x - 10, g.aim.y); x.lineTo(g.aim.x + 10, g.aim.y); x.moveTo(g.aim.x, g.aim.y - 10); x.lineTo(g.aim.x, g.aim.y + 10); x.stroke();
  if (g.flash > 0) { x.fillStyle = `rgba(255,255,255,${g.flash * 3})`; x.fillRect(0, TOP, W, VIEW_H); }
  if (g.shot && g.t - g.shot.t < 1.4 && !g.ended) {
    const s = g.shot;
    const name = s.best ? BUDDIES[s.best.kind].name : 'Nobody...';
    text(x, s.points ? `${name}! +${s.points}` : 'Missed!', W / 2, TOP + 40, { size: 26, color: '#fff', font: FONT });
    if (s.pose === 'silly') text(x, 'SILLY POSE BONUS!', W / 2, TOP + 72, { size: 18, color: '#ffe14d', font: FONT });
  }
  // top bar
  x.fillStyle = '#1b1622';
  x.fillRect(0, 0, W, TOP);
  text(x, `📸 ${g.film}/${g.def?.film || FILM}`, 96, 40, { size: 22, color: '#fff', align: 'left', font: FONT });
  text(x, `${g.score}`, W / 2, 40, { size: 22, color: '#ffe14d', font: FONT });
  text(x, zoneAt(g.x).name, W - 14, 40, { size: 18, color: '#bfe6ff', align: 'right', font: FONT });
  // ride progress
  x.fillStyle = '#3a3450'; x.fillRect(0, TOP + VIEW_H, W, 8);
  x.fillStyle = '#3cbf8a'; x.fillRect(0, TOP + VIEW_H, (W * Math.min(g.x, RIDE_LEN)) / RIDE_LEN, 8);
  // buttons
  for (const [b, label, on, color] of [[NUG_BTN, `🍗 ×${g.nuggets}`, g.nuggets > 0, '#e0a043'], [SNAP_BTN, 'SNAP!', g.film > 0, '#ff5c8a']]) {
    x.fillStyle = on ? color : '#555';
    x.fillRect(b.x, b.y, b.w, b.h);
    x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(b.x + 4, b.y + 4, b.w - 8, b.h / 3);
    text(x, label, b.x + b.w / 2, b.y + b.h / 2 + 10, { size: 26, color: '#fff', font: FONT });
  }
  text(x, `Goal: ${goalText(g.goal)} (${Math.min(goalProgress(g), g.goal.n)}/${g.goal.n})`, W / 2, TOP + VIEW_H + 96, { size: 17, color: goalProgress(g) >= g.goal.n ? '#3cf0b4' : '#bfb8d0', font: FONT });
  if (g.t < 3) text(x, 'Snap the Brain Rot Buddies!', W / 2, TOP + 110, { size: 24, color: '#1b1622', font: FONT });
  // album at the end
  if (g.ended) {
    x.fillStyle = 'rgba(27,22,34,.94)';
    x.fillRect(0, TOP, W, VIEW_H);
    text(x, 'YOUR PHOTO ALBUM', W / 2, TOP + 44, { size: 26, color: '#ffe14d', font: FONT });
    const best = [...g.photos].sort((a, b) => b.points - a.points).slice(0, 12);
    best.forEach((p, i) => {
      const px = 14 + (i % 4) * 116;
      const py = TOP + 70 + Math.floor(i / 4) * 120;
      x.fillStyle = '#fff'; x.fillRect(px - 3, py - 3, 120, 108);
      if (p.img) x.drawImage(p.img, px, py);
      text(x, `${p.points}`, px + 57, py + 100, { size: 14, color: '#1b1622', font: FONT });
    });
    text(x, `TOTAL ${g.score}`, W / 2, TOP + VIEW_H - 54, { size: 26, color: '#fff', font: FONT });
    text(x, g.won ? 'GOAL MET! Next ride unlocked' : `Goal: ${goalText(g.goal)}`, W / 2, TOP + VIEW_H - 22, { size: 18, color: g.won ? '#3cf0b4' : '#ff8a8a', font: FONT });
  }
}

const inBtn = (b, px, py) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
let dragging = false;

export default function BrainRotSnap({ onEnd, level = 0, onBeat }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame(Math.random, level)} step={withBeat(step, level, onBeat)} draw={draw} onEnd={onEnd} bg="#1b1622" label="Brain Rot Snap" endDelay={200}
      input={{
        down: (g, px, py) => {
          if (inBtn(SNAP_BTN, px, py)) { SOUNDS[snap(g)]?.(); return; }
          if (inBtn(NUG_BTN, px, py)) { SOUNDS[throwNugget(g)]?.(); return; }
          if (py > TOP && py < TOP + VIEW_H) { dragging = true; setAim(g, px, py); }
        },
        move: (g, px, py) => { if (dragging) setAim(g, px, py); },
        up: () => { dragging = false; },
        key: (g, code) => {
          if (code === 'Space') SOUNDS[snap(g)]?.();
          if (code === 'KeyN') SOUNDS[throwNugget(g)]?.();
          const d = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[code];
          if (d) setAim(g, g.aim.x + d[0], g.aim.y + d[1]);
        },
      }} />
  );
}

