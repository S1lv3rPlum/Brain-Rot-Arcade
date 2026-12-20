import { describe, it, expect } from 'vitest';
import * as live from '../src/games/duel/mech.js';
import { DEFAULT_BUILD } from '../src/games/mech-mayhem/parts.js';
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
const laser = { ...DEFAULT_BUILD, left: 'laser', right: 'laser', paint: { ...DEFAULT_BUILD.paint, main: '#e8402f' } };
function begin(mode) {
  let now = 1000;
  let s = live.start(['a', 'b'], now, Math.random, [{ id: 'a', mode }, { id: 'b', mode }]);
  now += 3100;
  s = live.hostTick(s, {}, now);
  return { s, now };
}
const inp = (s, x, z, extra = {}) => ({ game: s.game, rc: s.rc, x, z, y: 0, yaw: 0, fireL: false, fireR: false, gadget: 0, slam: 0, build: DEFAULT_BUILD, levels: {}, ...extra });
const tick = (st, inputs, n = 1) => { let { s, now } = st; for (let i = 0; i < n; i++) { now += 110; s = live.hostTick(s, inputs(s), now) || s; } return { s, now }; };

describe('Mech Mayhem live', () => {
  it('1v1: mechs start on opposite sides with no robots', () => {
    const { s } = begin('vs');
    expect(s.mode).toBe('vs');
    expect(s.ms[0][1]).toBeGreaterThan(0);
    expect(s.ms[1][1]).toBeLessThan(0);
    expect(s.bots).toEqual([]);
  });

  it("uses each kid's own build", () => {
    let st = begin('vs');
    st = tick(st, (s) => ({ a: inp(s, 0, 16, { build: laser, levels: { 'weapon:laser': 3 } }), b: inp(s, 0, -16) }));
    expect(st.s.bd[0].left).toBe('laser');
    expect(st.s.bd[0].paint.main).toBe('#e8402f');
    expect(st.s.bd[1].left).toBe('blaster');
  });

  it('firing hurts the other mech, and a knockout wins the round', () => {
    let st = begin('vs');
    // stand close and fire everything
    st = tick(st, (s) => ({ a: inp(s, 0, 6, { fireL: true, fireR: true, build: laser }), b: inp(s, 0, -6) }), 100);
    expect(st.s.wins[0]).toBeGreaterThanOrEqual(1);
  });

  it('first to 2 rounds wins the match', () => {
    let st = begin('vs');
    for (let i = 0; i < 600 && st.s.phase === 'play'; i++) st = tick(st, (s) => ({ a: inp(s, 0, 6, { fireL: true, fireR: true, build: laser }), b: inp(s, 0, -6) }));
    expect(st.s.phase).toBe('done');
    expect(live.won(st.s, 'a')).toBe(true);
    expect(live.won(st.s, 'b')).toBe(false);
    expect(live.points(st.s, 'a')).toBeGreaterThan(live.points(st.s, 'b'));
    expect(live.summary(st.s, 'a', ['Leroy', 'Mia'])).toBe('Leroy 2 – 0 Mia');
    expect(live.coinsFor(st.s, 'a')).toBe(60);
  });

  it('time running out goes to whoever has more health', () => {
    let st = begin('vs');
    st = tick(st, (s) => ({ a: inp(s, 0, 16), b: inp(s, 0, -16) }));
    const g = live.liveGame(st.s.game).g;
    g.mechs[1].hp = 10;
    st = tick(st, (s) => ({ a: inp(s, 30, 16), b: inp(s, -30, -16) }), Math.ceil(live.ROUND_TIME / 0.11) + 5);
    expect(st.s.wins[0]).toBe(1);
  });

  it('no teleporting', () => {
    let st = begin('vs');
    st = tick(st, (s) => ({ a: inp(s, 0, 16) }));
    st = tick(st, (s) => ({ a: inp(s, 38, -38) }));
    expect(Math.hypot(st.s.ms[0][0], st.s.ms[0][1] - 16)).toBeLessThanOrEqual(6.01);
  });

  it('team: robot waves come, and a downed friend gets back up next wave', () => {
    let st = begin('team');
    st = tick(st, (s) => ({ a: inp(s, -3, 14, { fireL: true, fireR: true }), b: inp(s, 3, 14, { fireL: true, fireR: true }) }), 60);
    expect(st.s.wave).toBeGreaterThanOrEqual(1);
    expect(st.s.bots.length + st.s.kills).toBeGreaterThan(0);
    const g = live.liveGame(st.s.game).g;
    g.mechs[1].alive = false; g.mechs[1].hp = 0;
    g.bots = []; g.toSpawn = [];
    st = tick(st, (s) => ({ a: inp(s, -3, 14), b: inp(s, 3, 14) }), 60);
    expect(st.s.ms[1][8]).toBe(1);
  });

  it('team: done when both mechs are down', () => {
    let st = begin('team');
    st = tick(st, (s) => ({ a: inp(s, -3, 14), b: inp(s, 3, 14) }));
    const g = live.liveGame(st.s.game).g;
    for (const m of g.mechs) { m.alive = false; m.hp = 0; }
    st = tick(st, (s) => ({ a: inp(s, -3, 14), b: inp(s, 3, 14) }), 3);
    expect(st.s.phase).toBe('done');
    expect(live.summary(st.s)).toMatch(/together/);
  });

  it('survives the live database, and stays small', () => {
    const { s } = begin('vs');
    const t = live.tidy(likeRtdb(s));
    expect(t.bots).toEqual([]);
    expect(t.sh).toEqual([]);
    expect(t.wins).toEqual([0, 0]);
    expect(t.bd[0].legs).toBe('walker');
    expect(JSON.stringify(s).length).toBeLessThan(6000);
  });

  it('bad builds from a device are cleaned up', () => {
    const b = live.cleanBuild({ legs: 'rocketboots', left: 'laser', paint: { main: 'red', name: 'hax' } });
    expect(b.legs).toBe('walker');
    expect(b.left).toBe('laser');
    expect(b.paint.main).toBe(DEFAULT_BUILD.paint.main);
    expect(live.cleanLevels(b, { 'weapon:laser': 99 })['weapon:laser']).toBe(5);
  });

  it('has both modes', () => {
    expect(DUELS['mech-mayhem'].modes.map((m) => m.id)).toEqual(['vs', 'team']);
  });
});
