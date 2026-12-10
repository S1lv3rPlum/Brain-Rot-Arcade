import { describe, it, expect } from 'vitest';
import * as O from '../src/games/ohio-survivors/engine.js';
import * as coop from '../src/games/duel/ohio.js';
import { seeded } from '../src/games/duel/seed.js';
import { DUELS } from '../src/games/duel/registry.js';

const two = (seed = 1) => O.newGame(seeded(seed), ['a', 'b']);

describe('Ohio Survivors co-op rules', () => {
  it('gives each kid their own character, weapons and upgrades', () => {
    const g = two();
    expect(g.coop).toBe(true);
    expect(g.pls.map((pl) => pl.id)).toEqual(['a', 'b']);
    g.pls[0].weapons.push({ id: 'zap', lv: 1, cd: 0 });
    expect(g.pls[1].weapons).toHaveLength(1);
    expect(g.pls[0].p).not.toBe(g.pls[1].p);
  });

  it('solo still works through the shortcuts', () => {
    const g = O.newGame(seeded(2));
    expect(g.coop).toBe(false);
    expect(g.p).toBe(g.pls[0].p);
    g.move = { x: 1, y: 0 };
    O.step(g, 0.5);
    expect(g.p.x).toBeGreaterThan(50);
  });

  it('critters go after the closest kid', () => {
    const g = two();
    g.pls[0].p.x = -1000; g.pls[1].p.x = 1000;
    g.enemies.push({ id: 99, type: 'gnome', x: 900, y: 0, hp: 9999, max: 9999, slow: 0, hitBy: {}, flash: 0 });
    O.step(g, 0.2, ['a', 'b']);
    const e = g.enemies.find((q) => q.id === 99);
    expect(e.x).toBeGreaterThan(900);
  });

  it('knocks a kid down instead of ending, and a friend standing close brings them back', () => {
    const g = two();
    g.pls[0].p.hp = 0;
    O.step(g, 0.05, ['a', 'b']);
    expect(g.over).toBe(false);
    expect(g.pls[0].down).toBe(true);
    // friend far away: no help
    g.pls[1].p.x = 500;
    for (let i = 0; i < 40; i++) O.step(g, 0.05, ['a', 'b']);
    expect(g.pls[0].down).toBe(true);
    // friend walks over
    g.pls[1].p.x = g.pls[0].p.x + 20; g.pls[1].p.y = g.pls[0].p.y;
    g.enemies = [];
    for (let i = 0; i < 45; i++) O.step(g, 0.05, ['a', 'b']);
    expect(g.pls[0].down).toBe(false);
    expect(g.pls[0].p.hp).toBeGreaterThan(0);
  });

  it('ends only when both kids are down', () => {
    const g = two();
    g.pls[0].p.hp = 0; g.pls[1].p.x = 900;
    O.step(g, 0.05, ['a', 'b']);
    expect(g.over).toBe(false);
    g.pls[1].p.hp = 0;
    O.step(g, 0.05, ['a', 'b']);
    expect(g.over).toBe(true);
    expect(g.won).toBe(false);
  });

  it('both kids pick a card on level up, and the game waits for both', () => {
    const g = two();
    g.xp = g.need;
    O.step(g, 0.05, ['a', 'b']);
    expect(g.phase).toBe('pick');
    expect(g.pls[0].choices).toHaveLength(3);
    expect(g.pls[1].choices).toHaveLength(3);
    expect(O.choose(g, 0, g.pls[0])).toBe(true);
    expect(g.phase).toBe('pick');
    expect(O.choose(g, 1, g.pls[1])).toBe(true);
    expect(g.phase).toBe('play');
  });

  it("picks for a kid who doesn't choose in time", () => {
    const g = two();
    g.xp = g.need;
    O.step(g, 0.05, ['a', 'b']);
    O.choose(g, 0, g.pls[0]);
    for (let i = 0; i < 16; i++) O.step(g, 1, ['a', 'b']);
    expect(g.phase).toBe('play');
    expect(g.pls[1].choices).toBe(null);
  });

  it('makes the boss tougher for two', () => {
    const solo = O.newGame(seeded(3));
    const duo = two(3);
    solo.t = duo.t = O.BOSS_TIME;
    for (const g of [solo, duo]) for (let i = 0; i < 3; i++) O.step(g, 0.05, g.coop ? ['a', 'b'] : null);
    const hp = (g) => g.enemies.find((e) => e.type === 'boss')?.max;
    expect(hp(duo)).toBeCloseTo(hp(solo) * 1.6, 0);
  });
});

