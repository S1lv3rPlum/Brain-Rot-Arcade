// Wobble Run (2020 party royale style): candy pastels, foam obstacles,
// squishy jellybean racers, big bouncy round titles.
import { useMemo } from 'react';
import { CanvasGame, text } from '../kit.jsx';
import {
  W, H, LEFT, RIGHT, R, SY0, QUALIFY, ROUND_NAMES, JUMP_TIME, DOOR_WIDTH,
  newGame, step, tryJump, me, sweepEnds, pushReach, doorX, rollerY,
} from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';

function bean(x, b, sx, sy, t) {
  const lift = b.air > 0 ? Math.sin((b.air / JUMP_TIME) * Math.PI) * 26 : 0;
  // shadow
  x.fillStyle = 'rgba(0,0,0,.22)';
  x.beginPath(); x.ellipse(sx, sy + 8, R * (1 - lift / 80), R * 0.45, 0, 0, 7); x.fill();
  x.save();
  x.translate(sx, sy - 10 - lift);
  const wob = Math.sin(t * 18 + b.x) * (0.12 + b.wob * 0.5);
  x.rotate(b.finished ? Math.sin(t * 6) * 0.3 : wob);
  x.fillStyle = b.color;
  x.strokeStyle = '#1b1622'; x.lineWidth = 2.5;
  x.beginPath(); x.ellipse(0, 0, R * 0.85, R * 1.25, 0, 0, 7); x.fill(); x.stroke();
  // visor face
  x.fillStyle = '#fff';
  x.beginPath(); x.ellipse(0, -5, R * 0.65, R * 0.45, 0, 0, 7); x.fill();
  x.fillStyle = '#1b1622';
  const dizzy = b.stun > 0.2;
  if (dizzy) { x.font = '10px sans-serif'; x.textAlign = 'center'; x.fillText('✕ ✕', 0, -2); } else {
    x.beginPath(); x.arc(-4, -5, 2.5, 0, 7); x.arc(4, -5, 2.5, 0, 7); x.fill();
  }
  if (b.me) { x.fillStyle = '#ffd23d'; x.beginPath(); x.moveTo(-6, -R * 1.25 - 4); x.lineTo(0, -R * 1.25 - 12); x.lineTo(6, -R * 1.25 - 4); x.fill(); }
  x.restore();
}

