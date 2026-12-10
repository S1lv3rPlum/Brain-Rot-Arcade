// Ohio Survivors co-op: what each kid sees. You walk on your own device
// (no lag), the critters come from the host a few times a second and
// glide between updates.
import { useRef } from 'react';
import { CanvasGame, text, drawStageBanner } from '../kit.jsx';
import { W, H, STAGES, ENEMIES, REVIVE_TIME, PICK_WAIT } from '../ohio-survivors/engine.js';
import { tidy } from './ohio.js';
import { drawField, drawHud, drawWeapons, drawStick, drawCards, cardAt, STICK, FONT } from '../ohio-survivors/OhioSurvivors.jsx';

const TYPES = Object.keys(ENEMIES);
const SEND_MS = 120;
const GLIDE_MS = 200; // the host shares about this often
const FRIEND_COLOR = '#8a6cff';
const NOOP = () => {};
const KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };

const mine = (s, me) => s?.pls?.find((pl) => pl.id === me);
const friendOf = (s, me) => s?.pls?.find((pl) => pl.id !== me);
const lerp = (a, b, k) => a + (b - a) * k;

// a new snapshot came in: remember where things were, so they can glide
function arrive(h, s) {
  const now = performance.now();
  const prev = new Map();
  if (h.s?.en) for (const e of h.s.en) prev.set(e[4], h.shown?.get(e[4]) || { x: e[1], y: e[2] });
  h.prevEn = prev;
  const f = friendOf(h.s, h.me);
  h.prevFriend = h.friendShown || (f ? { x: f.x, y: f.y } : null);
  h.s = s; h.at = now;
}

function send(h, force) {
  const now = performance.now();
  if (!force && now - h.sentAt < SEND_MS) return;
  h.sentAt = now;
  h.send({ x: Math.round(h.pos.x * 10) / 10, y: Math.round(h.pos.y * 10) / 10, face: h.face, pick: h.pick || null });
}

function step(h, dt) {
  const s = h.s;
  const ev = [];
  const me = mine(s, h.me);
  if (!s || !me) return ev;
  if (!h.pos) h.pos = { x: me.x, y: me.y };
  const playing = s.phase === 'play' && s.sub === 'play';
  if (me.down || !playing) {
    // the host decides where you are while you're down
    if (me.down) { h.pos.x = me.x; h.pos.y = me.y; }
  } else {
    const m = h.move; const len = Math.hypot(m.x, m.y);
    if (len > 0.05) {
      const k = Math.min(1, len);
      h.pos.x += (m.x / len) * me.speed * k * dt;
      h.pos.y += (m.y / len) * me.speed * k * dt;
      if (Math.abs(m.x) > 0.1) h.face = Math.sign(m.x);
    }
    // way off from the host (it held you back): catch up gently
    const off = Math.hypot(me.x - h.pos.x, me.y - h.pos.y);
    if (off > 160) { h.pos.x = lerp(h.pos.x, me.x, 0.2); h.pos.y = lerp(h.pos.y, me.y, 0.2); }
  }
  if (s.phase === 'play') send(h);
  // sounds from what changed
  if (h.kills !== undefined && s.kills > h.kills) ev.push('pop');
  if (h.level !== undefined && s.level > h.level) ev.push('win');
  if (h.wasDown === false && me.down) ev.push('boom');
  if (me.hurt > 0.3 && !(h.hurt > 0.3)) ev.push('bonk');
  h.kills = s.kills; h.level = s.level; h.wasDown = me.down; h.hurt = me.hurt;
  return ev;
}

