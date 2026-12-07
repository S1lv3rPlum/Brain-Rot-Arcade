// Cat Burglar (Game Boy Color style): night rooftops in a small, bright
// palette, chunky sprites, and a scrolling view.
import { CanvasGame, text, sprite, SOUNDS, withBeat } from '../kit.jsx';
import { T, LEVELS, WHIP_T, WHIP_REACH, newGame, step, jump, whip } from './engine.js';

const W = 480;
const H = 800;
const VIEW_H = 14 * T; // the level is 14 rows tall
const TOP = 70;
const F = '"Press Start 2P", monospace';
const P = { sky: '#1b1b4a', sky2: '#2e2e7a', moon: '#f8f0a0', brick: '#8a3a4a', brick2: '#5a2a3a', ledge: '#c8a26a', spike: '#c0c0d0', gem: '#4fe0ff', yarn: '#ff7ad8', dog: '#a5683a', light: 'rgba(255,250,160,.35)', exit: '#ffe14d' };

const CAT = [
  '.k......k.',
  '.kk....kk.',
  '.kkkkkkkk.',
  'kkmmmmmmkk',
  'kmewkkewmk',
  'kkkkkkkkkk',
  '.kkknnkkk.',
  '..kkkkkk..',
  '.kkkkkkkk.',
  '.kk.kk.kk.',
];
const DOG = [
  '..........dd',
  '.........dddd',
  'd.......ddbdd',
  'dd...dddddddd',
  '.dddddddddd..',
  '.dddddddddd..',
  '.dd.dd..dd.dd',
  '.dd.dd..dd.dd',
];

