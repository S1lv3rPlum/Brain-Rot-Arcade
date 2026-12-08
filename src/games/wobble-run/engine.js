// Wobble Run: 12 wobbly beans race up an obstacle course. Round 1: the
// first 8 over the line qualify. Round 2: the first 4. The final: first one
// wins the crown. Get knocked around, jump the gaps, find the real doors.
export const W = 480;
export const H = 800;
export const LEFT = 24;
export const RIGHT = W - 24;
export const R = 15; // bean radius
export const RUN = 190;
export const SIDE = 240;
export const JUMP_TIME = 0.55;
export const SY0 = 620; // the player's screen y
export const FIELD = [12, 8, 4];
export const QUALIFY = [8, 4, 1];
export const ROUND_NAMES = ['Wobble Hill', 'Door Dash Downtown', 'Sigma Summit'];
export const ROUND_TIME = 100;

export const BOTS = [
  ['Skibidi', '#ff7ad8'], ['Fanum', '#ffb02e'], ['Gyatt', '#3cd8f0'], ['Mewing', '#b06cff'], ['Sigma', '#5a7cff'],
  ['Ohio', '#4be07a'], ['Rizzler', '#ff5c5c'], ['Nugget', '#e0a043'], ['Aura', '#ffe14d'], ['Bussin', '#3cbf8a'], ['Sus', '#c9c4d6'],
];

const DOOR_N = 5;
const DOOR_W = (RIGHT - LEFT) / DOOR_N;

// --- course building -------------------------------------------------------
function seg(type, y, rnd, hard) {
  const mid = (LEFT + RIGHT) / 2;
  switch (type) {
    case 'sweep': return { type, y, cx: mid, len: 200, ang: rnd() * 6, spd: (rnd() < 0.5 ? -1 : 1) * (1.4 + hard * 0.5) };
    case 'double-sweep': return [
      { type: 'sweep', y, cx: LEFT + 110, len: 105, ang: rnd() * 6, spd: 2 + hard * 0.5 },
      { type: 'sweep', y: y + 120, cx: RIGHT - 110, len: 105, ang: rnd() * 6, spd: -2 - hard * 0.5 },
    ];
    case 'push': return [0, 1, 2].map((i) => ({ type: 'push', y: y + i * 70, side: (i + (rnd() < 0.5 ? 0 : 1)) % 2 ? 1 : -1, phase: rnd() * 6, period: 2.2 - hard * 0.3, reach: 250 }));
    case 'holes': {
      // a band of floor gaps with 2 bridges; jump it or find a bridge
      const len = 90;
      const bridges = [LEFT + 40 + rnd() * 120, RIGHT - 40 - rnd() * 120];
      const bw = 46 - hard * 6;
      return { type: 'holes', y, y2: y + len, bridges: bridges.map((b) => [b - bw / 2, b + bw / 2]) };
    }
    case 'doors': {
      const real = Array(DOOR_N).fill(false);
      const n = hard ? 2 : 3;
      while (real.filter(Boolean).length < n) real[Math.floor(rnd() * DOOR_N)] = true;
      return { type: 'doors', y, real, open: Array(DOOR_N).fill(false) };
    }
    case 'bumpers': return [0, 1, 2, 3, 4].map((i) => ({ type: 'bump', y: y + (i % 2) * 90 + 20, x: LEFT + 60 + i * 90 + (i % 2) * 10, r: 26, kick: 0 }));
    case 'slime': return { type: 'slime', y, y2: y + 140 };
    case 'rollers': return { type: 'roll', y, y2: y + 320, balls: [0, 1, 2].map((i) => ({ x: LEFT + 60 + rnd() * 330, p: i / 3, r: 24 })), speed: 260 + hard * 60 };
    default: return null;
  }
}

const POOLS = [
  ['sweep', 'holes', 'bumpers', 'doors', 'push', 'slime'],
  ['doors', 'push', 'holes', 'double-sweep', 'doors', 'rollers', 'bumpers', 'sweep'],
  ['double-sweep', 'rollers', 'doors', 'holes', 'push', 'sweep', 'holes', 'rollers', 'double-sweep'],
];

export function buildCourse(round, rnd) {
  const list = [...POOLS[round]];
  // shuffle the middle, keep a doors section in rounds 2 and 3
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const obs = [];
  const checkpoints = [0];
  let y = 300;
  for (const t of list) {
    const o = seg(t, y, rnd, round / 2);
    (Array.isArray(o) ? o : [o]).forEach((v) => obs.push(v));
    checkpoints.push(y - 50);
    const top = Math.max(...(Array.isArray(o) ? o : [o]).map((v) => v.y2 || v.y));
    y = top + 230;
  }
  return { obs, checkpoints, len: y + 80 };
}

