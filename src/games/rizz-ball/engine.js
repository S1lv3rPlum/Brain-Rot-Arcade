// Rizz Ball: side-view car soccer, 1 v 1 against a computer car. Drive,
// jump, double-jump to flip into the ball, and boost. Score in the right
// goal, defend the left one. 90 seconds; a tie goes to golden goal.
export const W = 540;
export const H = 760;
export const FLOOR = 560;
export const CEIL = 150;
export const GOAL_TOP = 420;
export const GOAL_D = 36;
export const BALL_R = 21;
export const CAR_W = 66;
export const CAR_H = 26;
export const MATCH = 90;
export const OT_MAX = 45;

export const OPPONENTS = [
  { name: 'Sleepy Sloth', color: '#9fb8d0', speed: 0.62, react: 0.45, jumpy: 0.3, boost: 0 },
  { name: 'Fanum Fox', color: '#ff8a3d', speed: 0.72, react: 0.36, jumpy: 0.5, boost: 0.2 },
  { name: 'Ohio Owl', color: '#b06cff', speed: 0.8, react: 0.3, jumpy: 0.6, boost: 0.4 },
  { name: 'Gyatt Gator', color: '#4be07a', speed: 0.88, react: 0.24, jumpy: 0.7, boost: 0.6 },
  { name: 'Sigma Shark', color: '#5a7cff', speed: 0.95, react: 0.18, jumpy: 0.8, boost: 0.8 },
  { name: 'Skibidi Supreme', color: '#ff5c8a', speed: 1.02, react: 0.12, jumpy: 0.9, boost: 1 },
];

const G_CAR = 1500;
const G_BALL = 1050;
const MAX = 330;
const MAX_BOOST = 560;

export function car(x, facing, color, me) {
  return { x, y: FLOOR - CAR_H / 2, vx: 0, vy: 0, facing, color, me, onGround: true, jumps: 0, boost: 100, boosting: false, flipT: 0, flipDir: 1 };
}

export function newGame(level = 0, rnd = Math.random, myColor = '#ffd23d') {
  const opp = OPPONENTS[Math.min(level, OPPONENTS.length - 1)];
  const g = {
    rnd, level, opp, t: 0, clock: MATCH, ot: false, otT: 0, goals: { you: 0, bot: 0 },
    you: car(120, 1, myColor, true), bot: car(W - 120, -1, opp.color, false),
    ball: { x: W / 2, y: 300, vx: 0, vy: 0, spin: 0 },
    keys: { left: false, right: false, boost: false }, wantJump: false,
    phase: 'kickoff', phaseT: 1.6, over: false, score: 0, ai: { t: 0, dir: 0, boost: false }, fx: [], lastScorer: null,
  };
  return g;
}

export function kickoff(g) {
  Object.assign(g.you, car(120, 1, g.you.color, true));
  Object.assign(g.bot, car(W - 120, -1, g.bot.color, false));
  Object.assign(g.ball, { x: W / 2, y: 300, vx: 0, vy: 0, spin: 0 });
  g.phase = 'kickoff';
  g.phaseT = 1.4;
}

export function jump(c) {
  if (c.onGround) { c.vy = -660; c.onGround = false; c.jumps = 1; return 'hop'; }
  if (c.jumps === 1) {
    // flip toward where you're steering (or facing)
    c.vy = -380;
    c.vx += c.flipDir * 300;
    c.flipT = 0.45;
    c.jumps = 2;
    return 'hop';
  }
  return null;
}

