// What each kid sees during a live match. The host's state arrives a few
// times a second; these views smooth it out between updates.
import { useRef } from 'react';
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import { drawTurf } from '../turf-rizz/TurfRizz.jsx';
import { drawTower, COLORS as TOWER_COLORS } from '../tower-takeover/TowerTakeover.jsx';
import { SPEED, COLORS as TURF_COLORS, percent } from '../turf-rizz/engine.js';
import { W as TW, H as TH, DUEL_TIME, step as towerStep, towerAt, linked, lineBetween } from '../tower-takeover/engine.js';
import * as turf from './turf.js';
import * as tower from './tower.js';
import * as ball from './ball.js';
import { drawArena, drawCar, drawBall } from '../rizz-ball/RizzBall.jsx';
import { FLOOR as BALL_FLOOR } from '../rizz-ball/engine.js';

const FONT = '"Lilita One", "Arial Black", sans-serif';
// Stable functions so the canvas loop starts once and keeps running.
const NOOP = () => {};
const NO_EVENTS = () => [];
const W = 480;
const H = 800;
const clock = (s) => { const v = Math.max(0, Math.ceil(s)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };

function countdown(x, state, w, h) {
  if (state.phase !== 'countdown') return;
  const left = Math.max(0, (state.startAt - Date.now()) / 1000);
  x.fillStyle = 'rgba(27,22,34,.7)'; x.fillRect(0, h / 2 - 70, w, 140);
  text(x, left > 0.2 ? String(Math.ceil(left)) : 'GO!', w / 2, h / 2 + 24, { size: 72, color: '#ffd23d', font: FONT });
}

// Every action carries a number so the host never does the same one twice.
function useActs(send) {
  const r = useRef({ seq: 0, acts: [] });
  return (act) => {
    r.current.seq += 1;
    r.current.acts = [...r.current.acts, { ...act, s: r.current.seq }].slice(-6);
    send({ acts: r.current.acts });
  };
}

// ---------------- Turf Rizz ----------------
export function TurfDuelView({ state, me, names, send }) {
  const hold = useRef({});
  const act = useActs(send);
  hold.current.state = state;
  const seat = turf.seatOf(state, me);
  const draw = (x) => {
    const s = hold.current.state;
    if (!s) return;
    const h = hold.current;
    if (h.at !== s.at) { h.g = turf.decode(s); h.at = s.at; }
    const g = h.g;
    if (s.phase === 'play') g.tick = Math.min(1 / SPEED - 0.001, (s.tick || 0) + (Date.now() - s.at) / 1000);
    drawTurf(x, g, seat, false);
    // scoreboard: you vs them
    x.fillStyle = 'rgba(27,22,34,.8)'; x.fillRect(0, 0, W, 64);
    const other = seat === 1 ? 2 : 1;
    text(x, `You ${percent(g, seat).toFixed(1)}%`, 14, 42, { size: 24, color: TURF_COLORS[seat], align: 'left', font: FONT });
    text(x, `${names[other - 1] || 'Them'} ${percent(g, other).toFixed(1)}%`, W - 14, 42, { size: 24, color: TURF_COLORS[other], align: 'right', font: FONT });
    text(x, clock(turf.ROUND - g.t), W / 2, 92, { size: 22, color: '#fff', font: FONT });
    const mine = g.ents.find((e) => e.id === seat);
    if (mine && !mine.alive) text(x, 'CUT! Back in a sec…', W / 2, H / 2, { size: 30, color: '#ffd23d', font: FONT });
    if (s.phase === 'countdown') text(x, `You're ${seat === 1 ? 'BLUE' : 'RED'}! Swipe to steer`, W / 2, H - 120, { size: 24, color: '#1b1622', font: FONT });
    countdown(x, s, W, H);
  };
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
  return (
    <CanvasGame W={W} H={H} init={() => hold.current} step={NO_EVENTS} draw={draw} onEnd={NOOP} bg="#2a2140" label="Live Turf Rizz"
      input={{ swipe: (_, d) => act({ d }), key: (_, code) => KEYS[code] && act({ d: KEYS[code] }) }} />
  );
}

// ---------------- Tower Takeover ----------------
// Red starts at the top, so red's screen is turned around: your base is always at the bottom.
function flip(g) { for (const t of g.towers) { t.x = TW - t.x; t.y = TH - t.y; } }

export function TowerDuelView({ state, me, names, send }) {
  const hold = useRef({ selected: null, drag: null });
  const act = useActs(send);
  hold.current.state = state;
  const seat = tower.seatOf(state, me);
  const build = () => {
    const s = hold.current.state;
    const g = tower.decode(s);
    if (seat === 2) flip(g);
    if (s.phase === 'play' && !g.result) towerStep(g, Math.min(0.3, (Date.now() - s.at) / 1000));
    return g;
  };
  const draw = (x) => {
    const s = hold.current.state;
    if (!s) return;
    const h = hold.current;
    const g = build();
    h.g = g;
    g.selected = h.selected;
    g.drag = h.drag;
    drawTower(x, g, seat);
    const other = seat === 1 ? 2 : 1;
    const count = (o) => g.towers.filter((t) => t.owner === o).length;
    x.fillStyle = 'rgba(27,22,34,.45)'; x.fillRect(0, 0, TW, 36);
    text(x, `You: ${count(seat)}`, 12, 27, { size: 20, color: '#fff', align: 'left', font: FONT });
    text(x, clock(DUEL_TIME - g.levelT), TW / 2, 27, { size: 20, color: '#fff', font: FONT });
    text(x, `${names[other - 1] || 'Them'}: ${count(other)}`, TW - 12, 27, { size: 20, color: '#fff', align: 'right', font: FONT });
    x.fillStyle = TOWER_COLORS[seat]; x.fillRect(0, 33, TW / 2, 3);
    x.fillStyle = TOWER_COLORS[other]; x.fillRect(TW / 2, 33, TW / 2, 3);
    const hint = h.msgT > Date.now() ? h.msg : h.selected != null ? 'Now tap a glowing tower to draw a line' : `Tap one of your ${seat === 1 ? 'BLUE' : 'RED'} towers`;
    text(x, hint, TW / 2, TH - 14, { size: 17, color: '#1b1622', font: FONT });
    if (g.result) {
      x.fillStyle = 'rgba(27,22,34,.8)'; x.fillRect(0, TH / 2 - 60, TW, 110);
      const t = g.result === 'tie' ? 'TIE!' : g.winner === seat ? 'YOU TOOK OVER! W' : 'TAKEN DOWN!';
      text(x, t, TW / 2, TH / 2 + 10, { size: 34, color: g.winner === seat ? '#ffd23d' : '#fff', font: FONT });
    }
    countdown(x, s, TW, TH);
  };
  const say = (msg) => { hold.current.msg = msg; hold.current.msgT = Date.now() + 1600; };
  const tapAt = (px, py) => {
    const h = hold.current;
    const g = h.g;
    if (!g || h.state?.phase !== 'play') return;
    const t = towerAt(g, px, py);
    const sel = h.selected != null ? g.towers[h.selected] : null;
    if (!t) {
      // tap one of your lines to cut it
      const mine = g.lines.filter((l) => l.owner === seat);
      const hit = mine.find((l) => {
        const a = g.towers[l.from]; const b = g.towers[l.to];
        const dx = b.x - a.x; const dy = b.y - a.y;
        const k = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(px - (a.x + dx * k), py - (a.y + dy * k)) < 18 && k > 0.12 && k < 0.88;
      });
      if (hit) { act({ f: hit.from, to: hit.to }); SOUNDS.tap(); }
      h.selected = null;
      return;
    }
    if (sel && t !== sel) {
      if (linked(g, sel, t)) { act({ f: sel.id, to: t.id }); h.selected = null; if (lineBetween(g, sel, t)) SOUNDS.tap(); else SOUNDS.hop(); return; }
      say('Only along the dotted roads!');
      h.selected = t.owner === seat ? t.id : null;
      SOUNDS.bonk();
      return;
    }
    if (t.owner === seat) { h.selected = sel === t ? null : t.id; SOUNDS.tap(); return; }
    say(`Tap one of YOUR ${seat === 1 ? 'blue' : 'red'} towers first`);
    SOUNDS.bonk();
  };
  return (
    <CanvasGame W={TW} H={TH} init={() => hold.current} step={NO_EVENTS} draw={draw} onEnd={NOOP} bg="#9ee27a" label="Live Tower Takeover"
      input={{
        down: (h, px, py) => {
          const t = h.g && towerAt(h.g, px, py);
          h.drag = { from: t && t.owner === seat ? t : null, x: px, y: py, x0: px, y0: py, moved: false };
        },
        move: (h, px, py) => {
          if (!h.drag) return;
          h.drag.x = px; h.drag.y = py;
          if (h.drag.from && Math.hypot(px - h.drag.x0, py - h.drag.y0) > 24) h.drag.moved = true;
        },
        up: (h, px, py) => {
          const d = h.drag;
          h.drag = null;
          if (!d) return;
          if (d.moved && d.from && h.g) {
            const to = towerAt(h.g, px, py);
            if (to && to !== d.from && linked(h.g, d.from, to)) { act({ f: d.from.id, to: to.id }); SOUNDS.hop(); } else if (to) say('Only along the dotted roads!');
            h.selected = null;
          } else tapAt(d.x0, d.y0);
        },
      }} />
  );
}

// ---------------- Rizz Ball ----------------
const BW = 540;
const BH = 760;
export function BallDuelView({ state, me, names, send }) {
  const hold = useRef({ keys: { left: false, right: false, boost: false }, jump: 0 });
  hold.current.state = state;
  const push = () => send({ keys: { ...hold.current.keys }, jump: hold.current.jump });
  const draw = (x) => {
    const s = hold.current.state;
    if (!s) return;
    const g = ball.decode(s);
    // glide everything forward a little from the last update, so it looks smooth
    if (s.phase === 'play' && !(g.kick > 0) && !(g.goalT > 0)) {
      const dt = Math.min(0.12, Math.max(0, (Date.now() - s.at) / 1000));
      for (const o of [g.ball, ...g.cars]) { o.x += o.vx * dt; o.y = Math.min(BALL_FLOOR, o.y + o.vy * dt); }
    }
    drawArena(x, g.t);
    for (const c of g.cars) drawCar(x, c, g.t);
    for (const c of g.cars) {
      const isMe = c.who === me;
      const label = isMe ? 'YOU' : c.who === 'chaser' || c.who === 'goalie' ? 'CPU' : names[s.seats.indexOf(c.who)] || 'Friend';
      text(x, label, c.x, c.y - 30, { size: isMe ? 15 : 12, color: isMe ? '#ffd23d' : c.team === 'blue' ? ball.BLUE : ball.ORANGE, font: FONT });
    }
    drawBall(x, g.ball);
    // scoreboard
    const mine = ball.teamOf(s, me);
    x.fillStyle = 'rgba(11,11,30,.9)'; x.beginPath(); x.roundRect(BW / 2 - 150, 14, 300, 70, 18); x.fill();
    x.fillStyle = ball.BLUE; x.beginPath(); x.roundRect(BW / 2 - 140, 22, 70, 54, 12); x.fill();
    x.fillStyle = ball.ORANGE; x.beginPath(); x.roundRect(BW / 2 + 70, 22, 70, 54, 12); x.fill();
    text(x, String(g.goals.blue), BW / 2 - 105, 64, { size: 38, font: FONT });
    text(x, String(g.goals.orange), BW / 2 + 105, 64, { size: 38, font: FONT });
    text(x, g.ot ? `+${Math.floor(g.otT)}` : clock(g.clock), BW / 2, 56, { size: 26, color: g.ot ? '#ffd23d' : '#fff', font: FONT });
    text(x, g.ot ? 'GOLDEN GOAL' : s.mode === 'team' ? 'TEAM vs CPU' : `You're ${mine === 'blue' ? 'BLUE' : 'ORANGE'}`, BW / 2, 76, { size: 12, color: 'rgba(255,255,255,.75)', font: FONT });
    const myCar = g.cars.find((c) => c.who === me);
    if (myCar) {
      x.fillStyle = 'rgba(255,255,255,.15)'; x.beginPath(); x.roundRect(20, BALL_FLOOR + 22, BW - 40, 14, 7); x.fill();
      x.fillStyle = '#ffb02e'; x.beginPath(); x.roundRect(20, BALL_FLOOR + 22, (BW - 40) * (myCar.boost / 100), 14, 7); x.fill();
      text(x, 'BOOST', BW / 2, BALL_FLOOR + 33, { size: 11, color: '#1b1622', font: FONT });
    }
    for (const f of g.fx) {
      if (f.type === 'goal') text(x, f.team === mine ? 'GOAAAL!' : 'THEY SCORED', BW / 2, 290, { size: 52, color: f.team === 'blue' ? ball.BLUE : ball.ORANGE, font: FONT });
      if (f.type === 'banner') text(x, f.text, BW / 2, 300, { size: 46, color: '#ffd23d', font: FONT });
    }
    if (s.phase === 'play' && g.kick > 0.3) text(x, 'GO!', BW / 2, 300, { size: 64, color: '#ffd23d', font: FONT });
    countdown(x, s, BW, BH);
  };
  const holdKey = (k) => ({
    down: () => { hold.current.keys[k] = true; push(); },
    up: () => { hold.current.keys[k] = false; push(); },
  });
  const doJump = () => { hold.current.jump += 1; push(); };
  const KEY = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'boost', KeyB: 'boost', ShiftLeft: 'boost' };
  return (
    <CanvasGame W={BW} H={BH} init={() => hold.current} step={NO_EVENTS} draw={draw} onEnd={NOOP} bg="#120a3a" label="Live Rizz Ball"
      input={{
        key: (_, code) => {
          if (KEY[code] && !hold.current.keys[KEY[code]]) { hold.current.keys[KEY[code]] = true; push(); }
          if (code === 'Space' || code === 'ArrowUp') doJump();
        },
        keyUp: (_, code) => { if (KEY[code]) { hold.current.keys[KEY[code]] = false; push(); } },
      }}
      buttons={[
        { label: '◀', aria: 'Drive left', ...holdKey('left') },
        { label: '▶', aria: 'Drive right', ...holdKey('right') },
        { label: 'BOOST', aria: 'Boost', ...holdKey('boost') },
        { label: 'JUMP', aria: 'Jump, tap again to flip', down: doJump },
      ]} />
  );
}
