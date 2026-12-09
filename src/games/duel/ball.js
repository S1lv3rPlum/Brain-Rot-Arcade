// Live Rizz Ball. Blue attacks the right goal, orange attacks the left.
//   vs:   kid 1 (blue) against kid 2 (orange)
//   team: both kids on blue against two computer cars (a chaser and a goalie)
// The host's device runs the physics (shared with solo Rizz Ball); kids send
// their buttons.
import {
  W, FLOOR, GOAL_TOP, GOAL_D, BALL_R, CAR_W, CAR_H, MATCH, OT_MAX, OPPONENTS,
  car, jump, driveCar, hitCar, stepBall,
} from '../rizz-ball/engine.js';
import { gameById } from '../../config/games.js';

export const COUNTDOWN = 3;
export const BLUE = '#3cb4ff';
export const ORANGE = '#ff8a3d';
const BLUE_CARS = ['#3cb4ff', '#2ee6d0'];
const ORANGE_CARS = ['#ff8a3d', '#ff5c8a'];

// the highest level both kids have unlocked picks the computer team
export function teamLevel(players) {
  const max = (gameById('rizz-ball')?.levels || OPPONENTS.length) - 1;
  return Math.min(...players.map((p) => Math.min(max, Math.max(0, Number(p?.lv) || 0))));
}

function lineup(mode, seats) {
  // [team, who] where who is a kid's id, or 'chaser' / 'goalie' for computer cars
  return mode === 'team'
    ? [['blue', seats[0]], ['blue', seats[1]], ['orange', 'chaser'], ['orange', 'goalie']]
    : [['blue', seats[0]], ['orange', seats[1]]];
}

function placeCars(g) {
  const blues = g.cars.filter((c) => c.team === 'blue');
  const oranges = g.cars.filter((c) => c.team === 'orange');
  blues.forEach((c, i) => Object.assign(c, car(i ? 60 : 130, 1, c.color, false), { team: c.team, who: c.who, id: c.id }));
  oranges.forEach((c, i) => Object.assign(c, car(i ? W - 60 : W - 130, -1, c.color, false), { team: c.team, who: c.who, id: c.id }));
  Object.assign(g.ball, { x: W / 2, y: 300, vx: 0, vy: 0, spin: 0 });
}

export function newMatch(mode, seats, level = 0) {
  const g = {
    mode, level, opp: OPPONENTS[Math.min(level, OPPONENTS.length - 1)], t: 0, clock: MATCH, ot: false, otT: 0,
    goals: { blue: 0, orange: 0 }, ball: { x: W / 2, y: 300, vx: 0, vy: 0, spin: 0 }, kick: 1.4, fx: [], scoredBy: null,
  };
  // the first car on each team gets the team's own color, a teammate gets a close shade
  const n = { blue: 0, orange: 0 };
  g.cars = lineup(mode, seats).map(([team, who], i) => ({ id: i, team, who, color: (team === 'blue' ? BLUE_CARS : ORANGE_CARS)[n[team]++] }));
  placeCars(g);
  return g;
}

// computer cars (orange, attacking the left goal)
function think(g, c, rnd) {
  const b = g.ball; const o = g.opp;
  const behind = b.x > c.x - 10;
  let tx;
  if (c.who === 'goalie' && b.x < W * 0.6) tx = Math.max(W - 160, Math.min(W - 60, b.x + 120));
  else if (behind || (b.vx > 250 && b.x > W * 0.55)) tx = Math.min(W - 40, b.x + 90);
  else tx = b.x + 24;
  const dx = tx - c.x;
  c.ai = { dir: Math.abs(dx) < 12 ? 0 : Math.sign(dx), boost: !behind && o.boost > 0 && Math.abs(dx) > 220 && rnd() < o.boost };
  if (Math.abs(b.x - c.x) < 110 && b.y < c.y - 45 && !behind && rnd() < o.jumpy) jump(c);
  // the ball is between me and my own goal: hop over it instead of pushing it in
  if (behind && c.onGround && b.x > c.x && b.x - c.x < 80 && b.y > c.y - 60) jump(c);
}

export function stepMatch(g, inputs, dt, rnd = Math.random) {
  g.t += dt;
  g.fx = (g.fx || []).filter((f) => (f.t -= dt) > 0);
  if (g.kick > 0) { g.kick -= dt; return; }
  if (g.goalT > 0 || g.resetDue) {
    g.goalT -= dt;
    stepBall(g, dt * 0.4);
    if (g.goalT <= 1e-6) {
      g.goalT = 0; g.resetDue = false; if (g.ot || g.clock <= 0) g.over = true; else { placeCars(g); g.kick = 1.4; } }
    return;
  }
  if (g.ot) { g.otT += dt; if (g.otT >= OT_MAX) { g.over = true; return; } } else {
    g.clock -= dt;
    if (g.clock <= 0) {
      g.clock = 0;
      if (g.goals.blue === g.goals.orange) { g.ot = true; g.fx.push({ type: 'banner', text: 'GOLDEN GOAL!', t: 2 }); placeCars(g); g.kick = 1.4; return; }
      g.over = true; return;
    }
  }
  g.thinkT = (g.thinkT || 0) - dt;
  const thinkNow = g.thinkT <= 0;
  if (thinkNow) g.thinkT = g.opp.react;
  for (const c of g.cars) {
    if (c.who === 'chaser' || c.who === 'goalie') {
      if (thinkNow) think(g, c, rnd);
      driveCar(c, c.ai?.dir || 0, c.ai?.boost, dt, g.opp.speed);
      continue;
    }
    const inp = inputs[c.who] || {};
    const k = inp.keys || {};
    if ((inp.jump || 0) > (c.jumpsSeen || 0)) { c.jumpsSeen = inp.jump; jump(c); }
    driveCar(c, (k.right ? 1 : 0) - (k.left ? 1 : 0), !!k.boost, dt);
  }
  // cars bump into each other
  for (let i = 0; i < g.cars.length; i++) for (let j = i + 1; j < g.cars.length; j++) {
    const a = g.cars[i]; const c = g.cars[j];
    if (Math.abs(a.x - c.x) < CAR_W && Math.abs(a.y - c.y) < CAR_H) {
      const push = (CAR_W - Math.abs(a.x - c.x)) / 2;
      const s = a.x < c.x ? -1 : 1;
      a.x += s * push; c.x -= s * push;
      const t = a.vx; a.vx = c.vx * 0.6; c.vx = t * 0.6;
    }
  }
  stepBall(g, dt);
  for (const c of g.cars) hitCar(g, c);
  const b = g.ball;
  if (b.y > GOAL_TOP && (b.x < GOAL_D - BALL_R * 0.3 || b.x > W - GOAL_D + BALL_R * 0.3)) {
    const team = b.x < W / 2 ? 'orange' : 'blue';
    g.goals[team] += 1;
    g.scoredBy = team;
    g.goalT = 2.2;
    g.resetDue = true; // the ball goes back to the middle when the celebration ends
    g.fx.push({ type: 'goal', team, x: b.x, y: b.y, t: 2.2 });
  }
}

