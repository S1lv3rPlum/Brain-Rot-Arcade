// Brain Rot Drop (2023 merge-puzzle style): soft gradients, glossy round
// buddies, a big friendly jar.
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import { seeded } from '../duel/seed.js';
import { W, H, JAR, LINE_Y, DROP_Y, TIERS, newGame, step, drop, aim, buddies } from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';

function face(x, kind, r) {
  const s = r / 30;
  x.fillStyle = '#1b1622';
  if (kind === 'cool') {
    x.fillRect(-14 * s, -8 * s, 28 * s, 7 * s);
  } else if (kind === 'galaxy') {
    x.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) x.fillRect(Math.cos(i * 2) * r * 0.5, Math.sin(i * 3) * r * 0.5, 3, 3);
    x.fillStyle = '#1b1622';
  } else {
    x.fillStyle = '#fff';
    x.beginPath(); x.arc(-8 * s, -5 * s, 6 * s, 0, Math.PI * 2); x.arc(8 * s, -5 * s, 6 * s, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#1b1622';
    x.beginPath(); x.arc(-7 * s, -4 * s, 3 * s, 0, Math.PI * 2); x.arc(9 * s, -4 * s, 3 * s, 0, Math.PI * 2); x.fill();
  }
  x.strokeStyle = '#1b1622';
  x.lineWidth = Math.max(1.5, 2 * s);
  x.beginPath();
  if (kind === 'silly') { x.arc(0, 6 * s, 6 * s, 0, Math.PI); x.fillStyle = '#ff5c8a'; x.fill(); }
  else if (kind === 'mew') { x.moveTo(-8 * s, 9 * s); x.lineTo(8 * s, 9 * s); x.stroke(); }
  else if (kind !== 'dot') { x.arc(0, 4 * s, 7 * s, 0.2, Math.PI - 0.2); x.stroke(); }
}

function ball(x, tier, cx, cy, angle = 0) {
  const T = TIERS[tier];
  x.save();
  x.translate(cx, cy);
  x.rotate(angle);
  const g = x.createRadialGradient(-T.r * 0.35, -T.r * 0.35, T.r * 0.1, 0, 0, T.r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, T.color);
  g.addColorStop(1, T.color);
  x.fillStyle = g;
  x.beginPath(); x.arc(0, 0, T.r, 0, Math.PI * 2); x.fill();
  x.lineWidth = 3;
  x.strokeStyle = 'rgba(27,22,34,.55)';
  x.stroke();
  face(x, T.face, T.r);
  x.restore();
}

function draw(x, g) {
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#ffd6ec');
  bg.addColorStop(1, '#bfe9ff');
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  // jar
  x.fillStyle = 'rgba(255,255,255,.45)';
  x.beginPath(); x.roundRect(JAR.left - 8, JAR.top, JAR.right - JAR.left + 16, JAR.bottom - JAR.top + 10, [0, 0, 28, 28]); x.fill();
  x.strokeStyle = '#7a5cff'; x.lineWidth = 6;
  x.beginPath(); x.moveTo(JAR.left - 6, JAR.top); x.lineTo(JAR.left - 6, JAR.bottom - 18); x.quadraticCurveTo(JAR.left - 6, JAR.bottom + 6, JAR.left + 18, JAR.bottom + 6);
  x.lineTo(JAR.right - 18, JAR.bottom + 6); x.quadraticCurveTo(JAR.right + 6, JAR.bottom + 6, JAR.right + 6, JAR.bottom - 18); x.lineTo(JAR.right + 6, JAR.top); x.stroke();
  // danger line
  x.setLineDash([10, 8]);
  x.strokeStyle = g.danger > 0 ? `rgba(255,60,60,${0.5 + Math.sin(g.t * 20) * 0.4})` : 'rgba(122,92,255,.4)';
  x.lineWidth = 3;
  x.beginPath(); x.moveTo(JAR.left, LINE_Y); x.lineTo(JAR.right, LINE_Y); x.stroke();
  x.setLineDash([]);
  // aim guide and the buddy you're holding
  if (!g.over) {
    x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(g.x, DROP_Y); x.lineTo(g.x, JAR.bottom); x.stroke();
    if (g.cooldown <= 0) ball(x, g.current, g.x, DROP_Y);
  }
  for (const b of buddies(g)) ball(x, b.tier, b.position.x, b.position.y, b.angle);
  for (const p of g.pops) {
    const k = g.t - p.t;
    x.globalAlpha = 1 - k;
    text(x, `+${p.pts}`, p.x, p.y - 20 - k * 50, { size: 22 + p.tier * 2, color: '#fff', font: FONT });
    x.globalAlpha = 1;
  }
  // header
  x.fillStyle = 'rgba(255,255,255,.75)';
  x.beginPath(); x.roundRect(96, 22, 160, 64, 18); x.fill();
  text(x, String(g.score), 176, 66, { size: 30, color: '#1b1622', font: FONT });
  x.beginPath(); x.roundRect(W - 132, 22, 112, 96, 18); x.fill();
  text(x, 'NEXT', W - 76, 44, { size: 14, color: '#7a5cff', font: FONT });
  ball(x, g.next, W - 76, 82);
  if (g.t < 3 && !g.over) text(x, 'Drag to aim · let go to drop', W / 2, JAR.top + 60, { size: 20, color: '#7a5cff', font: FONT });
  if (g.over) {
    x.fillStyle = 'rgba(27,11,58,.8)'; x.fillRect(0, 340, W, 120);
    text(x, 'JAR FULL!', W / 2, 395, { size: 40, color: '#ffd23d', font: FONT });
    text(x, `Biggest: ${TIERS[g.best].name}`, W / 2, 435, { size: 20, color: '#fff', font: FONT });
  }
}

// seed + onProgress: race mode (same drops for both kids, score shared live)
export default function BrainRotDrop({ onEnd, seed, onProgress }) {
  return (
    <CanvasGame W={W} H={H} label="Brain Rot Drop" bg="#ffd6ec" endDelay={seed != null ? 300 : 2000}
      init={() => newGame(seed != null ? seeded(seed) : Math.random)}
      step={(g, dt) => { const ev = step(g, dt); if (onProgress && g.score !== g.sent) { g.sent = g.score; onProgress(g.score); } return ev; }}
      draw={draw}
      onEnd={onEnd}
      input={{
        down: (g, px) => aim(g, px),
        move: (g, px) => aim(g, px),
        up: (g) => { if (drop(g)) SOUNDS.tap(); },
        key: (g, code) => {
          if (code === 'ArrowLeft') aim(g, g.x - 24);
          if (code === 'ArrowRight') aim(g, g.x + 24);
          if (code === 'Space' || code === 'ArrowDown') { if (drop(g)) SOUNDS.tap(); }
        },
      }} />
  );
}
