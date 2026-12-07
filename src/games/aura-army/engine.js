// Aura Army: steer your squad left or right through math gates (+, -, x, /),
// beat NPC crowds, then the Final Boss Mid, then climb the bonus stairs.
// Score = squad left at the end x the stair multiplier.
export const LANE = 4; // squad x is between -LANE and LANE
export const SPEED = 9;
export const MAX_SQUAD = 999;
export const STEP_COST = 8; // squad members used up per bonus stair
export const MAX_STEPS = 10;
export const CONSOLATION = 5;

const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
// Numbers we never show as a crowd or boss size.
const AVOID = [67, 69];
const GOOD = [['+', 10], ['+', 15], ['+', 20], ['+', 30], ['x', 2], ['x', 3]];
const BAD = [['-', 5], ['-', 10], ['-', 15], ['/', 2]];

export function applyGate(n, [op, v]) {
  if (op === '+') return Math.min(MAX_SQUAD, n + v);
  if (op === '-') return Math.max(0, n - v);
  if (op === 'x') return Math.min(MAX_SQUAD, n * v);
  return Math.floor(n / v);
}

export const gateLabel = ([op, v]) => (op === 'x' ? `×${v}` : op === '/' ? `÷${v}` : `${op}${v}`);

// The course: a list of events along the track (z goes negative as you run).
export function buildCourse(rnd = Math.random) {
  const course = [];
  let z = -30;
  let expect = 5;
  for (let i = 0; i < 10; i++) {
    if (i === 3 || i === 6 || i === 8) {
      let size = Math.max(4, Math.round(expect * (0.35 + rnd() * 0.2)));
      if (AVOID.includes(size)) size += 1;
      course.push({ kind: 'crowd', z, size });
      expect -= size;
    } else {
      // one side is usually better than the other: a little math puzzle
      const a = pick(rnd, GOOD);
      const b = rnd() < 0.55 ? pick(rnd, BAD) : pick(rnd, GOOD);
      const left = rnd() < 0.5 ? a : b;
      const right = left === a ? b : a;
      course.push({ kind: 'gate', z, left, right });
      expect = Math.max(applyGate(expect, left), applyGate(expect, right));
    }
    z -= 28;
  }
  let hp = Math.max(15, Math.round(expect * 0.45));
  if (AVOID.includes(hp)) hp += 1;
  course.push({ kind: 'boss', z: z - 6, hp });
  course.push({ kind: 'stairs', z: z - 20 });
  return course;
}

export function newGame(rnd = Math.random) {
  return { x: 0, target: 0, z: 0, squad: 5, course: buildCourse(rnd), next: 0, t: 0, over: false, won: false, steps: 0, score: 0, flash: null, phase: 'run', hit: 0 };
}

export function steer(g, x) { g.target = Math.max(-LANE, Math.min(LANE, x)); }

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.hit = Math.max(0, g.hit - dt);
  g.x += (g.target - g.x) * Math.min(1, dt * 10);
  if (g.phase === 'stairs') {
    // climb a stair every so often until the squad runs out
    g.stairT = (g.stairT || 0) + dt;
    if (g.stairT > 0.35) {
      g.stairT = 0;
      if (g.squad >= STEP_COST && g.steps < MAX_STEPS) { g.squad -= STEP_COST; g.steps += 1; ev.push('coin'); } else finish(g, ev);
    }
    return ev;
  }
  g.z -= SPEED * dt;
  const e = g.course[g.next];
  if (e && g.z <= e.z) {
    g.next += 1;
    if (e.kind === 'gate') {
      const side = g.x < 0 ? e.left : e.right;
      const before = g.squad;
      g.squad = applyGate(g.squad, side);
      g.flash = { text: gateLabel(side), good: g.squad >= before, t: g.t };
      ev.push(g.squad >= before ? 'point' : 'bonk');
    } else if (e.kind === 'crowd') {
      g.squad = Math.max(0, g.squad - e.size);
      g.flash = { text: `-${e.size}`, good: false, t: g.t };
      g.hit = 0.5;
      ev.push('boom');
    } else if (e.kind === 'boss') {
      g.squad = Math.max(0, g.squad - e.hp);
      g.flash = { text: g.squad > 0 ? 'MID DEFEATED!' : 'MID WINS', good: g.squad > 0, t: g.t };
      ev.push(g.squad > 0 ? 'win' : 'boom');
    } else if (e.kind === 'stairs') {
      g.phase = 'stairs';
      g.stairT = 0;
    }
    if (g.squad <= 0) { g.squad = 0; finish(g, ev); }
  }
  return ev;
}

function finish(g, ev) {
  g.over = true;
  g.won = g.squad > 0 || g.steps > 0;
  const mult = Math.max(1, g.steps);
  g.score = g.won ? Math.max(CONSOLATION, (g.squad + g.steps * STEP_COST) * mult) : CONSOLATION;
  ev.push(g.won ? 'win' : 'bonk');
}