// --- setup -----------------------------------------------------------------
function makeBean(name, color, me, x, skill) {
  return { name, color, me, x, y: 0, vx: 0, vy: 0, air: 0, jumpCd: 0, stun: 0, finished: false, place: 0, out: false, cp: 0, skill, lane: x, door: -1, tried: [], wob: 0, falls: 0 };
}

export function newGame(rnd = Math.random, look) {
  const g = { rnd, round: 0, score: 0, over: false, won: false, t: 0, phase: 'intro', phaseT: 3.2, steer: 0, target: null, msg: '', results: [], fx: [] };
  const beans = [makeBean('You', look?.color || '#e0a043', true, 0, 1)];
  BOTS.forEach(([name, color], i) => beans.push(makeBean(name, color, false, 0, 0.45 + ((i * 37) % 11) / 20)));
  g.all = beans;
  startRound(g, beans);
  return g;
}

export function startRound(g, beans) {
  g.course = buildCourse(g.round, g.rnd);
  g.beans = beans;
  g.finishers = [];
  g.raceT = 0;
  g.phase = 'intro';
  g.phaseT = 3.2;
  const n = beans.length;
  beans.forEach((b, i) => {
    Object.assign(b, { x: LEFT + 30 + ((RIGHT - LEFT - 60) * (i + 0.5)) / n, y: -20 - (i % 2) * 24, vx: 0, vy: 0, air: 0, stun: 0, finished: false, place: 0, cp: 0, door: -1, tried: [] });
    b.lane = b.x;
  });
}

export const me = (g) => g.all[0];

// --- physics helpers -----------------------------------------------------------
function knock(b, nx, ny, power, stun) {
  b.vx = nx * power;
  b.vy = ny * power;
  b.stun = Math.max(b.stun, stun);
  b.wob = 1;
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax; const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  const cx = ax + dx * t; const cy = ay + dy * t;
  return { d: Math.hypot(px - cx, py - cy), cx, cy };
}

export const pushReach = (o, t) => o.reach * (0.5 + 0.5 * Math.sin((t * Math.PI * 2) / o.period + o.phase));
export const sweepEnds = (o) => ({ ax: o.cx - Math.cos(o.ang) * o.len, ay: o.y - Math.sin(o.ang) * o.len * 0.35, bx: o.cx + Math.cos(o.ang) * o.len, by: o.y + Math.sin(o.ang) * o.len * 0.35 });
export const doorX = (i) => LEFT + DOOR_W * (i + 0.5);
export const DOOR_WIDTH = DOOR_W;
export const rollerY = (o, ball) => o.y2 - ((ball.p % 1) * (o.y2 - o.y));

function inHole(o, b) {
  if (b.y < o.y || b.y > o.y2) return false;
  return !o.bridges.some(([a, c]) => b.x > a && b.x < c);
}

// --- bots ------------------------------------------------------------------------
function think(g, b, dt) {
  const ahead = g.course.obs.filter((o) => (o.y2 || o.y) + 30 > b.y && o.y < b.y + 260);
  let tx = b.lane;
  let jump = false;
  for (const o of ahead) {
    const dy = o.y - b.y;
    if (o.type === 'doors' && dy < 220) {
      const openOne = o.open.findIndex(Boolean);
      if (b.door < 0 || b.tried.includes(b.door)) {
        if (openOne >= 0 && g.rnd() < b.skill) b.door = openOne;
        else { const left = [0, 1, 2, 3, 4].filter((i) => !b.tried.includes(i)); b.door = left[Math.floor(g.rnd() * left.length)] ?? 2; }
      }
      tx = doorX(b.door);
      break;
    }
    if (o.type === 'holes' && dy < 200 && dy > -10) {
      const best = o.bridges.map(([a, c]) => (a + c) / 2).sort((p, q) => Math.abs(p - b.x) - Math.abs(q - b.x))[0];
      if (b.skill > 0.7 || Math.abs(best - b.x) < 120) tx = best;
      if (dy < 26 && dy > 0 && Math.abs(best - b.x) > 14 && g.rnd() < 0.35 + b.skill * 0.6) jump = true;
      break;
    }
    if (o.type === 'sweep' && Math.abs(dy) < 70) {
      const e = sweepEnds(o);
      if (segDist(b.x, b.y, e.ax, e.ay, e.bx, e.by).d < 60 && g.rnd() < dt * 10 * b.skill) jump = true;
    }
    if (o.type === 'push' && Math.abs(dy) < 60) tx = o.side > 0 ? LEFT + 60 : RIGHT - 60;
    if (o.type === 'bump' && Math.abs(dy) < 70 && Math.abs(o.x - b.x) < 50) tx = b.x + (b.x < o.x ? -60 : 60);
    if (o.type === 'roll') {
      for (const ball of o.balls) {
        const by = rollerY(o, ball);
        if (by > b.y && by - b.y < 120 && Math.abs(ball.x - b.x) < 45) tx = b.x + (b.x < ball.x ? -70 : 70);
      }
    }
  }
  b.botSteer = Math.max(-1, Math.min(1, (tx - b.x) / 40));
  if (jump) tryJump(b);
}