// ---- trip through the room: round numbers keep it small ----
const r1 = (v) => Math.round(v * 10) / 10;
export function encode(g) {
  return {
    mode: g.mode, level: g.level, t: r1(g.t), clock: r1(g.clock), ot: g.ot, otT: r1(g.otT), goals: g.goals, kick: g.kick, goalT: g.goalT || 0, resetDue: !!g.resetDue, thinkT: g.thinkT || 0, over: !!g.over, scoredBy: g.scoredBy || '',
    ball: { x: r1(g.ball.x), y: r1(g.ball.y), vx: r1(g.ball.vx), vy: r1(g.ball.vy), spin: r1(g.ball.spin) },
    cars: g.cars.map((c) => ({ id: c.id, team: c.team, who: c.who, color: c.color, x: r1(c.x), y: r1(c.y), vx: r1(c.vx), vy: r1(c.vy), facing: c.facing, onGround: c.onGround, jumps: c.jumps, boost: r1(c.boost), boosting: !!c.boosting, flipT: r1(c.flipT), flipDir: c.flipDir, jumpsSeen: c.jumpsSeen || 0, ai: c.ai || null })),
    fx: (g.fx || []).map((f) => ({ ...f, t: r1(f.t) })),
  };
}
export function decode(d) {
  const g = newMatch(d.mode, [], d.level);
  Object.assign(g, { t: d.t, clock: d.clock, ot: d.ot, otT: d.otT, goals: { ...d.goals }, kick: d.kick, goalT: d.goalT, resetDue: !!d.resetDue, thinkT: d.thinkT, over: d.over, scoredBy: d.scoredBy, fx: d.fx || [] });
  g.ball = { ...d.ball };
  g.cars = (d.cars || []).map((c) => ({ ...c }));
  return g;
}

// ---- the duel interface (see DuelHost) ----
export function start(seats, now, _rnd = Math.random, players = []) {
  const mode = players.find((p) => p?.mode)?.mode === 'team' ? 'team' : 'vs';
  const level = mode === 'team' ? teamLevel(players) : 0;
  return { phase: 'countdown', game: `${now}`, seats, startAt: now + COUNTDOWN * 1000, at: now, ...encode(newMatch(mode, seats, level)) };
}

// rnd: the computer cars' dice (tests pass a fixed one so results repeat)
export function hostTick(state, inputs, now, rnd = Math.random) {
  if (state.phase === 'countdown') return now < state.startAt ? null : { ...state, phase: 'play', at: now };
  if (state.phase !== 'play') return null;
  const g = decode(state);
  const ins = {};
  for (const id of state.seats) if (inputs?.[id]?.game === state.game) ins[id] = inputs[id];
  // small steps, like the solo game runs, so collisions and speeds behave the same
  const total = Math.min(0.3, Math.max(0, (now - state.at) / 1000));
  const n = Math.max(1, Math.ceil(total / (1 / 60)));
  for (let i = 0; i < n && !g.over; i++) stepMatch(g, ins, total / n, rnd);
  const next = { ...state, ...encode(g), at: now };
  if (g.over) {
    next.phase = 'done';
    const { blue, orange } = g.goals;
    next.winTeam = blue === orange ? '' : blue > orange ? 'blue' : 'orange';
  }
  return next;
}

export const teamOf = (s, kid) => s?.cars?.find((c) => c.who === kid)?.team || '';
export const seatOf = (s, kid) => (s?.seats || []).indexOf(kid) + 1;
export const won = (s, kid) => !!s?.winTeam && s.winTeam === teamOf(s, kid);
export const tie = (s) => s?.phase === 'done' && !s.winTeam;
export function points(s, kid) {
  const team = teamOf(s, kid);
  if (!team || s.phase !== 'done') return 0;
  const mine = s.goals?.[team] || 0;
  const bonus = won(s, kid) ? 200 + (s.mode === 'team' ? (s.level || 0) * 60 : 100) : tie(s) ? 60 : 0;
  return Math.min(1200, mine * 100 + bonus);
}
export function forfeit(s, stay) {
  const team = teamOf(s, stay);
  // in team mode a teammate leaving isn't anyone's win; the computer cars just keep going
  return { ...s, phase: 'done', forfeit: true, winTeam: s.mode === 'team' ? '' : team };
}
export const summary = (s) => `Blue ${s.goals?.blue || 0} – ${s.goals?.orange || 0} Orange`;
