import { describe, it, expect } from 'vitest';
import * as live from '../src/games/duel/mow.js';
import * as E from '../src/games/mow-town/engine.js';
import { LAWNS } from '../src/games/mow-town/shop.js';
import { DUELS } from '../src/games/duel/registry.js';

function likeRtdb(v) {
  if (Array.isArray(v)) {
    const kept = v.map(likeRtdb);
    if (kept.every((x) => x === undefined)) return undefined;
    if (kept.some((x) => x === undefined)) return Object.fromEntries(kept.map((x, i) => [i, x]).filter(([, x]) => x !== undefined));
    return kept;
  }
  if (v && typeof v === 'object') {
    const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, likeRtdb(x)]).filter(([, x]) => x !== undefined));
    return Object.keys(o).length ? o : undefined;
  }
  return v === null ? undefined : v;
}
function begin(lawn = 'grandma') {
  let now = 1000;
  let s = live.start(['a', 'b'], now, Math.random, [{ id: 'a', mode: lawn }]);
  now += 3100;
  s = live.hostTick(s, {}, now);
  return { s, now };
}
const inp = (s, x, z, extra = {}) => ({ game: s.game, x, z, yaw: Math.PI / 2, speed: 3, look: { mower: 'push' }, ...extra });

describe('Mow Town live', () => {
  it('the lawn travels as short text and merges back', () => {
    const lawn = LAWNS[2];
    const host = E.newJob(lawn, [{ id: 'a', st: { width: 1, speed: 3, turn: 3, bag: 9999 } }]);
    for (let i = 0; i < 60; i++) E.step(host, { a: { mx: 0, mz: -1 } }, 1 / 30);
    const text = live.encodeLawn(host);
    expect(text.length).toBeLessThan(host.h.length / 3);
    const mine = E.newJob(lawn, [{ id: 'b', st: { width: 1, speed: 3, turn: 3, bag: 9999 } }]);
    expect(live.mergeLawn(mine, text)).toBe(host.cut);
    expect(mine.cut).toBe(host.cut);
    expect(Array.from(mine.dir)).toEqual(Array.from(host.dir));
    // never un-mows what I mowed myself
    mine.h[0] = 0; mine.kind[0] = 0;
    live.mergeLawn(mine, text);
    expect(mine.h[0]).toBe(0);
  });

  it('both mowers mow the shared lawn', () => {
    let { s, now } = begin();
    for (let i = 0; i < 25; i++) {
      now += 200;
      const x = -5 + i * 0.4;
      s = live.hostTick(s, { a: inp(s, x, -3), b: inp(s, x, 3) }, now) || s;
    }
    expect(s.prog).toBeGreaterThan(0.05);
    const g = live.liveGame(s.game).g;
    const half = (z0, z1) => { let n = 0; for (let k = 0; k < g.h.length; k++) { const c = E.cellCenter(g, k % g.nx, Math.floor(k / g.nx)); if (!g.h[k] && g.kind[k] === 0 && c.z > z0 && c.z < z1) n += 1; } return n; };
    expect(half(-4, -2)).toBeGreaterThan(10);
    expect(half(2, 4)).toBeGreaterThan(10);
  });

  it("uses each kid's own mower", () => {
    let { s, now } = begin();
    now += 200;
    s = live.hostTick(s, { a: inp(s, 0, 0, { look: { mower: 'mega', color: '#3c7ae0', hat: 'crown' } }) }, now) || s;
    expect(s.looks[0].mower).toBe('mega');
    expect(live.liveGame(s.game).g.mowers[0].st.width).toBeGreaterThan(2);
    expect(live.cleanLook({ mower: 'rocket', color: 'nope' }).mower).toBe('push');
  });

  it('finishing ends the job with a shared grade, and coins for both', () => {
    let { s, now } = begin();
    const g = live.liveGame(s.game).g;
    for (let k = 0; k < g.h.length; k++) if (g.kind[k] === 0 && k % 20) { g.h[k] = 0; g.dir[k] = 0; g.cut += 1; }
    now += 200;
    s = live.hostTick(s, { a: inp(s, 0, 0, { finish: true }) }, now) || s;
    expect(s.phase).toBe('done');
    expect(s.grade.coins).toBeGreaterThan(0);
    expect(live.points(s)).toBe(s.grade.coins);
    expect(live.summary(s)).toMatch(/each/);
  });

  it("can't finish before 90%", () => {
    let { s, now } = begin();
    now += 200;
    s = live.hostTick(s, { a: inp(s, 0, 0, { finish: true }) }, now) || s;
    expect(s.phase).toBe('play');
  });

  it('survives the live database, and stays small', () => {
    const { s } = begin('golf');
    const t = live.tidy(likeRtdb(s));
    expect(Array.isArray(t.ms)).toBe(true);
    expect(t.looks[0].mower).toBe('push');
    expect(JSON.stringify(s).length).toBeLessThan(5000);
  });

  it('every lawn is a mode', () => {
    expect(DUELS['mow-town'].modes.map((m) => m.id)).toEqual(LAWNS.map((l) => l.id));
  });
});
