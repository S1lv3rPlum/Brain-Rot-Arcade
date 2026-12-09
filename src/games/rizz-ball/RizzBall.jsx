// Rizz Ball (2021 mobile car-soccer style): neon arena, glowing goals,
// boost trails, a big scoreboard.
import { useMemo } from 'react';
import { CanvasGame, withBeat, text } from '../kit.jsx';
import {
  W, H, FLOOR, CEIL, GOAL_TOP, GOAL_D, BALL_R, CAR_W, CAR_H, newGame, step,
} from './engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
const BLUE = '#3cb4ff';
const ORANGE = '#ff8a3d';

export function drawCar(x, c, t) {
  x.save();
  x.translate(c.x, c.y);
  if (c.flipT > 0) x.rotate(c.flipDir * (1 - c.flipT / 0.45) * Math.PI * 2);
  x.scale(c.facing, 1);
  if (c.boosting) {
    for (let i = 0; i < 5; i++) {
      x.fillStyle = `rgba(255,${180 - i * 30},60,${0.8 - i * 0.15})`;
      x.beginPath(); x.arc(-CAR_W / 2 - 8 - i * 9 + Math.sin(t * 40 + i) * 2, 2, 8 - i, 0, 7); x.fill();
    }
  }
  x.strokeStyle = '#0b0b1e'; x.lineWidth = 3; x.lineJoin = 'round';
  // body
  x.fillStyle = c.color;
  x.beginPath();
  x.moveTo(-CAR_W / 2, CAR_H / 2 - 6);
  x.lineTo(-CAR_W / 2, -CAR_H / 2 + 4);
  x.lineTo(-CAR_W / 2 + 18, -CAR_H / 2 - 2);
  x.lineTo(CAR_W / 2 - 22, -CAR_H / 2 - 12);
  x.lineTo(CAR_W / 2, -2);
  x.lineTo(CAR_W / 2, CAR_H / 2 - 6);
  x.closePath(); x.fill(); x.stroke();
  // window
  x.fillStyle = '#bfe9ff';
  x.beginPath(); x.moveTo(-4, -CAR_H / 2 - 2); x.lineTo(CAR_W / 2 - 24, -CAR_H / 2 - 9); x.lineTo(CAR_W / 2 - 10, -4); x.lineTo(-4, -4); x.closePath(); x.fill(); x.stroke();
  // wheels
  x.fillStyle = '#1b1622';
  for (const wx of [-CAR_W / 2 + 14, CAR_W / 2 - 14]) { x.beginPath(); x.arc(wx, CAR_H / 2 - 4, 9, 0, 7); x.fill(); x.fillStyle = '#888'; x.beginPath(); x.arc(wx, CAR_H / 2 - 4, 3.5, 0, 7); x.fill(); x.fillStyle = '#1b1622'; }
  x.restore();
}

