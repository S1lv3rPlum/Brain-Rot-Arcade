// Aura Army: steer your squad left or right through math gates (+, -, x, /),
// dodge or fight enemy armies that charge at you, dodge walls and saws, grab
// gems and power-ups, beat the Final Boss Mid, then climb the bonus stairs.
// Score = squad left at the end x the stair multiplier, plus gems and armies beaten.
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

// Power-ups: Shield blocks the next hit, Double doubles the next good gate.
export const POWERS = {
  shield: { name: 'Aura Shield', icon: '🛡️' },
  double: { name: 'Double Up', icon: '✨' },
};
export const GEM_PTS = 25;
export const ARMY_SPEED = 6;
export const SIDE_X = LANE / 2 + 0.5; // middle of the left or right half
const sideOf = (x) => (x < 0 ? -1 : 1);

// The course: a list of events along the track (z goes negative as you run).
export function buildCourse(rnd = Math.random, level = 0) {
  const course = [];
  let z = -26;
  let expect = 5;
  const fix = (n) => (AVOID.includes(n) ? n + 1 : n);
  // gate, extra, gate, army ... with extras being obstacles, gems, or power-ups
  const plan = ['gate', 'gems', 'gate', 'wall', 'gate', 'army', 'power', 'gate', 'saw', 'gate', 'army', 'gems', 'gate', 'wall', 'power', 'gate', 'army', 'saw', 'gate'];
  // later levels: a longer run with more armies and saws
  for (let i = 0; i < Math.floor(level / 2); i++) plan.push(...(i % 2 ? ['gate', 'saw', 'army', 'gems'] : ['gate', 'army', 'wall', 'power']));
  plan.push('bigarmy');
  // early levels are gentle: the big army and the Mid assume you'll miss a few gates
  const tough = 0.45 + level * 0.09;
  for (const kind of plan) {
    if (kind === 'gate') {
      // one side is usually better than the other: a little math puzzle
      const a = pick(rnd, GOOD);
      // the very first gate is always a good one, so nobody gets wiped right away
      const b = course.length && rnd() < 0.55 ? pick(rnd, BAD) : pick(rnd, GOOD);
      const left = rnd() < 0.5 ? a : b;
      const right = left === a ? b : a;
      course.push({ kind: 'gate', z, left, right });
      const best = Math.max(applyGate(expect, left), applyGate(expect, right));
      const avg = (applyGate(expect, left) + applyGate(expect, right)) / 2;
      expect = level < 4 ? avg : best;
    } else if (kind === 'army') {
      // charges down one side: dodge it, or crash in and win if you're bigger
      const size = fix(Math.max(4, Math.round(expect * (0.3 + rnd() * 0.25) * tough)));
      course.push({ kind: 'army', z, size, side: rnd() < 0.5 ? -1 : 1, zNow: z });
    } else if (kind === 'bigarmy') {
      // fills the whole road: can't dodge this one
      const size = fix(Math.max(6, Math.round(expect * (0.3 + rnd() * 0.15) * tough)));
      course.push({ kind: 'army', z, size, side: 0, zNow: z });
      expect -= size;
    } else if (kind === 'wall') {
      course.push({ kind: 'wall', z, side: rnd() < 0.5 ? -1 : 1, cut: 0.3 });
      expect *= 0.85; // sizes below assume a squad that bumps into a few things
    } else if (kind === 'saw') {
      course.push({ kind: 'saw', z, speed: 1.6 + level * 0.12 + rnd() * 1.2, phase: rnd() * 6, cut: 0.25 });
      expect *= 0.88;
    } else if (kind === 'gems') {
      course.push({ kind: 'gems', z, side: rnd() < 0.5 ? -1 : 1, count: 3 });
    } else if (kind === 'power') {
      course.push({ kind: 'power', z, side: rnd() < 0.5 ? -1 : 1, power: rnd() < 0.5 ? 'shield' : 'double' });
    }
    z -= kind === 'gate' || kind.includes('army') ? 26 : 18;
  }
  const hp = fix(Math.max(12, Math.round(expect * (0.25 + level * 0.03))));
  course.push({ kind: 'boss', z: z - 6, hp });
  course.push({ kind: 'stairs', z: z - 20 });
  return course;
}