export function driveCar(c, dir, boost, dt, speedK = 1) {
  if (dir) { c.facing = dir; c.flipDir = dir; } else c.flipDir = c.facing;
  const max = MAX * speedK;
  // extra speed from a boost or flip fades away, but the gas pedal alone can
  // never push past top speed (measured before this frame's gas is added)
  const carried = Math.abs(c.vx) * Math.pow(0.2, dt);
  if (c.onGround) {
    if (dir) c.vx += dir * 1900 * dt;
    else c.vx *= Math.pow(0.02, dt);
  } else if (dir) c.vx += dir * 650 * dt;
  c.boosting = false;
  if (boost && c.boost > 0) {
    c.vx += c.facing * 1500 * dt;
    c.boost = Math.max(0, c.boost - 42 * dt);
    c.boosting = true;
    if (!c.onGround) c.vy -= 500 * dt;
  }
  const cap = c.boosting ? MAX_BOOST * speedK : Math.max(max, carried);
  c.vx = Math.max(-cap, Math.min(cap, c.vx));
  if (c.onGround) c.boost = Math.min(100, c.boost + 14 * dt);
  c.vy += G_CAR * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  c.flipT = Math.max(0, c.flipT - dt);
  if (c.y + CAR_H / 2 >= FLOOR) { c.y = FLOOR - CAR_H / 2; c.vy = 0; c.onGround = true; c.jumps = 0; } else c.onGround = false;
  if (c.y - CAR_H / 2 < CEIL) { c.y = CEIL + CAR_H / 2; c.vy = Math.abs(c.vy) * 0.3; }
  const lo = CAR_W / 2; const hi = W - CAR_W / 2;
  if (c.x < lo) { c.x = lo; c.vx = Math.abs(c.vx) * 0.3; }
  if (c.x > hi) { c.x = hi; c.vx = -Math.abs(c.vx) * 0.3; }
}

// Ball against a fixed point (post ends) or a car box.
function bounceOffPoint(b, px, py, e) {
  const dx = b.x - px; const dy = b.y - py; const d = Math.hypot(dx, dy);
  if (d >= BALL_R || d === 0) return false;
  const nx = dx / d; const ny = dy / d;
  b.x = px + nx * BALL_R; b.y = py + ny * BALL_R;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
  return true;
}

export function hitCar(g, c) {
  const b = g.ball;
  const cx = Math.max(c.x - CAR_W / 2, Math.min(b.x, c.x + CAR_W / 2));
  const cy = Math.max(c.y - CAR_H / 2, Math.min(b.y, c.y + CAR_H / 2));
  let dx = b.x - cx; let dy = b.y - cy; let d = Math.hypot(dx, dy);
  if (d >= BALL_R) return false;
  if (d === 0) { dx = 0; dy = -1; d = 1; }
  const nx = dx / d; const ny = dy / d;
  b.x = cx + nx * BALL_R; b.y = cy + ny * BALL_R;
  const rel = (b.vx - c.vx) * nx + (b.vy - c.vy) * ny;
  if (rel < 0) { b.vx -= 1.4 * rel * nx; b.vy -= 1.4 * rel * ny; }
  const pow = c.flipT > 0 ? 420 : 140;
  b.vx += nx * pow; b.vy += ny * pow - 60;
  b.spin = (b.vx / BALL_R) * 0.5;
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > 1100) { b.vx *= 1100 / sp; b.vy *= 1100 / sp; }
  g.lastTouch = c.me ? 'you' : 'bot';
  return true;
}

export function stepBall(g, dt) {
  const b = g.ball;
  b.vy += G_BALL * dt;
  b.vx *= Math.pow(0.9, dt);
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.spin += (b.vx / BALL_R) * dt * 0.2;
  if (b.y + BALL_R > FLOOR) { b.y = FLOOR - BALL_R; b.vy = -Math.abs(b.vy) * 0.62; b.vx *= Math.pow(0.5, dt * 8); if (Math.abs(b.vy) < 40) b.vy = 0; }
  if (b.y - BALL_R < CEIL) { b.y = CEIL + BALL_R; b.vy = Math.abs(b.vy) * 0.8; }
  // side walls above the goals, and the back of the nets
  for (const side of [-1, 1]) {
    const wallX = side < 0 ? 0 : W;
    const inMouth = b.y > GOAL_TOP;
    const face = side < 0 ? GOAL_D : W - GOAL_D;
    if (!inMouth) {
      if (side < 0 && b.x - BALL_R < face) { b.x = face + BALL_R; b.vx = Math.abs(b.vx) * 0.8; }
      if (side > 0 && b.x + BALL_R > face) { b.x = face - BALL_R; b.vx = -Math.abs(b.vx) * 0.8; }
    } else {
      if (side < 0 && b.x - BALL_R < wallX) { b.x = BALL_R; b.vx = Math.abs(b.vx) * 0.3; }
      if (side > 0 && b.x + BALL_R > wallX) { b.x = W - BALL_R; b.vx = -Math.abs(b.vx) * 0.3; }
    }
    bounceOffPoint(b, face, GOAL_TOP, 0.6);
  }
}