// Run the host loop like DuelHost does: two kids sending where they are.
function match(seed, { walk = true, pick = true, until = 400 } = {}) {
  const rnd = seeded(seed);
  let now = 1000;
  let s = coop.start(['a', 'b'], now);
  const pos = { a: { x: -40, y: 0 }, b: { x: 40, y: 0 } };
  const inputs = {};
  const picked = {};
  const sizes = [];
  for (let t = 0; t < until * 10 && s.phase !== 'done'; t++) {
    now += 100;
    for (const id of ['a', 'b']) {
      const me = s.pls.find((pl) => pl.id === id);
      if (me.down) { pos[id] = { x: me.x, y: me.y }; } else if (walk && s.sub === 'play' && s.phase === 'play') {
        // kite: walk away from the closest critter, but stay near your friend
        let nx = 0; let ny = 0;
        for (const e of s.en) { const dx = pos[id].x - e[1]; const dy = pos[id].y - e[2]; const d = Math.hypot(dx, dy); if (d < 160) { nx += dx / (d * d + 1); ny += dy / (d * d + 1); } }
        const other = s.pls.find((pl) => pl.id !== id);
        nx += (other.x - pos[id].x) * 0.00002; ny += (other.y - pos[id].y) * 0.00002;
        const l = Math.hypot(nx, ny) || 1;
        pos[id] = { x: pos[id].x + (nx / l) * me.speed * 0.1, y: pos[id].y + (ny / l) * me.speed * 0.1 };
      }
      if (pick && me.choices && picked[id] !== s.level) picked[id] = s.level;
      inputs[id] = { game: s.game, ...pos[id], face: 1, pick: picked[id] ? { level: picked[id], i: Math.floor(rnd() * 3) } : null };
    }
    const next = coop.hostTick(s, inputs, now);
    if (next) { s = next; sizes.push(JSON.stringify(s).length); }
  }
  return { s, sizes };
}

describe('Ohio Survivors co-op host', () => {
  it('counts down, plays, and wraps up with a score both kids share', () => {
    const { s, sizes } = match(5);
    expect(s.phase).toBe('done');
    expect(s.t).toBeGreaterThan(20);
    expect(s.level).toBeGreaterThan(2);
    const pts = coop.points(s);
    expect(pts).toBeGreaterThan(0);
    expect(pts).toBeLessThanOrEqual(3000);
    expect(coop.summary(s)).toMatch(/Survived/);
    // updates stay small enough for the database
    expect(Math.max(...sizes)).toBeLessThan(30000);
  });

  it("doesn't let a kid teleport", () => {
    let now = 0;
    let s = coop.start(['a', 'b'], now);
    now += 3100; s = coop.hostTick(s, {}, now);
    now += 100;
    s = coop.hostTick(s, { a: { game: s.game, x: 5000, y: 5000 } }, now) || s;
    now += 200;
    s = coop.hostTick(s, { a: { game: s.game, x: 5000, y: 5000 } }, now) || s;
    const a = s.pls.find((pl) => pl.id === 'a');
    expect(Math.hypot(a.x, a.y)).toBeLessThan(300);
  });

  it('ignores moves sent for an older match', () => {
    let now = 0;
    let s = coop.start(['a', 'b'], now);
    now += 3100; s = coop.hostTick(s, {}, now);
    now += 300;
    s = coop.hostTick(s, { a: { game: 'old', x: 100, y: 0 } }, now) || s;
    expect(s.pls.find((pl) => pl.id === 'a').x).toBe(-40);
  });

  it('ends the match if the game on the host is gone', () => {
    let now = 0;
    let s = coop.start(['a', 'b'], now);
    now += 3100; s = coop.hostTick(s, {}, now);
    coop.forfeit(s);
    expect(coop.hostTick(s, {}, now + 100).phase).toBe('done');
  });

  it('is set up as a team-up game', () => {
    const d = DUELS['ohio-survivors'];
    expect(d.modes.map((m) => m.id)).toEqual(['team']);
    expect(d.won({ won: true })).toBe(true);
    expect(d.tie()).toBe(false);
    expect(d.points({ score: 99999 })).toBe(3000);
  });
});

// What Firebase's live database does: drops nulls and empty lists, and a
// list with a gap comes back as an object.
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

describe('Ohio Survivors co-op over the live database', () => {
  it('draws the first update even with the empty lists gone', async () => {
    const { world } = await import('../src/games/duel/OhioCoopView.jsx');
    let now = 0;
    const raw = coop.start(['a', 'b'], now, Math.random, [{ id: 'b', color: '#3cb4ff' }]);
    const sent = likeRtdb(raw);
    expect(sent.pls[0].orbit).toBeUndefined(); // the thing that broke it
    const s = coop.tidy(sent);
    expect(s.pls[0].orbit).toEqual([]);
    expect(s.colors).toEqual([null, '#3cb4ff']);
    const w = world({ s, me: 'a', at: 0, pos: { x: -40, y: 0 }, face: 1 });
    expect(w.kids).toHaveLength(2);
    // and mid-game, with critters, picks and someone knocked down
    now += 3100;
    let st = coop.hostTick(raw, {}, now);
    for (let i = 0; i < 300; i++) { now += 100; st = coop.hostTick(st, {}, now) || st; }
    const mid = coop.tidy(likeRtdb(st));
    expect(mid.en.length).toBeGreaterThan(0);
    expect(() => world({ s: mid, me: 'b', at: 0, pos: { x: 0, y: 0 }, face: 1 })).not.toThrow();
  });
});