export function world(h) {
  const s = h.s;
  const now = performance.now();
  const k = Math.min(1, (now - h.at) / GLIDE_MS);
  const ahead = Math.min(0.3, (now - h.at) / 1000);
  const shown = new Map();
  const enemies = (s.en || []).map(([ti, x, y, hp, id]) => {
    const from = h.prevEn?.get(id);
    const e = { id, type: TYPES[ti] || 'gnome', x: from ? lerp(from.x, x, k) : x, y: from ? lerp(from.y, y, k) : y, hp, max: 100, flash: 0 };
    shown.set(id, { x: e.x, y: e.y });
    return e;
  });
  h.shown = shown;
  const kids = [];
  const me = mine(s, h.me);
  const f = friendOf(s, h.me);
  if (f) {
    const from = h.prevFriend;
    const fp = { x: from ? lerp(from.x, f.x, k) : f.x, y: from ? lerp(from.y, f.y, k) : f.y };
    h.friendShown = fp;
    kids.push({ p: { ...f, ...fp }, color: s.colors?.[s.seats.indexOf(f.id)] || FRIEND_COLOR, label: h.friendName, down: f.down, revive: f.revive, aura: f.aura,
      orbit: f.orbit.map(([x, y]) => ({ x: x + fp.x - f.x, y: y + fp.y - f.y })) });
  }
  if (me) {
    const dx = h.pos.x - me.x; const dy = h.pos.y - me.y;
    kids.push({ p: { ...me, x: h.pos.x, y: h.pos.y, face: h.face }, color: h.color, label: 'YOU', down: me.down, revive: me.revive, aura: me.aura,
      orbit: me.orbit.map(([x, y]) => ({ x: x + dx, y: y + dy })) });
  }
  return {
    t: s.t, enemies, kids,
    gems: (s.gm || []).map(([x, y, v]) => ({ x, y, v })),
    shots: (s.sh || []).map(([x, y, vx, vy]) => ({ x: x + vx * ahead, y: y + vy * ahead, vx, vy })),
    puddles: (s.pd || []).map(([x, y, r, life]) => ({ x, y, r, life })),
    zaps: (s.zp || []).map(([x1, y1, x2, y2]) => ({ x1, y1, x2, y2 })),
    pops: (s.pp || []).map(([x, y, t, ti]) => ({ x, y, t, r: ENEMIES[TYPES[ti]]?.r || 12, color: ENEMIES[TYPES[ti]]?.color || '#fff' })),
    snacks: (s.sn || []).map(([x, y]) => ({ x, y })),
  };
}

// an arrow at the edge of the screen pointing at your friend
function friendArrow(x, h, f, cam) {
  const dx = f.x - cam.x; const dy = f.y - cam.y;
  if (Math.abs(dx) < W / 2 - 30 && Math.abs(dy) < H / 2 - 70) return;
  const a = Math.atan2(dy, dx);
  const r = Math.min((W / 2 - 34) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 90) / Math.abs(Math.sin(a) || 1e-6));
  const sx = W / 2 + Math.cos(a) * r; const sy = H / 2 + Math.sin(a) * r;
  x.save(); x.translate(sx, sy); x.rotate(a);
  x.fillStyle = f.down ? '#ff5c5c' : FRIEND_COLOR; x.strokeStyle = '#fff'; x.lineWidth = 3;
  x.beginPath(); x.moveTo(18, 0); x.lineTo(-12, -13); x.lineTo(-12, 13); x.closePath(); x.fill(); x.stroke();
  x.restore();
  text(x, f.down ? 'HELP!' : h.friendName, sx - Math.cos(a) * 34, sy - Math.sin(a) * 30 + 6, { size: 14, color: f.down ? '#ff5c5c' : '#fff', font: FONT });
}