export function tryJump(b) {
  if (b.air > 0 || b.jumpCd > 0 || b.stun > 0.2 || b.finished) return false;
  b.air = JUMP_TIME;
  b.jumpCd = JUMP_TIME + 0.25;
  return true;
}

// --- main step ---------------------------------------------------------------------
export function step(g, dt) {
  const ev = [];
  g.t += dt;
  g.fx = g.fx.filter((f) => (f.t -= dt) > 0);
  if (g.phase === 'intro') {
    g.phaseT -= dt;
    if (g.phaseT <= 0) { g.phase = 'race'; ev.push('win'); }
    return ev;
  }
  if (g.phase === 'after') {
    g.phaseT -= dt;
    if (g.phaseT <= 0) nextRound(g);
    return ev;
  }
  if (g.phase !== 'race') return ev;
  g.raceT += dt;
  const { obs, len } = g.course;
  // moving obstacles
  for (const o of obs) {
    if (o.type === 'sweep') o.ang += o.spd * dt;
    if (o.type === 'roll') for (const ball of o.balls) ball.p += (dt * o.speed) / (o.y2 - o.y);
    if (o.type === 'bump') o.kick = Math.max(0, o.kick - dt * 4);
  }
  for (const b of g.beans) {
    if (b.finished) { b.vy *= 0.9; b.y += b.vy * dt; continue; }
    b.air = Math.max(0, b.air - dt);
    b.jumpCd = Math.max(0, b.jumpCd - dt);
    b.stun = Math.max(0, b.stun - dt);
    b.wob = Math.max(0, b.wob - dt * 2);
    if (!b.me) think(g, b, dt);
    let steer = b.me ? g.steer : b.botSteer || 0;
    if (b.me && g.target != null) steer = Math.max(-1, Math.min(1, (g.target - b.x) / 30));
    const slime = obs.some((o) => o.type === 'slime' && b.y > o.y && b.y < o.y2 && b.air <= 0);
    const speed = RUN * (b.me ? 1 : 0.86 + b.skill * 0.14) * (slime ? 0.45 : 1);
    if (b.stun <= 0) {
      const k = Math.min(1, dt * 7);
      b.vy += (speed - b.vy) * k;
      b.vx += (steer * SIDE - b.vx) * k;
    } else {
      const f = Math.pow(0.12, dt);
      b.vx *= f; b.vy *= f;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < LEFT + R) { b.x = LEFT + R; b.vx = Math.abs(b.vx) * 0.5; }
    if (b.x > RIGHT - R) { b.x = RIGHT - R; b.vx = -Math.abs(b.vx) * 0.5; }
    if (b.y < -60) b.y = -60;
    // checkpoints
    for (const c of g.course.checkpoints) if (b.y > c + 60 && c > b.cp) b.cp = c;
    for (const o of obs) {
      if (o.type === 'sweep') {
        const e = sweepEnds(o);
        const hit = segDist(b.x, b.y, e.ax, e.ay, e.bx, e.by);
        if (Math.hypot(b.x - o.cx, b.y - o.y) < R + 16) {
          const n = Math.hypot(b.x - o.cx, b.y - o.y) || 1;
          b.x = o.cx + ((b.x - o.cx) / n) * (R + 16); b.y = o.y + ((b.y - o.y) / n) * (R + 16);
        } else if (hit.d < R + 7 && b.air <= 0 && b.stun < 0.3) {
          // knocked in the direction the bar is swinging
          const rx = b.x - o.cx; const ry = b.y - o.y;
          const sgn = Math.sign(o.spd);
          const tx = -ry * sgn; const ty = rx * sgn;
          const tl = Math.hypot(tx, ty) || 1;
          knock(b, tx / tl, ty / tl, 430, 0.55);
          if (b.me) ev.push('bonk');
        }
      }
      if (o.type === 'push') {
        const reach = pushReach(o, g.t);
        const x0 = o.side < 0 ? LEFT : RIGHT - reach;
        const x1 = o.side < 0 ? LEFT + reach : RIGHT;
        if (b.y > o.y - 20 - R && b.y < o.y + 20 + R && b.x > x0 - R && b.x < x1 + R) {
          b.x = o.side < 0 ? x1 + R : x0 - R;
          if (b.stun < 0.2) { knock(b, -o.side, -0.2, 360, 0.45); if (b.me) ev.push('bonk'); }
        }
      }
      if (o.type === 'bump') {
        const d = Math.hypot(b.x - o.x, b.y - o.y);
        if (d < o.r + R) {
          const nx = (b.x - o.x) / (d || 1); const ny = (b.y - o.y) / (d || 1);
          b.x = o.x + nx * (o.r + R); b.y = o.y + ny * (o.r + R);
          knock(b, nx, ny, 380, 0.25);
          o.kick = 1;
          if (b.me) ev.push('hop');
        }
      }
      if (o.type === 'roll' && b.air <= 0) {
        for (const ball of o.balls) {
          const by = rollerY(o, ball);
          const d = Math.hypot(b.x - ball.x, b.y - by);
          if (d < ball.r + R && b.stun < 0.3) { knock(b, (b.x - ball.x) / (d || 1) * 0.6, -1, 420, 0.6); if (b.me) ev.push('bonk'); }
        }
      }
      if (o.type === 'doors' && b.y > o.y - R - 12 && b.y < o.y + 12) {
        const i = Math.max(0, Math.min(DOOR_N - 1, Math.floor((b.x - LEFT) / DOOR_W)));
        const inPost = Math.abs(b.x - (LEFT + DOOR_W * Math.round((b.x - LEFT) / DOOR_W))) < 6;
        if (!o.open[i] && (!o.real[i] || inPost)) {
          b.y = o.y - R - 12;
          if (!b.tried.includes(i)) b.tried.push(i);
          if (b.stun < 0.1) { knock(b, 0, -1, 200, 0.35); if (b.me) ev.push('bonk'); }
        } else if (!o.open[i]) {
          o.open[i] = true;
          g.fx.push({ type: 'burst', x: doorX(i), y: o.y, t: 0.6 });
          if (b.me) ev.push('pop');
        }
      }
      if (o.type === 'holes' && b.air <= 0 && inHole(o, b)) {
        // fall! back to the last checkpoint
        b.falls += 1;
        g.fx.push({ type: 'fall', x: b.x, y: b.y, color: b.color, t: 0.6 });
        b.y = Math.max(b.cp, o.y - 100);
        b.x = (LEFT + RIGHT) / 2 + (g.rnd() - 0.5) * 120;
        b.vx = 0; b.vy = 0; b.stun = 0.7;
        if (b.me) ev.push('boom');
      }
    }
    if (b.y >= len) {
      b.finished = true;
      g.finishers.push(b);
      b.place = g.finishers.length;
      if (b.me) ev.push(b.place <= QUALIFY[g.round] ? 'win' : 'bonk');
    }
  }
  // beans bump into each other
  const bs = g.beans;
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i]; const c = bs[j];
    if (a.finished || c.finished || (a.air > 0) !== (c.air > 0)) continue;
    const dx = c.x - a.x; const dy = c.y - a.y; const d = Math.hypot(dx, dy);
    if (d > 0 && d < R * 2) {
      const push = (R * 2 - d) / 2;
      a.x -= (dx / d) * push; a.y -= (dy / d) * push;
      c.x += (dx / d) * push; c.y += (dy / d) * push;
    }
  }
  // round over when enough qualified, or time ran out
  const q = QUALIFY[g.round];
  const you = me(g);
  if (g.finishers.length >= q || g.raceT > ROUND_TIME) endRound(g, ev);
  else if (you.finished && you.place <= q && g.raceT > 0 && !g.waitT) g.waitT = 6;
  if (g.waitT) { g.waitT -= dt; if (g.waitT <= 0) { g.waitT = 0; endRound(g, ev); } }
  return ev;
}

function endRound(g, ev) {
  g.waitT = 0;
  const q = QUALIFY[g.round];
  // anyone not over the line yet is ranked by how far they got
  const rest = g.beans.filter((b) => !b.finished).sort((a, b) => b.y - a.y);
  const order = [...g.finishers, ...rest];
  order.forEach((b, i) => { b.place = i + 1; });
  const you = me(g);
  const qualified = you.place <= q;
  const pts = g.round === 2
    ? [500, 200, 120, 80][you.place - 1] || 0
    : qualified ? [150, 250][g.round] + (q - you.place) * 10 : 0;
  g.score += pts;
  g.results.push({ round: g.round, place: you.place, of: g.beans.length, qualified, pts });
  g.lastOrder = order;
  g.phase = 'after';
  g.phaseT = 3.5;
  if (g.round === 2) { g.won = you.place === 1; ev.push(g.won ? 'line' : 'bonk'); } else ev.push(qualified ? 'win' : 'bonk');
}

export function nextRound(g) {
  const last = g.results[g.results.length - 1];
  if (!last.qualified || g.round === 2) { g.phase = 'done'; g.over = true; return; }
  const keep = g.lastOrder.slice(0, QUALIFY[g.round]);
  g.round += 1;
  startRound(g, keep);
}
