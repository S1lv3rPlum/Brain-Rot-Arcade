import { describe, it, expect } from 'vitest';
import * as live from '../src/games/duel/goat.js';
import * as G from '../src/games/goat-town/engine.js';
import { DUELS } from '../src/games/duel/registry.js';

// What Firebase's live database does to data: no nulls, no empty lists.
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
  return v === null || v === false ? (v === false ? false : undefined) : v;
}

function begin() {
  let now = 1000;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  let s = live.start(['a', 'b'], now, rnd);
  now += 3100;
  s = live.hostTick(s, {}, now);
  return { s, now };
}
const pose = (s, x, z, extra = {}) => ({ game: s.game, zone: s.zc, x, y: 0.6, z, vx: 0, vy: 0, vz: 0, yaw: 0, onGround: true, wear: { animal: 'goat', power: 'none', hat: 'none', glasses: 'none', cape: 'none' }, butt: 0, flips: 0, licks: 0, ...extra });

describe('Goat Town live', () => {
  it('counts down, then runs the town with both goats', () => {
    const { s } = begin();
    expect(s.phase).toBe('play');
    expect(s.st.length).toBeGreaterThan(10);
    expect(s.pp.length).toBeGreaterThan(5);
    expect(s.gp).toHaveLength(2);
  });

  it("a kid's bonk knocks things over on the host, and the team scores", () => {
    let { s, now } = begin();
    const barrel = s.st.find((x) => G.STUFF ? Object.keys(G.STUFF)[x[1]] === 'barrel' : false);
    const [, , bx, , bz] = barrel;
    const inputs = { a: pose(s, bx, bz + 1.3, { yaw: Math.PI }), b: pose(s, 0, 10) };
    now += 125; s = live.hostTick(s, inputs, now) || s;
    inputs.a = { ...inputs.a, butt: 1 };
    for (let i = 0; i < 10; i++) { now += 125; s = live.hostTick(s, inputs, now) || s; }
    expect(s.score).toBeGreaterThan(0);
    expect(live.points(s)).toBe(s.score);
  });

  it('licking grabs things and the snapshot says who holds what', () => {
    let { s, now } = begin();
    const p = s.pp[3];
    const inputs = { a: pose(s, p[1], p[3] - 1.5) };
    // walk over there first (the host catches the goat up over a few updates)
    for (let i = 0; i < 8; i++) { now += 125; s = live.hostTick(s, { a: pose(s, s.pp[3][1], s.pp[3][3] - 1.5) }, now) || s; }
    inputs.a = pose(s, s.pp[3][1], s.pp[3][3] - 1.5, { licks: 1 });
    now += 125; s = live.hostTick(s, inputs, now) || s;
    expect(s.tg[0]).toBeTruthy();
    // still holding on the next update; a second tap lets go
    now += 125; s = live.hostTick(s, inputs, now) || s;
    expect(s.tg[0]).toBeTruthy();
    inputs.a = { ...inputs.a, licks: 2 };
    now += 125; s = live.hostTick(s, inputs, now) || s;
    expect(s.tg[0]).toBeFalsy();
  });

  it('standing on the rocket pad takes both goats to space', () => {
    let { s, now } = begin();
    const inputs = { a: pose(s, G.PADS.town.x, G.PADS.town.z), b: pose(s, 0, 10) };
    for (let i = 0; i < 60 && s.zone === 'town'; i++) { now += 125; s = live.hostTick(s, inputs, now) || s; }
    expect(s.zone).toBe('space');
    expect(s.zc).toBe(1);
    // old poses from before the trip are ignored until the kid arrives
    const before = s.gp[0].slice(0, 3);
    now += 125; s = live.hostTick(s, inputs, now) || s;
    expect(s.gp[0].slice(0, 3)).toEqual(before);
  });

  it('no teleporting goats', () => {
    let { s, now } = begin();
    now += 125; s = live.hostTick(s, { a: pose(s, 0, 10) }, now) || s;
    now += 125; s = live.hostTick(s, { a: pose(s, 500, 500) }, now) || s;
    expect(Math.hypot(s.gp[0][0], s.gp[0][2])).toBeLessThan(30);
  });

  it('ends after 5 minutes with a shared score', () => {
    let { s, now } = begin();
    for (let i = 0; i < 1300 && s.phase === 'play'; i++) { now += 250; s = live.hostTick(s, {}, now) || s; }
    expect(s.phase).toBe('done');
    expect(live.summary(s)).toMatch(/together/);
    expect(live.won(s)).toBe(true);
  });

  it('survives the live database dropping empty lists', () => {
    const { s } = begin();
    const sent = likeRtdb(s);
    const t = live.tidy(sent);
    expect(Array.isArray(t.st)).toBe(true);
    expect(Array.isArray(t.pops)).toBe(true);
    expect(t.tg).toEqual([0, 0]);
    expect(t.pp[0]).toHaveLength(11);
    // a person with nothing to say keeps their spot in the list
    expect(typeof t.pp[0][10] === 'string' || t.pp[0][10] === undefined).toBe(true);
  });

  it('updates stay small', () => {
    const { s } = begin();
    expect(JSON.stringify(s).length).toBeLessThan(8000);
  });

  it('is set up as a team-up game', () => {
    expect(DUELS['goat-town'].modes.map((m) => m.id)).toEqual(['team']);
  });
});
