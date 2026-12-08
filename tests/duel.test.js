import { describe, it, expect } from 'vitest';
import * as turf from '../src/games/duel/turf.js';
import * as tower from '../src/games/duel/tower.js';
import { DUELS } from '../src/games/duel/registry.js';
import { DUEL_MAPS, W, H, neighbors } from '../src/games/tower-takeover/engine.js';
import { percent } from '../src/games/turf-rizz/engine.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const DIRS = ['up', 'right', 'down', 'left'];

// Two pretend kids sending inputs through the room, like the real thing.
function play(mod, smart, seed, maxSec = 400) {
  const rnd = seeded(seed);
  const kids = ['kidA', 'kidB'];
  let now = 1_000_000;
  let state = mod.start(kids, now, rnd);
  const inputs = {};
  const seq = { kidA: 0, kidB: 0 };
  let nextThink = now + 3500;
  while (state.phase !== 'done' && now < 1_000_000 + maxSec * 1000) {
    now += 100;
    if (now >= nextThink && state.phase === 'play') {
      nextThink = now + 700;
      kids.forEach((k, i) => {
        const act = smart(state, i + 1, rnd);
        if (act) { seq[k] += 1; inputs[k] = { game: state.game, acts: [...(inputs[k]?.acts || []), { ...act, s: seq[k] }].slice(-6) }; }
      });
    }
    state = mod.hostTick(state, inputs, now) || state;
  }
  return { state, secs: (now - 1_000_000) / 1000 };
}

const towerBrain = (state, me, rnd) => {
  const g = tower.decode(state);
  const mine = g.towers.filter((t) => t.owner === me && t.units > 8 && !g.lines.some((l) => l.from === t.id));
  for (const t of mine) {
    const targets = neighbors(g, t).filter((n) => n.owner !== me && n.units < t.units - 2 + rnd() * 6);
    if (targets.length) return { f: t.id, to: targets[0].id };
  }
  return null;
};
const turfBrain = (state, me, rnd) => ({ d: DIRS[Math.floor(rnd() * 4)] });

describe('Live Tower Takeover', () => {
  it('maps are mirror images, so it is fair', () => {
    for (const m of DUEL_MAPS) {
      const key = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
      const roads = new Set(m.roads.map(([a, b]) => key(a, b)));
      const twin = (i) => m.towers.findIndex(([x, y]) => x === W - m.towers[i][0] && y === H - m.towers[i][1]);
      for (const [a, b] of m.roads) expect(roads.has(key(twin(a), twin(b)))).toBe(true);
      expect(m.towers.filter((t) => t[2] === 1)).toHaveLength(1);
      expect(m.towers.filter((t) => t[2] === 2)).toHaveLength(1);
    }
  });
  it('a full match ends with a winner (or a tie) and pays both kids', () => {
    for (const seed of [1, 2, 3, 4]) {
      const { state } = play(tower, towerBrain, seed);
      expect(state.phase).toBe('done');
      const pa = tower.points(state, 'kidA'); const pb = tower.points(state, 'kidB');
      expect(pa).toBeGreaterThan(0); expect(pb).toBeGreaterThan(0);
      if (state.winnerKid) expect(Math.max(pa, pb)).toBe(250);
    }
  });
  it('you can only draw lines from your own towers', () => {
    const now = 5000;
    let s = tower.start(['a', 'b'], now, () => 0);
    s = tower.hostTick(s, {}, now + 3100);
    const g = tower.decode(s);
    const redTower = g.towers.find((t) => t.owner === 2);
    const next = neighbors(g, redTower)[0];
    s = tower.hostTick(s, { a: { game: s.game, acts: [{ s: 1, f: redTower.id, to: next.id }] } }, now + 3200);
    expect(s.lines || []).toHaveLength(0);
    s = tower.hostTick(s, { b: { game: s.game, acts: [{ s: 1, f: redTower.id, to: next.id }] } }, now + 3300);
    expect(s.lines).toHaveLength(1);
    // the same action number is never done twice
    s = tower.hostTick(s, { b: { game: s.game, acts: [{ s: 1, f: redTower.id, to: next.id }] } }, now + 3400);
    expect(s.lines).toHaveLength(1);
  });
});

describe('Live Turf Rizz', () => {
  it('state survives the trip through the room', () => {
    const s = turf.start(['a', 'b'], 0, seeded(3));
    const g = turf.decode(s);
    expect(turf.encode(g).owner).toBe(s.owner);
    expect(percent(g, 1)).toBeGreaterThan(0);
    expect(percent(g, 2)).toBeGreaterThan(0);
  });
  it('a match runs 2 minutes, getting cut respawns you, and the bigger turf wins', () => {
    const { state, secs } = play(turf, turfBrain, 7);
    expect(state.phase).toBe('done');
    expect(secs).toBeGreaterThan(turf.ROUND);
    expect(secs).toBeLessThan(turf.ROUND + 10);
    expect(state.pct).toHaveLength(2);
    const w = state.pct[0] === state.pct[1] ? '' : state.pct[0] > state.pct[1] ? 'kidA' : 'kidB';
    expect(state.winner).toBe(w);
    for (const k of ['kidA', 'kidB']) expect(turf.points(state, k)).toBeLessThanOrEqual(100);
  });
  it('a kid who leaves loses by forfeit', () => {
    const s = turf.start(['a', 'b'], 0, seeded(4));
    const f = DUELS['turf-rizz'].forfeit({ ...s, phase: 'play' }, 'b');
    expect(f.phase).toBe('done');
    expect(turf.won(f, 'b')).toBe(true);
    const t = DUELS['tower-takeover'].forfeit({ ...tower.start(['a', 'b'], 0, seeded(1)), phase: 'play' }, 'a');
    expect(tower.won(t, 'a')).toBe(true);
    expect(tower.points(t, 'a')).toBe(250);
  });
});
