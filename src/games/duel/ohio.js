// Ohio Survivors co-op for 2 kids. The host's device keeps the real game
// in memory and runs it smoothly; 5 times a second it shares a light
// snapshot (just what's near the kids). Each kid walks on their own device
// and sends where they are, so walking never lags.
import { newGame, step, choose, playerOf, orbitSpots, auraRadius, ENEMIES, WIN_TIME } from '../ohio-survivors/engine.js';

export const COUNTDOWN = 3;
const SEND_EVERY = 200; // ms between snapshots
const NEAR = 700; // only share things this close to a kid
const MAX_GEMS = 150;
const TYPES = Object.keys(ENEMIES);
const r0 = (v) => Math.round(v);
const r1 = (v) => Math.round(v * 10) / 10;

// the host's running games, by match
const live = new Map();
export const liveGame = (key) => live.get(key) || null;

function snapshot(g, base) {
  const near = (o) => g.pls.some((pl) => Math.abs(o.x - pl.p.x) < NEAR && Math.abs(o.y - pl.p.y) < NEAR);
  return {
    ...base,
    t: r1(g.t), kills: g.kills, level: g.level, xp: g.xp, need: g.need, stage: g.stage, stageT: r1(g.stageT), sub: g.phase, pickT: r1(g.pickT || 0),
    score: g.score, won: !!g.won, bossDown: !!g.bossDown, over: !!g.over,
    pls: g.pls.map((pl) => ({
      id: pl.id, x: r1(pl.p.x), y: r1(pl.p.y), hp: r0(pl.p.hp), max: r0(pl.p.max), speed: r0(pl.p.speed), face: pl.p.face, hurt: r1(pl.p.hurt),
      down: pl.down, revive: r1(pl.revive), choices: pl.choices || null,
      weapons: pl.weapons.map((w) => ({ id: w.id, lv: w.lv, ang: r1(w.ang || 0) })), aura: auraRadius(g, pl),
      orbit: orbitSpots(g, pl).map((o) => [r0(o.x), r0(o.y)]),
    })),
    // [type, x, y, hp%, id]
    en: g.enemies.filter(near).map((e) => [TYPES.indexOf(e.type), r0(e.x), r0(e.y), Math.max(0, Math.round((e.hp / e.max) * 100)), e.id]),
    gm: g.gems.filter(near).slice(-MAX_GEMS).map((x) => [r0(x.x), r0(x.y), x.v]),
    sh: g.shots.map((x) => [r0(x.x), r0(x.y), r0(x.vx), r0(x.vy)]),
    pd: g.puddles.map((x) => [r0(x.x), r0(x.y), r0(x.r), r1(x.life)]),
    zp: g.zaps.map((z) => [r0(z.x1), r0(z.y1), r0(z.x2), r0(z.y2)]),
    pp: g.pops.map((q) => [r0(q.x), r0(q.y), r1(q.t), TYPES.indexOf(Object.keys(ENEMIES).find((k) => ENEMIES[k].color === q.color) || 'gnome')]),
    sn: g.snacks.map((x) => [r0(x.x), r0(x.y)]),
  };
}

export function start(seats, now, rnd = Math.random, players = []) {
  const g = newGame(rnd, seats);
  const key = `${now}`;
  live.set(key, { g, last: now, sent: 0 });
  // each kid's character color, so a friend looks like themselves
  const colors = seats.map((id) => players.find((p) => p?.id === id)?.color || null);
  return snapshot(g, { phase: 'countdown', game: key, seats, colors, startAt: now + COUNTDOWN * 1000, at: now });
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
  // the kid who was running the game left: wrap it up with the score so far
  if (!run) return { ...state, phase: 'done', at: now };
  const { g } = run;
  const dt = Math.min(0.25, Math.max(0, (now - run.last) / 1000));
  run.last = now;
  // each kid's own spot (they walk on their own device), and level-up picks
  for (const id of state.seats) {
    const inp = inputs?.[id];
    const pl = playerOf(g, id);
    if (!pl || !inp || inp.game !== state.game) continue;
    if (!pl.down && Number.isFinite(inp.x) && Number.isFinite(inp.y)) {
      // trust it, but no teleporting: at most a bit more than walking speed
      const dx = inp.x - pl.p.x; const dy = inp.y - pl.p.y; const d = Math.hypot(dx, dy);
      const maxStep = pl.p.speed * Math.max(dt, 0.1) * 2.5 + 20;
      const k = d > maxStep ? maxStep / d : 1;
      pl.p.x += dx * k; pl.p.y += dy * k;
      if (inp.face) pl.p.face = Math.sign(inp.face);
    }
    if (g.phase === 'pick' && pl.choices && inp.pick && inp.pick.level === g.level) choose(g, inp.pick.i, pl);
  }
  const n = Math.max(1, Math.ceil(dt / (1 / 30)));
  for (let i = 0; i < n && !g.over; i++) step(g, dt / n, state.seats);
  if (g.over) {
    live.delete(state.game);
    return snapshot(g, { ...state, phase: 'done', at: now });
  }
  if (now - run.sent < SEND_EVERY && g.phase === (state.sub || 'play')) return null;
  run.sent = now;
  return snapshot(g, { ...state, at: now });
}

// The live database drops empty lists and nulls (and can turn a list with a
// gap into an object), so put the shape back before drawing.
const list = (v) => (Array.isArray(v) ? v.filter((x) => x != null) : v && typeof v === 'object' ? Object.values(v) : []);
export function tidy(s) {
  if (!s) return s;
  const seats = list(s.seats);
  const colors = seats.map((_, i) => s.colors?.[i] || null);
  return {
    ...s, seats, colors,
    en: list(s.en), gm: list(s.gm), sh: list(s.sh), pd: list(s.pd), zp: list(s.zp), pp: list(s.pp), sn: list(s.sn),
    pls: list(s.pls).map((pl) => ({
      ...pl, down: !!pl.down, revive: pl.revive || 0, hurt: pl.hurt || 0, aura: pl.aura || 0,
      weapons: list(pl.weapons), orbit: list(pl.orbit).map(list),
      choices: pl.choices ? list(pl.choices) : null,
    })),
  };
}

export const seatOf = (s, kid) => (s?.seats || []).indexOf(kid) + 1;
export const won = (s) => !!s?.won;
export const tie = () => false;
// the whole team gets the same score and tickets
export const points = (s) => Math.min(3000, Math.max(0, Math.round(s?.score || 0)));
export function forfeit(s) { live.delete(s.game); return { ...s, phase: 'done', forfeit: true }; }
export function summary(s) {
  const t = Math.min(WIN_TIME, Math.floor(s.t || 0));
  return `Survived ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · Level ${s.level || 1} · ${s.kills || 0} critters`;
}