function draw(x, h) {
  const s = h.s;
  const me = mine(s, h.me);
  if (!s || !me || !h.pos) { x.fillStyle = '#86cb60'; x.fillRect(0, 0, W, H); return; }
  const w = world(h);
  const cam = me.down ? { x: me.x, y: me.y } : h.pos;
  drawField(x, w, cam);
  const f = friendOf(s, h.me);
  if (f) friendArrow(x, h, h.friendShown || f, cam);
  drawHud(x, s);
  drawWeapons(x, me.weapons);
  text(x, '🤝 TEAM', 52, 50, { size: 14, color: '#ffd23d', font: FONT });
  if (!me.down) drawStick(x, h.stick, h.move);
  if (s.t < 4 && !h.stick && s.phase === 'play') text(x, 'Drag to walk! Stick together!', W / 2, H - 140, { size: 24, color: '#1b1622', font: FONT });
  drawStageBanner(x, s, STAGES, W, H / 2 - 150);
  if (me.down) {
    x.fillStyle = 'rgba(27,11,58,.75)'; x.fillRect(0, H - 200, W, 110);
    text(x, "You're knocked down!", W / 2, H - 160, { size: 28, color: '#ff8a8a', font: FONT });
    text(x, f && !f.down ? `${h.friendName} can help you up — stand close for ${REVIVE_TIME}s` : 'Hang on…', W / 2, H - 122, { size: 17, color: '#fff', font: FONT });
  } else if (f?.down) {
    x.fillStyle = 'rgba(27,11,58,.7)'; x.fillRect(0, H - 170, W, 60);
    text(x, `${h.friendName} is down! Stand next to them!`, W / 2, H - 131, { size: 20, color: '#ffd23d', font: FONT });
  }
  if (s.phase === 'play' && s.sub === 'pick') {
    if (me.choices && h.pick?.level !== s.level) drawCards(x, me.choices, `Pick one · ${Math.max(0, Math.ceil(PICK_WAIT - s.pickT))}s`);
    else {
      x.fillStyle = 'rgba(27,11,58,.82)'; x.fillRect(0, H / 2 - 80, W, 150);
      text(x, 'LEVEL UP!', W / 2, H / 2 - 20, { size: 40, color: '#ffd23d', font: FONT });
      text(x, `Waiting for ${h.friendName} to pick…`, W / 2, H / 2 + 26, { size: 20, color: '#fff', font: FONT });
    }
  }
  if (s.phase === 'countdown') {
    const left = Math.max(0, (s.startAt - Date.now()) / 1000);
    x.fillStyle = 'rgba(27,22,34,.7)'; x.fillRect(0, H / 2 - 70, W, 140);
    text(x, left > 0.2 ? String(Math.ceil(left)) : 'GO!', W / 2, H / 2 + 24, { size: 72, color: '#ffd23d', font: FONT });
  }
}

function keyMove(h) {
  let mx = 0; let my = 0;
  for (const k of h.keys) { mx += KEYS[k][0]; my += KEYS[k][1]; }
  const l = Math.hypot(mx, my);
  h.move = l ? { x: mx / l, y: my / l } : { x: 0, y: 0 };
}

function pickCard(h, i) {
  const s = h.s; const me = mine(s, h.me);
  if (!me?.choices?.[i] || s.sub !== 'pick') return;
  h.pick = { level: s.level, i };
  send(h, true);
}

export default function OhioCoopView({ state, me, names, send: sendInput, kid }) {
  const hold = useRef(null);
  if (!hold.current) {
    hold.current = { me, move: { x: 0, y: 0 }, face: 1, keys: [], sentAt: 0, at: 0 };
  }
  const h = hold.current;
  h.send = sendInput;
  h.color = kid?.look?.color;
  h.friendName = names[(state?.seats || []).findIndex((id) => id !== me)] || 'Friend';
  if (state !== h.raw) {
    h.raw = state;
    state = tidy(state);
    // a new match (rematch): start fresh
    if (h.s && state?.game !== h.s.game) { h.pos = null; h.pick = null; h.prevEn = null; h.prevFriend = null; h.friendShown = null; h.kills = undefined; h.level = undefined; h.wasDown = undefined; }
    arrive(h, state);
  }
  return (
    <CanvasGame W={W} H={H} init={() => hold.current} step={step} draw={draw} onEnd={NOOP} bg="#86cb60" label="Ohio Survivors team-up"
      input={{
        down: (g, px, py) => {
          if (g.s?.sub === 'pick') { g.pickDown = true; return; }
          g.stick = { x0: px, y0: py };
        },
        move: (g, px, py) => {
          if (!g.stick) return;
          let dx = (px - g.stick.x0) / STICK; let dy = (py - g.stick.y0) / STICK;
          const l = Math.hypot(dx, dy);
          if (l > 1) { dx /= l; dy /= l; }
          g.move = { x: dx, y: dy };
        },
        up: (g, px, py) => {
          g.stick = null;
          g.move = { x: 0, y: 0 };
          if (g.s?.sub === 'pick' && g.pickDown) { const i = cardAt(px, py); if (i >= 0) pickCard(g, i); }
          g.pickDown = false;
        },
        key: (g, code) => {
          if (g.s?.sub === 'pick' && ['Digit1', 'Digit2', 'Digit3'].includes(code)) { pickCard(g, Number(code.slice(-1)) - 1); return; }
          if (!KEYS[code]) return;
          g.keys = [...new Set([...g.keys, code])];
          keyMove(g);
        },
        keyUp: (g, code) => { g.keys = g.keys.filter((k) => k !== code); keyMove(g); },
      }} />
  );
}
