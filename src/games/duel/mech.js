// Mech Mayhem live: 1v1 arena (first to 2 knockouts) or team vs robot waves.
// The host's device runs the fight; each kid's mech walks on their own device
// and sends where it is, what it's firing, and its gadget and slam counts.
import { newBattle, step, slam, remakeMech, BOTS, HALF } from '../mech-mayhem/engine.js';
import { DEFAULT_BUILD, SLOTS, COLORS, PATTERNS, DECALS, MECH_NAMES, typeOfSlot, MAX_LV, garageFromSave, garageToSave } from '../mech-mayhem/parts.js';
import { updateKid } from '../../lib/api.js';

export const COUNTDOWN = 3;
export const ROUND_TIME = 90;
export const WIN_ROUNDS = 2;
const SEND_EVERY = 110;
const BOT_KINDS = Object.keys(BOTS);
const SHOT_KINDS = ['bolt', 'rocket', 'plasma', 'homing', 'enemy', 'bubble', 'toast'];
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;

// a kid's build, checked (parts that exist, levels 1..5)
export function cleanBuild(b) {
  const out = { ...DEFAULT_BUILD, paint: { ...DEFAULT_BUILD.paint } };
  if (!b || typeof b !== 'object') return out;
  for (const slot of Object.keys(SLOTS)) if (SLOTS[slot][b[slot]]) out[slot] = b[slot];
  const p = b.paint || {};
  if (COLORS.includes(p.main)) out.paint.main = p.main;
  if (COLORS.includes(p.accent)) out.paint.accent = p.accent;
  if (PATTERNS[p.pattern]) out.paint.pattern = p.pattern;
  if (DECALS.includes(p.decal)) out.paint.decal = p.decal;
  if (MECH_NAMES.includes(p.name)) out.paint.name = p.name;
  return out;
}
export function cleanLevels(build, lv) {
  const out = {};
  for (const slot of Object.keys(SLOTS)) {
    const key = `${typeOfSlot(slot)}:${build[slot]}`;
    const v = Number(lv?.[key]);
    if (v >= 1) out[key] = Math.min(MAX_LV, Math.floor(v));
  }
  return out;
}

const live = new Map();
export const liveGame = (key) => live.get(key) || null;
const spawnZ = (mode, i) => (mode === 'vs' ? (i ? -16 : 16) : 14);

function snapshot(run, base) {
  const { g } = run;
  return {
    ...base,
    t: r1(g.t), wave: g.wave, score: Math.round(g.score), coins: g.coins, kills: g.kills, boss: g.bossName || '',
    round: run.round, wins: run.wins, rc: run.rc, roundT: r1(run.roundT), pause: r1(run.pause), lastWinner: run.lastWinner,
    // [x, z, y, yaw, aim, hp, max, shield(0/1), alive(0/1), beamL, beamR]
    ms: g.mechs.map((m) => [r2(m.x), r2(m.z), r2(m.y || 0), r2(m.yaw), r2(m.aim), Math.ceil(m.hp), m.max, m.shieldT > 0 ? 1 : 0, m.alive ? 1 : 0, m.beamL || 0, m.beamR || 0]),
    bd: run.builds,
    bots: g.bots.map((b) => [b.id, BOT_KINDS.indexOf(b.kind), r1(b.x), r1(b.y || 0), r1(b.z), r1(b.yaw), Math.round((b.hp / b.max) * 100), b.hurt > 0 ? 1 : 0]),
    sh: g.shots.filter((x) => !(x.delay > 0)).slice(-80).map((x) => [r1(x.x), r1(x.y), r1(x.z), SHOT_KINDS.indexOf(x.kind)]),
    bm: g.booms.map((b) => [r1(b.x), r1(b.y || 0.5), r1(b.z), r1(b.r), r2(b.t)]),
    rg: g.rings.map((r) => [r1(r.x), r1(r.z), r1(r.r)]),
    dr: g.drops.map((d) => [r1(d.x), r1(d.z)]),
    pops: g.pops.slice(-6).map((p) => [p.text, r1(p.x), r1(p.z), r1(p.y), r1(p.t), p.big ? 1 : 0]),
  };
}

