// 1980s neon vector style: glowing outlines on black, no fills.
import { CanvasGame, text, drawStageBanner } from '../kit.jsx';
import { W, H, PLAYER_Y, PLAYER_R, STAGES, LASER_W, newGame, step } from './engine.js';

const F = '"Press Start 2P", monospace';
const NEON = { duck: '#ffe14d', sneaker: '#ff4fd8', pizza: '#ff9f2a', coin: '#3cff6a', me: '#00e5ff' };

function glow(x, color, fn) {
  x.save();
  x.strokeStyle = color;
  x.shadowColor = color;
  x.shadowBlur = 12;
  x.lineWidth = 3;
  x.beginPath();
  fn();
  x.stroke();
  x.restore();
}

function thing(x, o) {
  x.save();
  x.translate(o.x, o.y);
  x.rotate(Math.sin(o.spin) * 0.4);
  if (o.giant) x.scale(1.8, 1.8);
  const c = NEON[o.kind];
  if (o.kind === 'duck') {
    glow(x, c, () => {
      x.ellipse(0, 6, 22, 14, 0, 0, Math.PI * 2);
      x.moveTo(20, -6); x.arc(10, -10, 10, 0, Math.PI * 2);
      x.moveTo(20, -10); x.lineTo(30, -7); x.lineTo(20, -4);
    });
  } else if (o.kind === 'sneaker') {
    glow(x, c, () => {
      x.moveTo(-24, 10); x.lineTo(-24, -8); x.lineTo(-6, -14); x.lineTo(4, -2); x.lineTo(24, 2); x.lineTo(24, 10); x.closePath();
      x.moveTo(-24, 14); x.lineTo(24, 14);
      x.moveTo(-10, -8); x.lineTo(-4, -2); x.moveTo(-14, -6); x.lineTo(-8, 0);
    });
  } else if (o.kind === 'pizza') {
    glow(x, c, () => {
      x.moveTo(-22, -16); x.lineTo(22, -16); x.lineTo(0, 22); x.closePath();
      x.moveTo(-6, -6); x.arc(-8, -6, 4, 0, Math.PI * 2);
      x.moveTo(10, -4); x.arc(6, -4, 4, 0, Math.PI * 2);
    });
  } else {
    glow(x, c, () => { x.arc(0, 0, 16, 0, Math.PI * 2); });
    text(x, 'W', 0, 7, { size: 16, color: c, font: F });
  }
  x.restore();
}

function draw(x, g) {
  x.fillStyle = '#05010f';
  x.fillRect(0, 0, W, H);
  // perspective grid floor
  const st = STAGES[g.stage || 0];
  x.strokeStyle = `rgba(${st.grid},.2)`;
  x.lineWidth = 1;
  for (let i = -8; i <= 8; i++) { x.beginPath(); x.moveTo(W / 2 + i * 20, 560); x.lineTo(W / 2 + i * 90, H); x.stroke(); }
  for (let j = 0; j < 6; j++) { const y = 560 + ((j * 40 + g.t * 60) % 200); x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
  for (const l of g.lasers || []) {
    if (l.t < 1.2) { if (Math.floor(l.t * 10) % 2) { x.fillStyle = 'rgba(60,255,106,.18)'; x.fillRect(l.x - LASER_W / 2, 0, LASER_W, H); } }
    else { x.save(); x.shadowColor = '#3cff6a'; x.shadowBlur = 30; x.fillStyle = 'rgba(160,255,180,.85)'; x.fillRect(l.x - LASER_W / 2 + 10, 0, LASER_W - 20, H); x.restore(); }
  }
  for (const o of g.things) thing(x, o);
  // player: a neon nugget ship
  if (!(g.hurt > 0 && Math.floor(g.t * 12) % 2)) {
    glow(x, NEON.me, () => {
      x.moveTo(g.x, PLAYER_Y - PLAYER_R);
      x.lineTo(g.x + PLAYER_R, PLAYER_Y + PLAYER_R * 0.8);
      x.lineTo(g.x, PLAYER_Y + PLAYER_R * 0.4);
      x.lineTo(g.x - PLAYER_R, PLAYER_Y + PLAYER_R * 0.8);
      x.closePath();
    });
  }
  if (g.shield) glow(x, NEON.coin, () => x.arc(g.x, PLAYER_Y, PLAYER_R + 10, 0, Math.PI * 2));
  for (const p of g.pops) text(x, p.text, p.x, p.y - (g.t - p.t) * 50, { size: 10, color: NEON.coin, font: F });
  text(x, `${Math.floor(g.score)}`, 96, 36, { size: 18, color: NEON.me, align: 'left', font: F });
  text(x, '♥'.repeat(Math.max(0, g.hearts)), W - 16, 38, { size: 22, color: '#ff4fd8', align: 'right', font: 'sans-serif' });
  if (g.t < 2.5) {
    text(x, 'OHIO DODGE', W / 2, 260, { size: 22, color: NEON.duck, font: F });
    text(x, 'DRAG TO DODGE', W / 2, 300, { size: 12, color: '#fff', font: F });
    text(x, 'GRAB W FOR A SHIELD', W / 2, 326, { size: 12, color: NEON.coin, font: F });
  }
  drawStageBanner(x, g, STAGES, W, 240, F, true);
  if (g.over) {
    text(x, 'ONLY IN OHIO', W / 2, H / 2, { size: 22, color: NEON.duck, font: F });
  }
}

const KEYS = { ArrowLeft: -1, ArrowRight: 1, KeyA: -1, KeyD: 1 };

export default function OhioDodge({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg="#05010f" label="Ohio Dodge"
      input={{
        down: (g, px) => { g.target = px; },
        move: (g, px) => { g.target = px; },
        key: (g, code) => { if (KEYS[code]) g.keys = KEYS[code]; },
        keyUp: (g, code) => { if (KEYS[code] === g.keys) g.keys = 0; },
      }} />
  );
}