export function drawArena(x, t) {
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#120a3a'); bg.addColorStop(1, '#2a0f4e');
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  // crowd dots
  for (let i = 0; i < 60; i++) { x.fillStyle = ['#ff7ad8', '#3cb4ff', '#ffd23d', '#ff8a3d'][i % 4]; x.globalAlpha = 0.35 + 0.25 * Math.sin(t * 4 + i); x.beginPath(); x.arc((i * 37) % W, 112 - ((i * 13) % 30), 4, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  x.fillStyle = '#1d1460'; x.fillRect(0, CEIL, W, FLOOR - CEIL);
  x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 2;
  for (let gx = 0; gx < W; gx += 45) { x.beginPath(); x.moveTo(gx, CEIL); x.lineTo(gx, FLOOR); x.stroke(); }
  x.strokeStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(W / 2, CEIL); x.lineTo(W / 2, FLOOR); x.stroke();
  x.beginPath(); x.arc(W / 2, FLOOR, 70, Math.PI, 0); x.stroke();
  // goals: left is yours to defend (blue), right is where you score (orange)
  for (const [side, col] of [[-1, BLUE], [1, ORANGE]]) {
    const gx = side < 0 ? 0 : W - GOAL_D;
    x.fillStyle = col + '44'; x.fillRect(gx, GOAL_TOP, GOAL_D, FLOOR - GOAL_TOP);
    x.strokeStyle = col; x.lineWidth = 2;
    for (let ny = GOAL_TOP; ny < FLOOR; ny += 12) { x.beginPath(); x.moveTo(gx, ny); x.lineTo(gx + GOAL_D, ny); x.stroke(); }
    x.lineWidth = 6; x.shadowColor = col; x.shadowBlur = 14;
    x.beginPath(); x.moveTo(side < 0 ? GOAL_D : W - GOAL_D, CEIL); x.lineTo(side < 0 ? GOAL_D : W - GOAL_D, GOAL_TOP); x.lineTo(side < 0 ? 0 : W, GOAL_TOP); x.stroke();
    x.shadowBlur = 0;
  }
  x.fillStyle = '#3cbf8a'; x.fillRect(0, FLOOR, W, 8);
  x.fillStyle = '#0b0b1e'; x.fillRect(0, FLOOR + 8, W, H - FLOOR - 8);
}

export function drawBall(x, b) {
  x.fillStyle = 'rgba(0,0,0,.3)';
  x.beginPath(); x.ellipse(b.x, FLOOR - 2, BALL_R * Math.max(0.3, 1 - (FLOOR - b.y) / 500), 4, 0, 0, 7); x.fill();
  x.save(); x.translate(b.x, b.y); x.rotate(b.spin);
  x.fillStyle = '#f4f2f8'; x.strokeStyle = '#0b0b1e'; x.lineWidth = 3;
  x.beginPath(); x.arc(0, 0, BALL_R, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#ff7ad8'; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill();
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; x.beginPath(); x.arc(Math.cos(a) * 15, Math.sin(a) * 15, 4, 0, 7); x.fill(); }
  x.restore();
}

function draw(x, g) {
  drawArena(x, g.t);
  drawCar(x, g.you, g.t);
  drawCar(x, g.bot, g.t);
  text(x, 'YOU', g.you.x, g.you.y - 30, { size: 13, color: BLUE, font: FONT });
  drawBall(x, g.ball);
  // scoreboard
  x.fillStyle = 'rgba(11,11,30,.9)'; x.beginPath(); x.roundRect(W / 2 - 150, 14, 300, 70, 18); x.fill();
  x.fillStyle = BLUE; x.beginPath(); x.roundRect(W / 2 - 140, 22, 70, 54, 12); x.fill();
  x.fillStyle = ORANGE; x.beginPath(); x.roundRect(W / 2 + 70, 22, 70, 54, 12); x.fill();
  text(x, String(g.goals.you), W / 2 - 105, 64, { size: 38, font: FONT });
  text(x, String(g.goals.bot), W / 2 + 105, 64, { size: 38, font: FONT });
  const secs = Math.ceil(g.clock);
  text(x, g.ot ? `+${Math.floor(g.otT)}` : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, W / 2, 56, { size: 26, color: g.ot ? '#ffd23d' : '#fff', font: FONT });
  text(x, g.ot ? 'GOLDEN GOAL' : `vs ${g.opp.name}`, W / 2, 76, { size: 12, color: 'rgba(255,255,255,.7)', font: FONT });
  // boost meter
  x.fillStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.roundRect(20, FLOOR + 22, W - 40, 14, 7); x.fill();
  x.fillStyle = '#ffb02e'; x.beginPath(); x.roundRect(20, FLOOR + 22, (W - 40) * (g.you.boost / 100), 14, 7); x.fill();
  text(x, 'BOOST', W / 2, FLOOR + 33, { size: 11, color: '#1b1622', font: FONT });
  if (g.phase === 'kickoff') text(x, g.phaseT > 0.5 ? String(Math.ceil(g.phaseT / 0.5) - 1 || 1) : 'GO!', W / 2, 300, { size: 64, color: '#ffd23d', font: FONT });
  for (const f of g.fx) {
    if (f.type === 'goal') {
      const s = 1 + (2.2 - f.t) * 0.2;
      x.save(); x.translate(W / 2, 290); x.scale(s, s); x.globalAlpha = Math.min(1, f.t);
      text(x, f.who === 'you' ? 'GOAAAL!' : 'THEY SCORED', 0, 0, { size: 54, color: f.who === 'you' ? BLUE : ORANGE, font: FONT });
      x.restore();
      for (let i = 0; i < 24; i++) {
        const a = i * 0.9; const r = (2.2 - f.t) * 220;
        x.fillStyle = ['#ff7ad8', '#ffd23d', BLUE, ORANGE][i % 4];
        x.fillRect(f.x + Math.cos(a) * r * 0.7, f.y + Math.sin(a) * r * 0.5 - 40, 7, 7);
      }
    }
    if (f.type === 'banner') text(x, f.text, W / 2, 300, { size: 46, color: '#ffd23d', font: FONT });
  }
  if (g.over) {
    x.fillStyle = 'rgba(11,11,30,.8)'; x.fillRect(0, 250, W, 110);
    text(x, g.result === 'win' ? 'YOU WIN! 🏆' : g.result === 'draw' ? 'DRAW' : 'GG, NEXT TIME', W / 2, 315, { size: 46, color: g.result === 'win' ? '#ffd23d' : '#fff', font: FONT });
  }
}

export default function RizzBall({ onEnd, level = 0, onBeat, look }) {
  const init = useMemo(() => () => newGame(level, Math.random, look?.color || BLUE), [level, look]);
  const stepFn = useMemo(() => withBeat(step, level, onBeat), [level, onBeat]);
  const hold = (k) => ({ down: (g) => { g.keys[k] = true; }, up: (g) => { g.keys[k] = false; } });
  return (
    <CanvasGame W={W} H={H} init={init} step={stepFn} draw={draw} onEnd={onEnd} bg="#120a3a" label="Rizz Ball arena" endDelay={1800}
      input={{
        key: (g, code) => {
          if (code === 'ArrowLeft') g.keys.left = true;
          if (code === 'ArrowRight') g.keys.right = true;
          if (code === 'ArrowDown' || code === 'KeyB' || code === 'ShiftLeft') g.keys.boost = true;
          if ((code === 'Space' || code === 'ArrowUp') && g.phase === 'play') g.wantJump = true;
        },
        keyUp: (g, code) => {
          if (code === 'ArrowLeft') g.keys.left = false;
          if (code === 'ArrowRight') g.keys.right = false;
          if (code === 'ArrowDown' || code === 'KeyB' || code === 'ShiftLeft') g.keys.boost = false;
        },
      }}
      buttons={[
        { label: '◀', aria: 'Drive left', ...hold('left') },
        { label: '▶', aria: 'Drive right', ...hold('right') },
        { label: 'BOOST', aria: 'Boost', ...hold('boost') },
        { label: 'JUMP', aria: 'Jump, tap again to flip', down: (g) => { if (g.phase === 'play') g.wantJump = true; } },
      ]} />
  );
}