function draw(x, g) {
  const you = me(g);
  const cam = Math.max(you.y, 0);
  const Y = (y) => SY0 - (y - cam);
  // sky and the soft sea around the course
  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#8fd8ff'); sky.addColorStop(1, '#ff9fe0');
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  // course floor stripes
  for (let k = Math.floor((cam - 300) / 80); k < (cam + 900) / 80; k++) {
    x.fillStyle = k % 2 ? '#ffe5f6' : '#fff4c8';
    x.fillRect(LEFT, Y((k + 1) * 80), RIGHT - LEFT, 80);
  }
  x.fillStyle = '#b06cff'; x.fillRect(LEFT - 10, 0, 10, H); x.fillRect(RIGHT, 0, 10, H);
  const { obs, len, checkpoints } = g.course;
  // start, checkpoints, finish
  x.fillStyle = '#3cd8a0'; x.fillRect(LEFT, Y(0) - 4, RIGHT - LEFT, 8);
  for (const c of checkpoints.slice(1)) { x.fillStyle = 'rgba(60,216,160,.35)'; x.fillRect(LEFT, Y(c) - 2, RIGHT - LEFT, 4); }
  for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#1b1622' : '#fff'; x.fillRect(LEFT + i * ((RIGHT - LEFT) / 18), Y(len) - 12 + j * 12, (RIGHT - LEFT) / 18, 12); }
  text(x, 'FINISH', W / 2, Y(len) - 26, { size: 26, color: '#1b1622', font: FONT });
  // floor things first (slime, holes), then standing things
  for (const o of obs) {
    if (o.type === 'slime') { x.fillStyle = '#7ce05a'; x.fillRect(LEFT, Y(o.y2), RIGHT - LEFT, o.y2 - o.y); x.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 10; i++) { x.beginPath(); x.arc(LEFT + 20 + i * 45, Y(o.y + ((i * 37) % 120) + 10), 6, 0, 7); x.fill(); } }
    if (o.type === 'holes') {
      x.fillStyle = '#3a2a8e'; x.fillRect(LEFT, Y(o.y2), RIGHT - LEFT, o.y2 - o.y);
      x.fillStyle = 'rgba(143,216,255,.4)'; for (let i = 0; i < 8; i++) x.fillRect(LEFT + ((i * 61 + g.t * 30) % (RIGHT - LEFT)), Y(o.y + 20 + (i % 3) * 25), 30, 3);
      for (const [a, c] of o.bridges) { x.fillStyle = '#ffb02e'; x.fillRect(a, Y(o.y2) - 4, c - a, o.y2 - o.y + 8); x.strokeStyle = '#8a5a10'; x.lineWidth = 2; x.strokeRect(a, Y(o.y2) - 4, c - a, o.y2 - o.y + 8); }
    }
  }
  const things = [];
  for (const o of obs) {
    if (o.type === 'sweep') things.push({ y: o.y, d: () => {
      const e = sweepEnds(o);
      x.lineCap = 'round';
      x.strokeStyle = '#1b1622'; x.lineWidth = 20; x.beginPath(); x.moveTo(e.ax, Y(e.ay) - 14); x.lineTo(e.bx, Y(e.by) - 14); x.stroke();
      x.strokeStyle = '#ff5c8a'; x.lineWidth = 15; x.stroke();
      x.fillStyle = '#5a7cff'; x.beginPath(); x.arc(o.cx, Y(o.y) - 8, 17, 0, 7); x.fill(); x.strokeStyle = '#1b1622'; x.lineWidth = 3; x.stroke();
    } });
    if (o.type === 'push') things.push({ y: o.y, d: () => {
      const reach = pushReach(o, g.t);
      const x0 = o.side < 0 ? LEFT : RIGHT - reach;
      x.fillStyle = '#ffffff'; x.fillRect(x0, Y(o.y) - 30, reach, 40);
      x.fillStyle = '#ff5c5c'; for (let s = 0; s < reach; s += 30) x.fillRect(x0 + s, Y(o.y) - 30, 15, 40);
      x.strokeStyle = '#1b1622'; x.lineWidth = 3; x.strokeRect(x0, Y(o.y) - 30, reach, 40);
    } });
    if (o.type === 'bump') things.push({ y: o.y, d: () => {
      const s = 1 + o.kick * 0.25;
      x.fillStyle = '#ffd23d'; x.strokeStyle = '#1b1622'; x.lineWidth = 3;
      x.beginPath(); x.ellipse(o.x, Y(o.y) - 6, o.r * s, o.r * s * 0.8, 0, 0, 7); x.fill(); x.stroke();
      text(x, '★', o.x, Y(o.y) + 2, { size: 22, color: '#ff7ad8', font: FONT });
    } });
    if (o.type === 'roll') for (const ball of o.balls) {
      const by = rollerY(o, ball);
      things.push({ y: by, d: () => {
        x.fillStyle = '#ff7ad8'; x.strokeStyle = '#1b1622'; x.lineWidth = 3;
        x.beginPath(); x.arc(ball.x, Y(by) - ball.r, ball.r, 0, 7); x.fill(); x.stroke();
        x.strokeStyle = '#fff'; x.beginPath(); x.arc(ball.x, Y(by) - ball.r, ball.r * 0.6, g.t * 6, g.t * 6 + 2); x.stroke();
      } });
    }
    if (o.type === 'doors') things.push({ y: o.y, d: () => {
      for (let i = 0; i < 5; i++) {
        const cx = doorX(i);
        if (o.open[i]) { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(cx - DOOR_WIDTH / 2 + 6, Y(o.y) - 6, DOOR_WIDTH - 12, 8); continue; }
        x.fillStyle = ['#5a7cff', '#ff7ad8', '#3cd8f0', '#ffb02e', '#b06cff'][i];
        x.fillRect(cx - DOOR_WIDTH / 2 + 4, Y(o.y) - 54, DOOR_WIDTH - 8, 60);
        x.strokeStyle = '#1b1622'; x.lineWidth = 3; x.strokeRect(cx - DOOR_WIDTH / 2 + 4, Y(o.y) - 54, DOOR_WIDTH - 8, 60);
        text(x, '?', cx, Y(o.y) - 14, { size: 26, font: FONT });
      }
      x.fillStyle = '#1b1622';
      for (let i = 0; i <= 5; i++) x.fillRect(LEFT + i * DOOR_WIDTH - 4, Y(o.y) - 62, 8, 68);
    } });
  }
  for (const b of g.beans) things.push({ y: b.y, d: () => bean(x, b, b.x, Y(b.y), g.t), b });
  things.sort((a, b) => b.y - a.y);
  for (const th of things) {
    const sy = Y(th.y);
    if (sy < -120 || sy > H + 80) continue;
    th.d();
    if (th.b && !th.b.me && sy > 0) text(x, th.b.name, th.b.x, sy - 44, { size: 11, color: 'rgba(27,22,34,.7)', font: FONT });
  }
  for (const f of g.fx) {
    if (f.type === 'burst') { x.fillStyle = `rgba(255,255,255,${f.t})`; for (let i = 0; i < 8; i++) { const a = i * 0.8; x.fillRect(f.x + Math.cos(a) * (1 - f.t) * 60, Y(f.y) - 30 + Math.sin(a) * (1 - f.t) * 40, 8, 8); } }
    if (f.type === 'fall') { x.fillStyle = f.color; x.globalAlpha = f.t; x.beginPath(); x.arc(f.x, Y(f.y), R * f.t, 0, 7); x.fill(); x.globalAlpha = 1; }
  }
  // HUD
  const q = QUALIFY[g.round];
  const live = g.beans.filter((b) => !b.finished).sort((a, b) => b.y - a.y);
  const place = you.finished ? you.place : g.finishers.length + live.indexOf(you) + 1;
  x.fillStyle = 'rgba(27,11,58,.8)'; x.beginPath(); x.roundRect(80, 14, W - 160, 56, 18); x.fill();
  text(x, g.round === 2 ? 'FINAL: first to the top wins!' : `Qualified ${g.finishers.filter((b) => b.place <= q).length} / ${q}`, W / 2, 38, { size: 18, font: FONT });
  text(x, `You: ${place}${['st', 'nd', 'rd'][place - 1] || 'th'}`, W / 2, 62, { size: 16, color: place <= q ? '#3cd8a0' : '#ffd23d', font: FONT });
  // progress strip
  x.fillStyle = 'rgba(27,11,58,.5)'; x.fillRect(W - 16, 100, 8, 400);
  for (const b of g.beans) { x.fillStyle = b.me ? '#ffd23d' : b.color; const py = 500 - Math.min(1, Math.max(0, b.y / len)) * 400; x.beginPath(); x.arc(W - 12, py, b.me ? 7 : 4, 0, 7); x.fill(); }
  if (g.phase === 'intro') {
    x.fillStyle = 'rgba(27,11,58,.75)'; x.fillRect(0, 230, W, 220);
    text(x, `ROUND ${g.round + 1}`, W / 2, 280, { size: 24, color: '#ffd23d', font: FONT });
    const s = 1 + Math.sin(g.t * 6) * 0.04;
    x.save(); x.translate(W / 2, 336); x.scale(s, s); text(x, ROUND_NAMES[g.round], 0, 0, { size: 44, font: FONT }); x.restore();
    text(x, g.round === 2 ? 'First one up wins the crown 👑' : `${g.beans.length} racers · top ${q} qualify`, W / 2, 380, { size: 20, font: FONT });
    text(x, g.phaseT > 1 ? String(Math.ceil(g.phaseT - 0.2)) : 'GO!', W / 2, 430, { size: 36, color: '#3cd8a0', font: FONT });
  }
  if (g.phase === 'after' || g.phase === 'done') {
    const r = g.results[g.results.length - 1];
    x.fillStyle = 'rgba(27,11,58,.8)'; x.fillRect(0, 260, W, 170);
    const title = g.round === 2 ? (r.place === 1 ? 'CROWN WIN! 👑' : `${r.place}${['st', 'nd', 'rd'][r.place - 1] || 'th'} in the final!`) : r.qualified ? 'QUALIFIED!' : 'ELIMINATED';
    text(x, title, W / 2, 330, { size: 46, color: r.qualified || g.round === 2 ? '#ffd23d' : '#ff5c8a', font: FONT });
    text(x, `+${r.pts} points`, W / 2, 380, { size: 22, font: FONT });
  }
}