function botThink(g) {
  const c = g.bot; const b = g.ball; const o = g.opp;
  // The bot attacks the LEFT goal, so it wants to be on the right of the ball.
  const behind = b.x > c.x - 10; // ball is between the bot and its own goal
  const danger = b.vx > 250 && b.x > W * 0.55;
  let tx;
  if (behind || danger) tx = Math.min(W - 40, b.x + 90);
  else tx = b.x + 24 + (b.y < FLOOR - 120 ? 10 : 0);
  const dx = tx - c.x;
  g.ai.dir = Math.abs(dx) < 12 ? 0 : Math.sign(dx);
  g.ai.boost = o.boost > 0 && Math.abs(dx) > 220 && g.rnd() < o.boost;
  // jump at a ball that's up in the air and close
  const close = Math.abs(b.x - c.x) < 110;
  const above = b.y < c.y - 45;
  g.ai.jump = close && above && !behind && g.rnd() < o.jumpy;
}

export function step(g, dt) {
  const ev = [];
  g.t += dt;
  g.fx = g.fx.filter((f) => (f.t -= dt) > 0);
  if (g.over) return ev;
  if (g.phase === 'kickoff') {
    g.phaseT -= dt;
    if (g.phaseT <= 0) { g.phase = 'play'; ev.push('win'); }
    return ev;
  }
  if (g.phase === 'goal') {
    g.phaseT -= dt;
    stepBall(g, dt * 0.4);
    if (g.phaseT <= 0) {
      if (g.ot || g.clock <= 0) finish(g, ev); else kickoff(g);
    }
    return ev;
  }
  // clock
  if (g.ot) { g.otT += dt; if (g.otT >= OT_MAX) { finish(g, ev); return ev; } } else {
    g.clock -= dt;
    if (g.clock <= 0) {
      g.clock = 0;
      if (g.goals.you === g.goals.bot) { g.ot = true; g.fx.push({ type: 'banner', text: 'GOLDEN GOAL!', t: 2 }); ev.push('win'); kickoff(g); return ev; }
      finish(g, ev); return ev;
    }
  }
  // you
  const k = g.keys;
  const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  if (g.wantJump) { g.wantJump = false; const e = jump(g.you); if (e) ev.push(e); }
  driveCar(g.you, dir, k.boost, dt);
  // bot
  g.ai.t -= dt;
  if (g.ai.t <= 0) { botThink(g); g.ai.t = g.opp.react; if (g.ai.jump) { jump(g.bot); g.ai.jump = false; g.ai.flipNext = 0.18; } }
  if (g.ai.flipNext != null) { g.ai.flipNext -= dt; if (g.ai.flipNext <= 0) { g.ai.flipNext = null; if (g.rnd() < g.opp.jumpy && Math.abs(g.ball.x - g.bot.x) < 90) jump(g.bot); } }
  driveCar(g.bot, g.ai.dir, g.ai.boost, dt, g.opp.speed);
  // cars bump
  const a = g.you; const c = g.bot;
  if (Math.abs(a.x - c.x) < CAR_W && Math.abs(a.y - c.y) < CAR_H) {
    const push = (CAR_W - Math.abs(a.x - c.x)) / 2;
    const s = a.x < c.x ? -1 : 1;
    a.x += s * push; c.x -= s * push;
    const t = a.vx; a.vx = c.vx * 0.6; c.vx = t * 0.6;
  }
  stepBall(g, dt);
  for (const car of [g.you, g.bot]) if (hitCar(g, car)) ev.push(car.flipT > 0 ? 'boom' : 'pop');
  // goal?
  const b = g.ball;
  if (b.y > GOAL_TOP && (b.x < GOAL_D - BALL_R * 0.3 || b.x > W - GOAL_D + BALL_R * 0.3)) {
    const who = b.x < W / 2 ? 'bot' : 'you';
    g.goals[who] += 1;
    g.lastScorer = who;
    g.phase = 'goal';
    g.phaseT = 2.2;
    g.fx.push({ type: 'goal', who, x: b.x, y: b.y, t: 2.2 });
    ev.push(who === 'you' ? 'line' : 'bonk');
  }
  return ev;
}

export function finish(g, ev) {
  g.over = true;
  const { you, bot } = g.goals;
  const result = you > bot ? 'win' : you < bot ? 'lose' : 'draw';
  g.result = result;
  g.won = result === 'win';
  g.score = you * 100 + (result === 'win' ? 200 + g.level * 60 : result === 'draw' ? 60 : 0);
  ev?.push(result === 'win' ? 'line' : 'bonk');
}