function draw(x, g) {
  const L = LEVELS[g.level];
  const c = g.cat;
  const levelW = g.cols * T;
  const camX = Math.max(0, Math.min(levelW - W, c.x + c.w / 2 - W / 2));
  // night sky with a big moon
  x.fillStyle = P.sky;
  x.fillRect(0, 0, W, H);
  x.fillStyle = P.sky2;
  for (let i = 0; i < 30; i++) x.fillRect((i * 83 - camX * 0.2) % W + (i * 83 - camX * 0.2 < 0 ? W : 0), TOP + ((i * 47) % 200), 3, 3);
  x.fillStyle = P.moon;
  x.beginPath(); x.arc(380 - camX * 0.05, TOP + 70, 40, 0, Math.PI * 2); x.fill();
  // city skyline far away
  x.fillStyle = '#26265e';
  for (let i = 0; i < 12; i++) { const bx = (i * 70 - camX * 0.35) % (W + 70); x.fillRect(bx < -70 ? bx + W + 70 : bx, TOP + 200 + ((i * 37) % 90), 56, 300); }
  x.save();
  x.translate(-Math.round(camX), TOP);
  // tiles
  const c0 = Math.max(0, Math.floor(camX / T) - 1);
  const c1 = Math.min(g.cols, c0 + Math.ceil(W / T) + 2);
  for (let ty = 0; ty < g.rows; ty++) for (let tx = c0; tx < c1; tx++) {
    const ch = g.map[ty][tx];
    const px = tx * T;
    const py = ty * T;
    if (ch === '#') {
      x.fillStyle = P.brick; x.fillRect(px, py, T, T);
      x.fillStyle = P.brick2; x.fillRect(px, py + 14, T, 3); x.fillRect(px + ((ty % 2) ? 8 : 22), py, 3, 14); x.fillRect(px + ((ty % 2) ? 22 : 8), py + 17, 3, 15);
    } else if (ch === '=') {
      x.fillStyle = P.ledge; x.fillRect(px, py, T, 12); x.fillStyle = '#8a6a3a'; x.fillRect(px, py + 10, T, 4);
    } else if (ch === '^') {
      x.fillStyle = P.spike;
      for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(px + i * 8, py + T); x.lineTo(px + i * 8 + 4, py + 10); x.lineTo(px + i * 8 + 8, py + T); x.fill(); }
    }
  }
  // searchlights
  for (const l of g.lights) {
    x.fillStyle = P.light;
    x.beginPath();
    x.moveTo(l.x, l.y);
    const len = 9 * T;
    x.lineTo(l.x + Math.sin(l.a - 0.14) * len, l.y + Math.cos(l.a - 0.14) * len);
    x.lineTo(l.x + Math.sin(l.a + 0.14) * len, l.y + Math.cos(l.a + 0.14) * len);
    x.fill();
    x.fillStyle = '#ddd'; x.fillRect(l.x - 8, l.y - 6, 16, 10);
  }
  // items
  for (const it of g.items) {
    if (it.got) continue;
    const bob = Math.sin(g.t * 4 + it.x) * 3;
    if (it.kind === 'gem') { x.fillStyle = P.gem; x.beginPath(); x.moveTo(it.x, it.y - 10 + bob); x.lineTo(it.x + 9, it.y + bob); x.lineTo(it.x, it.y + 11 + bob); x.lineTo(it.x - 9, it.y + bob); x.fill(); }
    else { x.fillStyle = P.yarn; x.beginPath(); x.arc(it.x, it.y + bob, 7, 0, Math.PI * 2); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(it.x, it.y + bob, 4, 0.5, 2.5); x.stroke(); }
  }
  // exit window
  if (g.exit) {
    const open = !g.boss || !g.boss.alive;
    x.fillStyle = open ? P.exit : '#555';
    x.fillRect(g.exit.x + 4, g.exit.y, T - 8, T);
    x.fillStyle = P.sky; x.fillRect(g.exit.x + 15, g.exit.y, 2, T); x.fillRect(g.exit.x + 4, g.exit.y + 14, T - 8, 2);
  }
  // dogs
  for (const d of g.dogs) if (d.alive) sprite(x, DOG, d.x, d.y, { d: P.dog, b: '#000' }, 2.4);
  if (g.boss?.alive) {
    const b = g.boss;
    if (!(b.hurt > 0 && Math.floor(g.t * 12) % 2)) sprite(x, DOG, b.x, b.y, { d: '#7a4a24', b: '#ff2a2a' }, 4.4);
    for (let i = 0; i < 3; i++) { x.fillStyle = i < b.hp ? '#ff5c5c' : '#444'; x.fillRect(b.x + i * 18, b.y - 14, 14, 8); }
  }
  // the cat (flipped when facing left), with tail whip
  if (!(g.hurt > 0 && Math.floor(g.t * 12) % 2)) {
    x.save();
    x.translate(c.x + c.w / 2, c.y);
    x.scale(c.face, 1);
    sprite(x, CAT, -13, 0, { k: '#4a4a80', m: '#7a5cff', e: '#fff', w: '#4fe0ff', n: '#ff7ad8' }, 2.6);
    if (c.whip > 0) {
      x.strokeStyle = '#7a5cff'; x.lineWidth = 5; x.lineCap = 'round';
      const k = 1 - c.whip / WHIP_T;
      x.beginPath(); x.moveTo(6, 16); x.quadraticCurveTo(20, 2, 6 + WHIP_REACH * Math.min(1, k * 2), 14); x.stroke();
    }
    x.restore();
  }
  for (const p of g.pops) text(x, p.text, p.x, p.y - 10 - (g.t - p.t) * 50, { size: 10, color: '#fff', font: F });
  x.restore();
  // HUD
  x.fillStyle = '#0d0d2a';
  x.fillRect(0, 0, W, TOP);
  text(x, `${g.score}`, 14, 44, { size: 18, color: P.gem, align: 'left', font: F });
  text(x, '♥'.repeat(Math.max(0, g.lives)), W - 14, 46, { size: 24, color: P.yarn, align: 'right', font: 'sans-serif' });
  x.fillStyle = '#0d0d2a';
  x.fillRect(0, TOP + VIEW_H, W, H - TOP - VIEW_H);
  text(x, L.name.toUpperCase(), W / 2, TOP + VIEW_H + 34, { size: 12, color: '#8888cc', font: F });
  if (g.banner > 0) {
    x.fillStyle = 'rgba(13,13,42,.85)'; x.fillRect(0, TOP + 140, W, 110);
    text(x, `LEVEL ${g.level + 1}`, W / 2, TOP + 190, { size: 22, color: P.exit, font: F });
    text(x, L.name.toUpperCase(), W / 2, TOP + 224, { size: 12, color: '#fff', font: F });
  }
  if (g.clear > 0) text(x, 'PURR-FECT!', W / 2, TOP + 200, { size: 22, color: P.exit, font: F });
  if (g.t < 5 && g.level === 0) text(x, 'HOLD ▲ ON A WALL TO CLIMB', W / 2, TOP + VIEW_H + 64, { size: 10, color: '#fff', font: F });
  if (g.over) {
    x.fillStyle = 'rgba(13,13,42,.9)'; x.fillRect(0, TOP + 150, W, 100);
    text(x, g.won ? 'MASTER THIEF!' : 'CAUGHT!', W / 2, TOP + 210, { size: 22, color: P.exit, font: F });
  }
}

const hold = (k) => ({ down: (g) => { g.keys[k] = true; }, up: (g) => { g.keys[k] = false; } });

export default function CatBurglar({ onEnd, level = 0, onBeat }) {
  const doJump = (g) => jump(g);
  const doWhip = (g) => { const s = whip(g); if (s) SOUNDS[s]?.(); };
  return (
    <CanvasGame W={W} H={H} init={() => newGame(level)} step={withBeat(step, level, onBeat)} draw={draw} onEnd={onEnd} bg="#0d0d2a" pixel label="Cat Burglar" endDelay={1800}
      input={{
        key: (g, code) => {
          if (code === 'ArrowLeft') g.keys.left = true;
          if (code === 'ArrowRight') g.keys.right = true;
          if (code === 'ArrowUp') g.keys.up = true;
          if (code === 'Space') doJump(g);
          if (code === 'KeyX' || code === 'KeyZ') doWhip(g);
        },
        keyUp: (g, code) => {
          if (code === 'ArrowLeft') g.keys.left = false;
          if (code === 'ArrowRight') g.keys.right = false;
          if (code === 'ArrowUp') g.keys.up = false;
        },
      }}
      buttons={[
        { label: '◀', aria: 'Left', ...hold('left') },
        { label: '▶', aria: 'Right', ...hold('right') },
        { label: '▲', aria: 'Climb', ...hold('up') },
        { label: 'JUMP', aria: 'Jump', down: doJump },
        { label: 'WHIP', aria: 'Tail whip', down: doWhip },
      ]} />
  );
}