export default function WobbleRun({ onEnd, look }) {
  const init = useMemo(() => () => newGame(Math.random, look), [look]);
  const hold = (dir) => ({ down: (g) => { g.steer = dir; g.target = null; }, up: (g) => { if (g.steer === dir) g.steer = 0; } });
  const jump = (g) => { if (g.phase === 'race' && tryJump(me(g))) g.jumped = true; };
  return (
    <CanvasGame W={W} H={H} init={init} draw={draw} onEnd={onEnd} bg="#8fd8ff" label="Wobble Run course" endDelay={1500}
      step={(g, dt) => { const ev = step(g, dt); if (g.jumped) { g.jumped = false; ev.push('hop'); } return ev; }}
      input={{
        down: (g, px) => { g.target = px; },
        move: (g, px) => { if (g.target != null) g.target = px; },
        up: (g) => { g.target = null; },
        key: (g, code) => {
          if (code === 'ArrowLeft') { g.steer = -1; g.target = null; }
          if (code === 'ArrowRight') { g.steer = 1; g.target = null; }
          if (code === 'Space' || code === 'ArrowUp') jump(g);
        },
        keyUp: (g, code) => {
          if (code === 'ArrowLeft' && g.steer === -1) g.steer = 0;
          if (code === 'ArrowRight' && g.steer === 1) g.steer = 0;
        },
      }}
      buttons={[
        { label: '◀', aria: 'Left', ...hold(-1) },
        { label: 'JUMP', aria: 'Jump', down: jump },
        { label: '▶', aria: 'Right', ...hold(1) },
      ]} />
  );
}