// Where a saw is, side to side, at time t.
export const sawX = (e, t) => Math.sin(t * e.speed + e.phase) * (LANE - 1);

export function newGame(rnd = Math.random, level = 0) {
  return { level, x: 0, target: 0, z: 0, squad: 5, course: buildCourse(rnd, level), next: 0, t: 0, over: false, won: false, steps: 0, score: 0, flash: null, phase: 'run', hit: 0, bonus: 0, gems: 0, beaten: 0, shield: false, double: false };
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
  // armies charge once you get close
  for (const a of g.course) if (a.kind === 'army' && !a.done && a.zNow - g.z > -18) a.zNow += ARMY_SPEED * dt;
  const e = g.course[g.next];
  if (e && g.z <= (e.kind === 'army' ? e.zNow : e.z)) {
    g.next += 1;
    const hurt = (lost, text) => {
      if (g.shield) { g.shield = false; g.flash = { text: 'SHIELD BLOCKED IT!', good: true, t: g.t }; ev.push('point'); return; }
      g.squad = Math.max(0, g.squad - lost);
      g.flash = { text, good: false, t: g.t };
      g.hit = 0.5;
      ev.push('boom');
    };
    if (e.kind === 'gate') {
      const side = g.x < 0 ? e.left : e.right;
      const before = g.squad;
      g.squad = applyGate(g.squad, side);
      if (g.double && g.squad > before) { g.squad = Math.min(MAX_SQUAD, before + (g.squad - before) * 2); g.double = false; }
      g.flash = { text: gateLabel(side), good: g.squad >= before, t: g.t };
      ev.push(g.squad >= before ? 'point' : 'bonk');
    } else if (e.kind === 'army') {
      e.done = true;
      const inIt = e.side === 0 || sideOf(g.x) === e.side;
      if (inIt) {
        const lost = Math.min(g.squad, e.size);
        g.squad -= lost;
        g.flash = { text: g.squad > 0 ? `BEAT ${e.size}!` : `-${lost}`, good: g.squad > 0, t: g.t };
        g.hit = 0.5;
        if (g.squad > 0) { g.beaten += e.size; g.bonus += e.size; }
        ev.push('boom');
      } else { g.flash = { text: 'DODGED!', good: true, t: g.t }; ev.push('point'); }
    } else if (e.kind === 'wall') {
      if (sideOf(g.x) === e.side) hurt(Math.max(3, Math.round(g.squad * e.cut)), 'BONK! WALL');
    } else if (e.kind === 'saw') {
      if (Math.abs(g.x - sawX(e, g.t)) < 1.7) hurt(Math.max(3, Math.round(g.squad * e.cut)), 'SAWED!');
    } else if (e.kind === 'gems') {
      if (sideOf(g.x) === e.side) { g.gems += e.count; g.bonus += e.count * GEM_PTS; g.flash = { text: `+${e.count} GEMS`, good: true, t: g.t }; ev.push('coin'); }
    } else if (e.kind === 'power') {
      if (sideOf(g.x) === e.side) { g[e.power] = true; g.flash = { text: POWERS[e.power].name.toUpperCase(), good: true, t: g.t }; ev.push('win'); }
    } else if (e.kind === 'boss') {
      if (g.shield) { g.shield = false; g.squad = Math.max(0, g.squad - Math.ceil(e.hp / 2)); } else g.squad = Math.max(0, g.squad - e.hp);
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
  g.score = (g.won ? Math.max(CONSOLATION, (g.squad + g.steps * STEP_COST) * mult) : CONSOLATION) + g.bonus;
  ev.push(g.won ? 'win' : 'bonk');
}
