// Ohio Survivors (2022 survivor-roguelite style): top-down grass field,
// swarms of cute critters, chunky XP gems, a level-up card pick.
import { CanvasGame, text, drawStageBanner } from '../kit.jsx';
import {
  W, H, WIN_TIME, BOSS_TIME, STAGES, WEAPONS, PASSIVES, ENEMIES, newGame, step, choose, orbitSpots, auraRadius,
} from './engine.js';

export const FONT = '"Lilita One", "Arial Black", sans-serif';
export const EMOJI = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
export const STICK = 60;
const CARD_Y = [250, 390, 530];
export const clock = (s) => { const v = Math.max(0, Math.floor(s)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
const hash = (i, j) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };

function critter(x, e, sx, sy, t) {
  const E = ENEMIES[e.type];
  const bob = Math.sin(t * 10 + e.id) * 2;
  x.fillStyle = e.flash > 0 ? '#ffffff' : E.color;
  x.strokeStyle = '#1b1622'; x.lineWidth = e.type === 'boss' ? 4 : 2.5;
  x.beginPath();
  if (e.type === 'bat') { x.ellipse(sx, sy + bob, E.r, E.r * 0.8, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(sx - E.r, sy + bob); x.lineTo(sx - E.r * 2, sy - 6 + bob * 2); x.lineTo(sx - E.r, sy + 6 + bob); x.moveTo(sx + E.r, sy + bob); x.lineTo(sx + E.r * 2, sy - 6 + bob * 2); x.lineTo(sx + E.r, sy + 6 + bob); x.fill(); x.stroke(); }
  else if (e.type === 'gnome') { x.moveTo(sx - E.r, sy + E.r + bob); x.lineTo(sx, sy - E.r * 1.6 + bob); x.lineTo(sx + E.r, sy + E.r + bob); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#ffd9b0'; x.beginPath(); x.arc(sx, sy + 4 + bob, E.r * 0.55, 0, 7); x.fill(); }
  else { x.arc(sx, sy + bob, E.r, 0, 7); x.fill(); x.stroke(); }
  // eyes
  const er = Math.max(2.5, E.r * 0.22);
  x.fillStyle = '#fff';
  x.beginPath(); x.arc(sx - E.r * 0.35, sy - E.r * 0.15 + bob, er, 0, 7); x.arc(sx + E.r * 0.35, sy - E.r * 0.15 + bob, er, 0, 7); x.fill();
  x.fillStyle = '#1b1622';
  x.beginPath(); x.arc(sx - E.r * 0.32, sy - E.r * 0.12 + bob, er * 0.5, 0, 7); x.arc(sx + E.r * 0.38, sy - E.r * 0.12 + bob, er * 0.5, 0, 7); x.fill();
  if (e.type === 'boss') {
    x.font = `40px ${EMOJI}`; x.textAlign = 'center'; x.fillText('👑', sx, sy - E.r - 8);
    x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(sx - 50, sy + E.r + 8, 100, 8);
    x.fillStyle = '#ff3ea5'; x.fillRect(sx - 50, sy + E.r + 8, 100 * Math.max(0, e.hp / e.max), 8);
  }
}

// A kid on the field. sx, sy: where on screen.
export function drawKid(x, sx, sy, k) {
  const { p, color, label, down, revive } = k;
  x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(sx, sy + 18, 18, 6, 0, 0, 7); x.fill();
  if (down) {
    // knocked down: lying flat with dizzy stars, and a ring that fills while a friend helps
    x.fillStyle = '#b9b2c9'; x.strokeStyle = '#1b1622'; x.lineWidth = 3;
    x.beginPath(); x.ellipse(sx, sy + 8, 21, 13, 0, 0, 7); x.fill(); x.stroke();
    x.font = `16px ${EMOJI}`; x.textAlign = 'center'; x.fillText('💫', sx, sy - 12);
    x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 6; x.beginPath(); x.arc(sx, sy + 6, 32, 0, 7); x.stroke();
    if (revive > 0) { x.strokeStyle = '#3cbf6a'; x.beginPath(); x.arc(sx, sy + 6, 32, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, revive / 2)); x.stroke(); }
  } else {
    const hurt = p.hurt > 0.2;
    x.fillStyle = hurt ? '#ffffff' : color || '#e0a043'; x.strokeStyle = '#1b1622'; x.lineWidth = 3;
    x.beginPath(); x.ellipse(sx, sy, 17, 20, 0, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(sx - 5 + p.face * 3, sy - 5, 5, 0, 7); x.arc(sx + 7 + p.face * 3, sy - 5, 5, 0, 7); x.fill();
    x.fillStyle = '#1b1622'; x.beginPath(); x.arc(sx - 4 + p.face * 4, sy - 4, 2.4, 0, 7); x.arc(sx + 8 + p.face * 4, sy - 4, 2.4, 0, 7); x.fill();
  }
  // health bar under them
  x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(sx - 26, sy + 26, 52, 7);
  x.fillStyle = p.hp / p.max > 0.35 ? '#3cbf6a' : '#ff5c5c'; x.fillRect(sx - 26, sy + 26, 52 * Math.max(0, p.hp / p.max), 7);
  if (label) text(x, label, sx, sy - 30, { size: 14, color: '#1b1622', font: FONT });
}

// The field, centered on cam. w: { t, puddles, gems, snacks, enemies, pops,
// shots, zaps, kids: [{ p, color, label, down, revive, aura, orbit }] }
export function drawField(x, w, cam) {
  const ox = W / 2 - cam.x; const oy = H / 2 - cam.y;
  // grass
  const T = 64;
  const i0 = Math.floor(-ox / T) - 1; const j0 = Math.floor(-oy / T) - 1;
  for (let i = i0; i < i0 + W / T + 3; i++) for (let j = j0; j < j0 + H / T + 3; j++) {
    x.fillStyle = (i + j) % 2 ? '#8fd36a' : '#86cb60';
    x.fillRect(ox + i * T, oy + j * T, T, T);
    const r = hash(i, j);
    if (r < 0.12) { x.font = `20px ${EMOJI}`; x.textAlign = 'center'; x.fillText(r < 0.04 ? '🌼' : r < 0.08 ? '🍄' : '🌱', ox + i * T + 32, oy + j * T + 40); }
  }
  for (const pd of w.puddles) { x.fillStyle = `rgba(230,70,40,${Math.min(0.5, pd.life)})`; x.beginPath(); x.ellipse(pd.x + ox, pd.y + oy, pd.r, pd.r * 0.7, 0, 0, 7); x.fill(); }
  for (const k of w.kids) {
    if (!k.aura || k.down) continue;
    x.fillStyle = 'rgba(255,240,120,.18)'; x.strokeStyle = 'rgba(255,230,80,.6)'; x.lineWidth = 3;
    x.beginPath(); x.arc(k.p.x + ox, k.p.y + oy, k.aura + Math.sin(w.t * 6) * 3, 0, 7); x.fill(); x.stroke();
  }
  for (const gm of w.gems) {
    const sx = gm.x + ox; const sy = gm.y + oy;
    if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
    const s = gm.v >= 8 ? 9 : gm.v >= 3 ? 7 : 5;
    x.fillStyle = gm.v >= 8 ? '#ff5c8a' : gm.v >= 3 ? '#3cd8a0' : '#3cb4ff';
    x.beginPath(); x.moveTo(sx, sy - s); x.lineTo(sx + s * 0.7, sy); x.lineTo(sx, sy + s); x.lineTo(sx - s * 0.7, sy); x.closePath(); x.fill();
  }
  x.font = `24px ${EMOJI}`; x.textAlign = 'center';
  for (const sn of w.snacks) x.fillText('🍗', sn.x + ox, sn.y + oy + 8);
  for (const e of w.enemies) {
    const sx = e.x + ox; const sy = e.y + oy;
    if (sx < -60 || sy < -60 || sx > W + 60 || sy > H + 60) continue;
    critter(x, e, sx, sy, w.t);
  }
  for (const q of w.pops) { x.strokeStyle = q.color; x.lineWidth = 3; x.globalAlpha = Math.max(0, q.t / 0.35); x.beginPath(); x.arc(q.x + ox, q.y + oy, q.r + (0.35 - q.t) * 60, 0, 7); x.stroke(); x.globalAlpha = 1; }
  // fries
  for (const s of w.shots) {
    x.save(); x.translate(s.x + ox, s.y + oy); x.rotate(Math.atan2(s.vy, s.vx));
    x.fillStyle = '#ffd34d'; x.strokeStyle = '#8a5a00'; x.lineWidth = 1.5; x.fillRect(-9, -3, 18, 6); x.strokeRect(-9, -3, 18, 6);
    x.restore();
  }
  for (const z of w.zaps) {
    x.strokeStyle = '#fff36b'; x.lineWidth = 4; x.beginPath(); x.moveTo(z.x1 + ox, z.y1 + oy);
    for (let k = 1; k < 5; k++) x.lineTo(z.x1 + (z.x2 - z.x1) * (k / 5) + ox + (Math.random() - 0.5) * 18, z.y1 + (z.y2 - z.y1) * (k / 5) + oy + (Math.random() - 0.5) * 18);
    x.lineTo(z.x2 + ox, z.y2 + oy); x.stroke();
  }
  for (const k of w.kids) {
    drawKid(x, k.p.x + ox, k.p.y + oy, k);
    if (k.down) continue;
    x.font = `22px ${EMOJI}`; x.textAlign = 'center';
    for (const o of k.orbit || []) x.fillText('🍗', o.x + ox, o.y + oy + 8);
  }
}

// Top bar: xp, level, time, critters
export function drawHud(x, g) {
  x.fillStyle = 'rgba(27,22,34,.75)'; x.fillRect(0, 0, W, 64);
  x.fillStyle = '#2a2140'; x.fillRect(104, 10, W - 120, 14);
  x.fillStyle = '#3cb4ff'; x.fillRect(104, 10, (W - 120) * Math.min(1, g.xp / g.need), 14);
  text(x, `LV ${g.level}`, 104, 50, { size: 20, color: '#fff', align: 'left', font: FONT });
  text(x, g.t >= BOSS_TIME ? `BOSS! ${clock(WIN_TIME - g.t)}` : clock(g.t), W / 2 + 30, 50, { size: 22, color: g.t >= BOSS_TIME ? '#ff8ac8' : '#fff', font: FONT });
  text(x, `💀 ${g.kills}`, W - 16, 50, { size: 20, color: '#fff', align: 'right', font: FONT });
}

export function drawWeapons(x, weapons) {
  x.font = `22px ${EMOJI}`; x.textAlign = 'left';
  weapons.forEach((w, i) => { x.fillText(WEAPONS[w.id].emoji, 12 + i * 34, H - 20); text(x, String(w.lv), 34 + i * 34, H - 12, { size: 12, color: '#fff', font: FONT }); });
}

export function drawStick(x, stick, move) {
  if (!stick) return;
  x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.beginPath(); x.arc(stick.x0, stick.y0, STICK, 0, 7); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(stick.x0 + move.x * STICK, stick.y0 + move.y * STICK, 24, 0, 7); x.fill();
}

export function drawCards(x, choices, sub = 'Pick one') {
  x.fillStyle = 'rgba(27,11,58,.82)'; x.fillRect(0, 0, W, H);
  text(x, 'LEVEL UP!', W / 2, 190, { size: 48, color: '#ffd23d', font: FONT });
  text(x, sub, W / 2, 224, { size: 20, color: '#fff', font: FONT });
  choices.forEach((c, i) => {
    const y = CARD_Y[i];
    const info = c.kind === 'weapon' ? WEAPONS[c.id] : c.kind === 'passive' ? PASSIVES[c.id] : { name: 'Snack Pack', emoji: '🍔', about: 'Heal 40 health' };
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(30, y, W - 60, 120, 20); x.fill();
    x.strokeStyle = c.kind === 'weapon' ? '#ffb02e' : '#3cb4ff'; x.lineWidth = 5; x.stroke();
    x.font = `52px ${EMOJI}`; x.textAlign = 'center'; x.fillText(info.emoji, 90, y + 80);
    text(x, info.name, 140, y + 48, { size: 26, color: '#1b1622', align: 'left', font: FONT });
    text(x, c.lv === 1 && c.kind === 'weapon' ? 'NEW!' : c.kind === 'heal' ? '' : `Lv ${c.lv}`, W - 50, y + 48, { size: 20, color: c.lv === 1 ? '#ff5c8a' : '#8a6cff', align: 'right', font: FONT });
    text(x, info.about, 140, y + 84, { size: 16, color: '#4a3a6a', align: 'left', font: FONT });
  });
}
export const cardAt = (px, py) => CARD_Y.findIndex((y) => py >= y && py <= y + 120 && px >= 30 && px <= W - 30);

function draw(x, g, look) {
  const p = g.p;
  drawField(x, { ...g, kids: [{ p, color: look?.color, aura: auraRadius(g), orbit: orbitSpots(g) }] }, p);
  drawHud(x, g);
  drawWeapons(x, g.weapons);
  drawStick(x, g.stick, g.move);
  if (g.t < 4 && !g.stick) text(x, 'Drag anywhere to walk!', W / 2, H - 140, { size: 26, color: '#1b1622', font: FONT });
  drawStageBanner(x, g, STAGES, W, H / 2 - 150);
  if (g.phase === 'pick') drawCards(x, g.choices);
  if (g.over) {
    x.fillStyle = 'rgba(27,11,58,.82)'; x.fillRect(0, H / 2 - 90, W, 170);
    text(x, g.won ? (g.bossDown ? 'BOSS DOWN! W' : 'YOU SURVIVED OHIO!') : 'OHIO GOT YOU!', W / 2, H / 2 - 20, { size: 38, color: g.won ? '#ffd23d' : '#ff8a8a', font: FONT });
    text(x, `${clock(g.t)} · Level ${g.level} · ${g.kills} critters`, W / 2, H / 2 + 26, { size: 20, color: '#fff', font: FONT });
  }
}

const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
const keyMove = (g) => {
  let mx = 0; let my = 0;
  for (const k of g.keys || []) { mx += KEYS[k][0]; my += KEYS[k][1]; }
  g.move = { x: mx, y: my };
};

export default function OhioSurvivors({ onEnd, look }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={(c, g) => draw(c, g, look)} onEnd={onEnd} bg="#86cb60" label="Ohio Survivors" endDelay={2200}
      input={{
        down: (g, px, py) => {
          if (g.phase === 'pick') { g.pickDown = true; return; }
          g.stick = { x0: px, y0: py };
        },
        move: (g, px, py) => {
          if (!g.stick || g.phase !== 'play') return;
          let dx = (px - g.stick.x0) / STICK; let dy = (py - g.stick.y0) / STICK;
          const l = Math.hypot(dx, dy);
          if (l > 1) { dx /= l; dy /= l; }
          g.move = { x: dx, y: dy };
        },
        up: (g, px, py) => {
          g.stick = null;
          if (g.phase === 'play') g.move = { x: 0, y: 0 };
          // pick a card only with a fresh tap (not when letting go of the walk stick)
          if (g.phase === 'pick' && g.pickDown) {
            const i = cardAt(px, py);
            if (i >= 0 && choose(g, i)) g.move = { x: 0, y: 0 };
          }
          g.pickDown = false;
        },
        key: (g, code) => {
          if (g.phase === 'pick' && ['Digit1', 'Digit2', 'Digit3'].includes(code)) { choose(g, Number(code.slice(-1)) - 1); return; }
          if (!KEYS[code]) return;
          g.keys = [...new Set([...(g.keys || []), code])];
          keyMove(g);
        },
        keyUp: (g, code) => { g.keys = (g.keys || []).filter((k) => k !== code); keyMove(g); },
      }} />
  );
}
