// Live Tower Takeover for 2 kids on a mirror-image map. The host's device
// runs the real engine; the state goes through the room as plain data.
import { DUEL_MAPS, newDuel, step, playerLine } from '../tower-takeover/engine.js';

export const COUNTDOWN = 3;

export function encode(g) {
  return {
    map: g.map, t: g.t, levelT: g.levelT,
    towers: g.towers.map((t) => ({ o: t.owner, u: t.units, g: Math.round(t.grow * 100) / 100 })),
    lines: g.lines.map((l) => ({ f: l.from, to: l.to, o: l.owner, t: Math.round(l.t * 100) / 100 })),
    units: g.units.map((u) => ({ o: u.owner, f: u.from, to: u.to, p: Math.round(u.p * 1000) / 1000 })),
    result: g.result || '', winner: g.winner ?? -1, resultT: g.resultT || 0,
  };
}

export function decode(d) {
  const g = newDuel(d.map || 0);
  g.t = d.t || 0;
  g.levelT = d.levelT || 0;
  (d.towers || []).forEach((t, i) => { if (g.towers[i]) Object.assign(g.towers[i], { owner: t.o, units: t.u, grow: t.g || 0 }); });
  g.lines = (d.lines || []).map((l) => ({ from: l.f, to: l.to, owner: l.o, t: l.t || 0 }));
  g.units = (d.units || []).map((u) => ({ owner: u.o, from: u.f, to: u.to, p: u.p }));
  // work out where each guy is on the road right now
  step(g, 0);
  g.result = d.result || null;
  g.winner = d.winner >= 0 ? d.winner : undefined;
  g.resultT = d.resultT || 0;
  return g;
}

// seats[0] plays as 1 (blue, bottom), seats[1] as 2 (red, top)
export function start(seats, now, rnd = Math.random) {
  const g = newDuel(Math.floor(rnd() * DUEL_MAPS.length));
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
    for (const a of inp.acts || []) if (a.s > (seen[kid] || 0)) { playerLine(g, i + 1, a.f, a.to); seen[kid] = a.s; }
  });
  step(g, Math.min(0.3, Math.max(0, (now - state.at) / 1000)));
  const next = { ...state, ...encode(g), seen, at: now };
  if (g.over || (g.result && g.resultT <= 0)) {
    next.phase = 'done';
    next.winnerKid = g.winner > 0 ? state.seats[g.winner - 1] : '';
  }
  return next;
}

export const seatOf = (state, kid) => (state?.seats || []).indexOf(kid) + 1;
export const won = (state, kid) => !!state?.winnerKid && state.winnerKid === kid;
export function points(state, kid) {
  if (seatOf(state, kid) < 1 || state.phase !== 'done') return 0;
  if (won(state, kid)) return 250;
  return state.winnerKid ? 60 : 120; // lost, or a tie
}