export function start(seats, now, rnd = Math.random, players = []) {
  const mode = players.find((p) => p?.mode)?.mode === 'team' ? 'team' : 'vs';
  const builds = seats.map(() => DEFAULT_BUILD);
  const g = newBattle(seats.map((id, i) => ({ id, build: DEFAULT_BUILD, team: mode === 'vs' ? i : 0, z: spawnZ(mode, i) })), rnd, { waves: mode === 'team' });
  for (const m of g.mechs) m.remote = true;
  const key = `${now}`;
  const run = { g, mode, seats, builds, got: seats.map(() => false), counts: seats.map(() => ({ gadget: 0, slam: 0 })), round: 1, wins: [0, 0], rc: 0, roundT: ROUND_TIME, pause: 0, lastWinner: -1, last: now, sent: 0 };
  live.set(key, run);
  return snapshot(run, { phase: 'countdown', mode, game: key, seats, startAt: now + COUNTDOWN * 1000, at: now });
}

// put both mechs back at the start, full health
function newRound(run) {
  const { g } = run;
  g.mechs.forEach((m, i) => {
    Object.assign(m, { x: run.seats.length > 1 ? (i - 0.5) * 5 : 0, z: spawnZ(run.mode, i), y: 0, vy: 0, hp: m.max, alive: true, shieldT: 0, healT: 0, cdL: 0, cdR: 0, cdG: 0, yaw: i ? 0 : Math.PI });
  });
  g.shots = []; g.booms = []; g.rings = []; g.drops = [];
  run.rc += 1; run.roundT = ROUND_TIME;
}

export function hostTick(state, inputs, now) {
  const run = live.get(state.game);
  if (state.phase === 'countdown') {
    if (now < state.startAt) return null;
    if (run) run.last = now;
    return { ...state, phase: 'play', at: now };
  }
  if (state.phase !== 'play') return null;
  if (!run) return { ...state, phase: 'done', at: now };
  const { g } = run;
  const dt = Math.min(0.25, Math.max(0, (now - run.last) / 1000));
  run.last = now;
  const fire = {};
  run.seats.forEach((id, i) => {
    const inp = inputs?.[id];
    if (!inp || inp.game !== state.game) return;
    // their mech, the way they built it (once)
    if (!run.got[i] && inp.build) {
      const build = cleanBuild(inp.build);
      run.builds = run.builds.map((b, j) => (j === i ? build : b));
      remakeMech(g, i, { id, build, levels: cleanLevels(build, inp.levels), team: run.mode === 'vs' ? i : 0, z: spawnZ(run.mode, i) }, run.seats.length);
      g.mechs[i].remote = true;
      run.got[i] = true;
    }
    const m = g.mechs[i];
    if (inp.rc !== run.rc) return; // still on the last round
    if (m.alive && run.pause <= 0) {
      const nx = Number.isFinite(inp.x) ? inp.x : m.x; const nz = Number.isFinite(inp.z) ? inp.z : m.z;
      const d = Math.hypot(nx - m.x, nz - m.z); const k = d > 6 ? 6 / d : 1; // no teleporting
      m.x = Math.max(-HALF, Math.min(HALF, m.x + (nx - m.x) * k)); m.z = Math.max(-HALF, Math.min(HALF, m.z + (nz - m.z) * k));
      m.y = Math.max(0, Math.min(12, Number(inp.y) || 0)); m.yaw = Number.isFinite(inp.yaw) ? inp.yaw : m.yaw;
    }
    const c = run.counts[i];
    const gadget = (inp.gadget || 0) > c.gadget; c.gadget = inp.gadget || 0;
    if ((inp.slam || 0) > c.slam) { if (m.alive) slam(g, m); } c.slam = inp.slam || 0;
    fire[id] = { fireL: !!inp.fireL && run.pause <= 0, fireR: !!inp.fireR && run.pause <= 0, gadget: gadget && run.pause <= 0 };
  });
  if (run.pause > 0) {
    run.pause -= dt;
    if (run.pause <= 0) newRound(run);
  } else {
    step(g, fire, dt);
    if (run.mode === 'vs') {
      run.roundT -= dt;
      const down = g.mechs.map((m) => !m.alive);
      let winner = -1;
      if (down[0] && !down[1]) winner = 1; else if (down[1] && !down[0]) winner = 0;
      else if (run.roundT <= 0 || (down[0] && down[1])) {
        const left = g.mechs.map((m) => m.hp / m.max);
        winner = left[0] === left[1] ? -2 : left[0] > left[1] ? 0 : 1;
      }
      if (winner !== -1) {
        if (winner >= 0) run.wins = run.wins.map((w, i) => (i === winner ? w + 1 : w));
        run.lastWinner = winner;
        if (Math.max(...run.wins) >= WIN_ROUNDS) { live.delete(state.game); return snapshot(run, { ...state, phase: 'done', at: now }); }
        run.round += 1; run.pause = 3;
      }
    } else {
      // team: a downed friend gets back up when a new wave starts
      for (const ev of g.events) if (ev.type === 'wave') for (const m of g.mechs) if (!m.alive && g.mechs.some((o) => o.alive)) { m.alive = true; m.hp = m.max * 0.5; }
      g.events = [];
      if (g.over) { live.delete(state.game); return snapshot(run, { ...state, phase: 'done', at: now }); }
    }
    if (run.mode === 'vs') g.events = [];
  }
  if (now - run.sent < SEND_EVERY && run.rc === state.rc && run.round === state.round) return null;
  run.sent = now;
  return snapshot(run, { ...state, at: now });
}

