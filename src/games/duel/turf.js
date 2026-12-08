// Live Turf Rizz for 2 kids. The host's device runs the real Turf Rizz
// engine; the state goes through the room as plain data (the map as strings).
import { N, newGame, step, turn, percent } from '../turf-rizz/engine.js';

export const ROUND = 120;
export const COUNTDOWN = 3;

const toStr = (arr) => Array.from(arr, (v) => String(v)).join('');
const fromStr = (s) => { const a = new Uint8Array(N * N); for (let i = 0; i < a.length; i++) a[i] = Number(s?.[i] || 0); return a; };

export function encode(g) {
  return {
    owner: toStr(g.owner), trail: toStr(g.trail), t: g.t, tick: g.tick,
    ents: g.ents.map((e) => ({ id: e.id, x: e.x, y: e.y, px: e.px, py: e.py, dir: e.dir, alive: e.alive, respawn: e.respawn, queue: e.queue || [], trail: e.trail || [] })),
    pops: g.pops.map((p) => ({ x: p.x, y: p.y, t: p.t, text: p.text, id: p.id || 0 })),
  };
}

export function decode(d) {
  const g = newGame(Math.random, { humans: 2, round: ROUND });
  g.owner = fromStr(d.owner);
  g.trail = fromStr(d.trail);
  g.t = d.t || 0;
  g.tick = d.tick || 0;
  g.ents = (d.ents || []).map((e) => ({ ...e, bot: false, queue: e.queue || [], trail: e.trail || [] }));
  g.pops = d.pops || [];
  return g;
}

// seats[0] plays as 1 (blue), seats[1] as 2 (red)
export function start(seats, now, rnd = Math.random) {
  const g = newGame(rnd, { humans: 2, round: ROUND });
  return { phase: 'countdown', game: `${now}`, seats, startAt: now + COUNTDOWN * 1000, at: now, seen: { [seats[0]]: 0, [seats[1]]: 0 }, ...encode(g) };
}

export function hostTick(state, inputs, now) {
  if (state.phase === 'countdown') {
    if (now < state.startAt) return null;
    return { ...state, phase: 'play', at: now };
  }
  if (state.phase !== 'play') return null;
  const g = decode(state);
  const seen = { ...(state.seen || {}) };
  state.seats.forEach((kid, i) => {
    const inp = inputs?.[kid];
    if (!inp || inp.game !== state.game) return;
    for (const a of inp.acts || []) if (a.s > (seen[kid] || 0)) { turn(g, a.d, i + 1); seen[kid] = a.s; }
  });
  step(g, Math.min(0.3, Math.max(0, (now - state.at) / 1000)));
  const next = { ...state, ...encode(g), seen, at: now };
  if (g.over) {
    const pct = state.seats.map((_, i) => percent(g, i + 1));
    next.phase = 'done';
    next.pct = pct.map((p) => Math.round(p * 10) / 10);
    next.winner = pct[0] === pct[1] ? '' : state.seats[pct[0] > pct[1] ? 0 : 1];
  }
  return next;
}

export const seatOf = (state, kid) => (state?.seats || []).indexOf(kid) + 1;
export const won = (state, kid) => state?.winner === kid;
// tickets: how much of the map you ended with, plus a bonus for winning (max 100)
export function points(state, kid) {
  const i = seatOf(state, kid) - 1;
  if (i < 0 || !state.pct) return 0;
  return Math.min(100, Math.max(5, Math.round(state.pct[i]) + (won(state, kid) ? 25 : 0)));
}
