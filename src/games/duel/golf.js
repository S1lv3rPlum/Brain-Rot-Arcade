// Live Sugar Rush Mini Golf for 2 kids: take turns on the same 9 holes.
// The shooter sends their putt (direction, power and the hole clock they
// saw); the host runs the same deterministic physics to find where the
// ball ends up, and every phone replays the roll from the same numbers.
import { HOLES, MAX_STROKES, newBall, shoot, simulate, holePoints } from '../mini-golf/golf.js';

export const COUNTDOWN = 3;
export const NEXT_HOLE_MS = 2600; // pause on the score before the next hole
const AFTER_ROLL_MS = 700;

const r3 = (n) => Math.round(n * 1000) / 1000;
// RTDB turns arrays into objects and drops empty ones: read them back safely
const list = (a) => (Array.isArray(a) ? a : a && typeof a === 'object' ? Object.values(a) : []);
export const cardOf = (s, i) => (s?.cards?.[i] ? String(s.cards[i]).split(',').filter(Boolean).map(Number) : []);
const tee = (h) => ({ x: h.tee[0], z: h.tee[1] });

function newHole(state, hole, now) {
  const h = HOLES[hole];
  return {
    ...state, hole, holeAt: now,
    balls: [tee(h), tee(h)], sunk: [0, 0], strokes: [0, 0],
    turn: state.turn0 ?? 0, shot: { n: 0 },
  };
}

export function start(seats, now) {
  const base = { phase: 'countdown', game: `${now}`, seats, startAt: now + COUNTDOWN * 1000, at: now, seen: { [seats[0]]: 0, [seats[1]]: 0 }, cards: ['', ''], turn0: 0 };
  return newHole(base, 0, now + COUNTDOWN * 1000);
}

// Put one ball down where it was and roll it. Pure: same input, same answer.
export function rollShot(hole, from, dx, dz, p, t0) {
  const h = HOLES[hole];
  const b = { ...newBall(h), x: from.x, z: from.z, last: [from.x, from.z] };
  shoot(b, dx, dz, p);
  const { t } = simulate(h, b, t0);
  return { ball: b, time: t - t0 };
}

const done = (s, i) => !!list(s.sunk)[i];

export function hostTick(state, inputs, now) {
  if (state.phase === 'countdown') {
    if (now < state.startAt) return null;
    return { ...state, phase: 'play', at: now, holeAt: now };
  }
  if (state.phase !== 'play') return null;
  const shot = state.shot || { n: 0 };
  const rolling = shot.until && now < shot.until;
  if (rolling) return null;

  // both balls in: show the score, then the next hole
  if (done(state, 0) && done(state, 1)) {
    if (now < (shot.until || 0) + NEXT_HOLE_MS) return null;
    const strokes = list(state.strokes);
    const cards = [0, 1].map((i) => [...cardOf(state, i), strokes[i]].join(','));
    const next = { ...state, cards, at: now };
    if (state.hole + 1 >= HOLES.length) {
      const tot = [0, 1].map((i) => cardOf(next, i).reduce((a, b) => a + b, 0));
      next.phase = 'done';
      next.totals = tot;
      next.winnerKid = tot[0] === tot[1] ? '' : state.seats[tot[0] < tot[1] ? 0 : 1];
      return next;
    }
    // whoever did better on this hole goes first next (like real golf)
    next.turn0 = strokes[1] < strokes[0] ? 1 : strokes[0] < strokes[1] ? 0 : state.turn0 ?? 0;
    return newHole(next, state.hole + 1, now);
  }

  const who = state.turn ?? 0;
  const kid = state.seats[who];
  const inp = inputs?.[kid];
  const seen = state.seen || {};
  const a = inp?.game === state.game ? inp.shot : null;
  if (!a || !(a.s > (seen[kid] || 0))) return null;
  // round first: every phone replays the roll from these exact numbers
  const p = r3(Math.max(0, Math.min(1, Number(a.p) || 0)));
  const dx = r3(Number(a.dx) || 0); const dz = r3(Number(a.dz) || 0);
  if (p < 0.05 || !(dx || dz)) return { ...state, seen: { ...seen, [kid]: a.s } };
  // the hole clock the shooter saw, kept close to the host's own clock
  const hostT = Math.max(0, (now - state.holeAt) / 1000);
  const t0 = r3(Math.max(0, Math.min(hostT + 1, Number.isFinite(a.t) ? a.t : hostT)));
  const balls = list(state.balls).map((b) => ({ ...b }));
  const from = balls[who];
  const { ball, time } = rollShot(state.hole, from, dx, dz, p, t0);
  const strokes = [...list(state.strokes)];
  const sunk = [...list(state.sunk)];
  strokes[who] += 1 + ball.splash;
  let picked = 0;
  if (ball.sunk) sunk[who] = 1;
  else if (strokes[who] >= MAX_STROKES) { sunk[who] = 1; strokes[who] = MAX_STROKES + 1; picked = 1; }
  balls[who] = { x: r3(ball.x), z: r3(ball.z) };
  const other = 1 - who;
  return {
    ...state, at: now, seen: { ...seen, [kid]: a.s },
    balls, strokes, sunk,
    turn: sunk[other] ? who : other,
    shot: {
      n: (shot.n || 0) + 1, who, from: { x: from.x, z: from.z },
      dx, dz, p, t0,
      in: ball.sunk ? 1 : 0, splash: ball.splash, picked,
      until: now + Math.round(time * 1000) + AFTER_ROLL_MS,
    },
  };
}

export const seatOf = (s, kid) => (s?.seats || []).indexOf(kid) + 1;
export const won = (s, kid) => !!s?.winnerKid && s.winnerKid === kid;
export const tie = (s) => s?.phase === 'done' && !s.winnerKid && !s.forfeit;
export function points(s, kid) {
  const i = seatOf(s, kid) - 1;
  if (i < 0 || s?.phase !== 'done') return 0;
  const pts = cardOf(s, i).reduce((sum, n, k) => sum + holePoints(n, HOLES[k].par), 0);
  return Math.min(120, pts + (won(s, kid) ? 20 : 0));
}
export const forfeit = (s, stay) => ({ ...s, phase: 'done', forfeit: true, winnerKid: stay });
export function summary(s, me, names) {
  const t = [0, 1].map((i) => cardOf(s, i).reduce((a, b) => a + b, 0));
  return `${names[0]}: ${t[0]} strokes · ${names[1]}: ${t[1]} strokes`;
}
