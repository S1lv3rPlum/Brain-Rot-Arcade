// Goat Town live: two goats, one town. The host's device runs the town (stuff,
// people, chaos) and shares a light snapshot ~8 times a second. Each kid's
// goat walks on their own device and sends where it is and what it did.
import { newLiveGame, hostStep, STUFF } from '../goat-town/engine.js';

export const COUNTDOWN = 3;
export const MATCH_TIME = 300; // 5 minutes of chaos together
const SEND_EVERY = 125;
const KINDS = Object.keys(STUFF);
const r2 = (v) => Math.round(v * 100) / 100;
const r1 = (v) => Math.round(v * 10) / 10;
const STATE = { walk: 0, flop: 1, up: 2 };

const live = new Map();
export const liveGame = (key) => live.get(key) || null;

function snapshot(g, base) {
  return {
    ...base,
    t: r1(g.t), score: Math.round(g.score), mult: g.mult, zone: g.zone, zc: g.zoneChanged, launch: r1(g.launch),
    // [id, kind, x, y, z, rx, ry, rz]
    st: g.stuff.map((s) => [s.id, KINDS.indexOf(s.kind), r2(s.x), r2(s.y), r2(s.z), r1(s.rx), r1(s.ry), r1(s.rz)]),
    // [id, x, y, z, state, tilt, tiltAxis, face, color, flags(1 mayor, 2 alien), say]
    pp: g.people.map((p) => [p.id, r2(p.x), r2(p.y), r2(p.z), STATE[p.state] ?? 0, r1(p.tilt), r1(p.tiltAxis), r1(p.face), p.color, (p.mayor ? 1 : 0) + (p.alien ? 2 : 0), p.sayT > 0 ? p.say : '']),
    // each goat's tongue: what it's holding
    tg: g.goats.map((gt) => gt.tongue || 0),
    // each goat: [x, y, z, yaw, flip, flags(1 rolling, 2 skating, 4 bonking, 8 jetting), 'animal,power,hat,glasses,cape']
    gp: g.goats.map((gt) => [r2(gt.x), r2(gt.y), r2(gt.z), r2(gt.yaw), r2(gt.flip), (gt.rolling ? 1 : 0) + (gt.skating ? 2 : 0) + (gt.butting > 0 ? 4 : 0) + (gt.jetting ? 8 : 0),
      gt.wear ? [gt.wear.animal, gt.wear.power, gt.wear.hat, gt.wear.glasses, gt.wear.cape].join(',') : 'goat,none,none,none,none']),
    pops: g.pops.slice(-6).map((p) => [p.text, r1(p.x), r1(p.y), r1(p.z), r1(p.t), p.big ? 1 : 0]),
  };
}

export function start(seats, now, rnd = Math.random) {
  const g = newLiveGame(seats, rnd);
  const key = `${now}`;
  live.set(key, { g, last: now, sent: 0 });
  return snapshot(g, { phase: 'countdown', game: key, seats, startAt: now + COUNTDOWN * 1000, at: now });
}

export function hostTick(state, inputs, now) {
  if (state.phase === 'countdown') {
    if (now < state.startAt) return null;
    const run = live.get(state.game);
    if (run) run.last = now;
    return { ...state, phase: 'play', at: now };
  }
  if (state.phase !== 'play') return null;
  const run = live.get(state.game);
  if (!run) return { ...state, phase: 'done', at: now };
  const { g } = run;
  const dt = Math.min(0.25, Math.max(0, (now - run.last) / 1000));
  run.last = now;
  const mine = {};
  for (const id of state.seats) { const inp = inputs?.[id]; if (inp && inp.game === state.game) mine[id] = inp; }
  hostStep(g, mine, dt);
  if (g.t >= MATCH_TIME) {
    live.delete(state.game);
    return snapshot(g, { ...state, phase: 'done', at: now });
  }
  if (now - run.sent < SEND_EVERY && g.zoneChanged === state.zc) return null;
  run.sent = now;
  return snapshot(g, { ...state, at: now });
}

// The live database drops empty lists and nulls; put the shape back.
const list = (v) => (Array.isArray(v) ? v.filter((x) => x != null) : v && typeof v === 'object' ? Object.values(v) : []);
export function tidy(s) {
  if (!s) return s;
  return {
    ...s, seats: list(s.seats), st: list(s.st).map(list), pp: list(s.pp).map(list), pops: list(s.pops).map(list),
    tg: list(s.seats).map((_, i) => (s.tg ? s.tg[i] || 0 : 0)), gp: list(s.gp).map(list), zc: s.zc || 0, launch: s.launch || 0, score: s.score || 0, mult: s.mult || 1,
  };
}

export const seatOf = (s, kid) => (s?.seats || []).indexOf(kid) + 1;
export const won = () => true; // everyone wins at chaos
export const tie = () => false;
export const points = (s) => Math.min(6000, Math.max(0, Math.round(s?.score || 0)));
export function forfeit(s) { live.delete(s.game); return { ...s, phase: 'done', forfeit: true }; }
export function summary(s) {
  const t = Math.min(MATCH_TIME, Math.floor(s.t || 0));
  return `${(s.score || 0).toLocaleString()} chaos points together in ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