// The live database drops empty lists and nulls; put the shape back.
const list = (v) => (Array.isArray(v) ? v.filter((x) => x != null) : v && typeof v === 'object' ? Object.values(v) : []);
export function tidy(s) {
  if (!s) return s;
  const seats = list(s.seats);
  return {
    ...s, seats, wins: [s.wins?.[0] || 0, s.wins?.[1] || 0], rc: s.rc || 0, pause: s.pause || 0, boss: s.boss || '',
    ms: list(s.ms).map(list), bd: seats.map((_, i) => cleanBuild(s.bd?.[i])),
    bots: list(s.bots).map(list), sh: list(s.sh).map(list), bm: list(s.bm).map(list), rg: list(s.rg).map(list), dr: list(s.dr).map(list), pops: list(s.pops).map(list),
  };
}

const seatIdx = (s, kid) => (s?.seats || []).indexOf(kid);
export const seatOf = (s, kid) => seatIdx(s, kid) + 1;
export function won(s, kid) {
  if (s?.mode === 'team') return (s.wave || 0) >= 5;
  const i = seatIdx(s, kid);
  if (s?.forfeit) return i >= 0;
  return i >= 0 && (s.wins?.[i] || 0) >= WIN_ROUNDS;
}
export const tie = () => false;
export function points(s, kid) {
  if (s?.mode === 'team') return Math.min(3000, Math.max(0, Math.round(s?.score || 0)));
  return won(s, kid) ? 1200 : 500;
}
export function forfeit(s) { live.delete(s.game); return { ...s, phase: 'done', forfeit: true }; }
export function summary(s, kid, names = []) {
  if (s?.mode === 'team') return `Made it to wave ${s.wave || 1} together · ${s.kills || 0} robots · +${s.coins || 0} 🪙 each`;
  return `${names[0] || 'P1'} ${s.wins?.[0] || 0} – ${s.wins?.[1] || 0} ${names[1] || 'P2'}`;
}
// coins each kid takes home
export const coinsFor = (s, kid) => (s?.mode === 'team' ? s.coins || 0 : won(s, kid) ? 60 : 30);
export function reward(s, kid, household) {
  if (!kid) return;
  const gs = garageFromSave(kid.mech);
  gs.coins += coinsFor(s, kid.id);
  updateKid(household, kid.id, { mech: garageToSave(gs) }).catch(() => {});
}
