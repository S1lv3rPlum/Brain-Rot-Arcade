import { describe, it, expect } from 'vitest';
import * as G from '../src/games/goat-town/engine.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const run = (g, inp, secs) => { for (let i = 0; i < secs * 30; i++) G.step(g, typeof inp === 'function' ? inp(i) : inp, 1 / 30); };
const idle = {};
// walk the goat toward a spot
const toward = (g, x, z, extra = {}) => () => { const dx = x - g.goat.x; const dz = z - g.goat.z; const d = Math.hypot(dx, dz) || 1; return d < 0.3 ? { ...extra } : { mx: dx / d, mz: dz / d, ...extra }; };

describe('Goat Town', () => {
  it('the goat stands on the ground and walks', () => {
    const g = G.newGame(seeded(1));
    run(g, idle, 1);
    expect(g.goat.y).toBeCloseTo(0.6, 1);
    expect(g.goat.onGround).toBe(true);
    const z0 = g.goat.z;
    run(g, { mz: 1 }, 1);
    expect(g.goat.z - z0).toBeGreaterThan(4);
  });

  it("can't walk through buildings, but can stand on them", () => {
    const g = G.newGame(seeded(1));
    g.goat.x = -24; g.goat.z = -10;
    run(g, { mz: -1 }, 4);
    expect(g.goat.z).toBeGreaterThan(-19 - 0.1); // house1 front wall is at z=-19
    g.goat.x = -24; g.goat.z = -24; g.goat.y = 9; g.goat.vy = 0;
    run(g, idle, 1);
    expect(g.goat.y).toBeCloseTo(6.6, 1);
    expect(g.stats.roofs).toBe(1);
  });

  it('jumping twice does a flip for points', () => {
    const g = G.newGame(seeded(1));
    run(g, idle, 0.5);
    run(g, (i) => ({ jump: i < 3 || (i > 12 && i < 15) }), 2);
    expect(g.stats.flips).toBe(1);
    expect(g.score).toBeGreaterThan(0);
  });

  it('headbutting sends stuff flying and builds a combo', () => {
    const g = G.newGame(seeded(1));
    // stand by the barrels and butt them
    g.goat.x = 20.6; g.goat.z = -8.5; g.goat.yaw = Math.PI;
    run(g, idle, 0.5);
    run(g, (i) => ({ butt: i % 20 === 0 }), 2);
    expect(g.stats.knocks).toBeGreaterThanOrEqual(2);
    const barrels = g.stuff.filter((s) => s.kind === 'barrel' && Math.hypot(s.x - 20.6, s.z + 10.5) < 3 || s.restT < 9);
    expect(barrels.some((b) => Math.hypot(b.x - 20.6, b.z + 10.5) > 1.5)).toBe(true);
  });

  it('people flop like noodles, then get back up', () => {
    const g = G.newGame(seeded(2));
    const p = g.people[1];
    p.x = 0; p.z = 3; p.tx = 0; p.tz = 3;
    g.goat.x = 0; g.goat.z = 1.5; g.goat.yaw = 0;
    G.step(g, { butt: true }, 1 / 30);
    expect(p.state).toBe('flop');
    expect(p.say).toBeTruthy();
    expect(g.stats.flops).toBe(1);
    run(g, idle, 4);
    expect(p.state).toBe('walk');
  });

  it('tap lick to grab and drag a person, tap again to let go', () => {
    const g = G.newGame(seeded(3));
    const p = g.people[2];
    p.x = 0; p.z = 12; p.tx = 0; p.tz = 12;
    g.goat.x = 0; g.goat.z = 10.5; g.goat.yaw = 0;
    G.step(g, { lick: true }, 1 / 30);
    expect(g.goat.tongue).toBe(p.id);
    G.step(g, {}, 1 / 30); // let go of the button: still holding
    run(g, { mx: 1 }, 1.5);
    expect(g.goat.tongue).toBe(p.id);
    expect(p.x).toBeGreaterThan(4);
    expect(g.stats.drags).toBe(1);
    G.step(g, { lick: true }, 1 / 30); // tap again: drop
    expect(g.goat.tongue).toBe(null);
    expect(p.held).toBe(false);
  });

  it('bonking the thing on your tongue YEETs it', () => {
    const g = G.newGame(seeded(3));
    const p = g.people[2];
    p.x = 0; p.z = 12; p.tx = 0; p.tz = 12;
    g.goat.x = 0; g.goat.z = 10.5; g.goat.yaw = 0;
    G.step(g, { lick: true }, 1 / 30);
    G.step(g, {}, 1 / 30);
    expect(g.goat.tongue).toBe(p.id);
    const z0 = p.z;
    G.step(g, { butt: true }, 1 / 30);
    expect(g.goat.tongue).toBe(null);
    expect(p.held).toBe(false);
    expect(g.stats.yeets).toBe(1);
    run(g, {}, 0.6);
    expect(p.z - z0).toBeGreaterThan(6);
  });

  it('trampolines launch the goat high enough for the water tower', () => {
    const g = G.newGame(seeded(1));
    const t = G.TRAMPOLINES[0];
    g.goat.x = t.x; g.goat.z = t.z; g.goat.y = 2; g.goat.vy = -1;
    let top = 0;
    for (let i = 0; i < 60; i++) { G.step(g, { jump: i > 30 && i < 33 }, 1 / 30); top = Math.max(top, g.goat.y); }
    expect(g.stats.bounces).toBeGreaterThan(0);
    expect(top).toBeGreaterThan(14.6);
  });

  it('can climb the crate stairs to the shop roof', () => {
    const g = G.newGame(seeded(1));
    g.goat.x = 18; g.goat.z = 34; g.goat.yaw = Math.PI;
    run(g, idle, 0.3);
    const steps = [[18, 31], [18, 29], [18, 27], [18.6, 25], [24, 24]];
    for (const [x, z] of steps) {
      run(g, (i) => ({ ...toward(g, x, z)(), jump: i % 20 < 2 }), 1.6);
    }
    expect(g.goat.y).toBeGreaterThan(7);
    expect(g.roofsSeen.has('shop')).toBe(true);
  });

  it('licking the ice cream truck, splashing, and golden goats', () => {
    const g = G.newGame(seeded(1));
    g.goat.x = 10; g.goat.z = 7.5; g.goat.yaw = 0;
    G.step(g, { lick: true }, 1 / 30);
    expect(g.stats.truckLicks).toBe(1);
    g.goat.x = 0.5; g.goat.z = 0.5; g.goat.y = 0.6;
    run(g, idle, 0.3);
    expect(g.stats.splashes).toBe(1);
    expect(g.newFound).toContain('g-fountain');
    expect(g.newDone).toEqual(expect.arrayContaining(['truck', 'splash']));
  });

  it('missions and golden goats only pay once, ever', () => {
    const g = G.newGame(seeded(1), { found: ['g-fountain'], missions: ['splash'] });
    g.goat.x = 0.5; g.goat.z = 0.5;
    run(g, idle, 0.3);
    expect(g.newFound).toEqual([]);
    expect(g.newDone).toEqual([]);
    const s = G.toSave(g, { best: 50 });
    expect(s.found).toContain('g-fountain');
    expect(s.best).toBe(50);
  });

  it('a long wild session stays sane', () => {
    const g = G.newGame(seeded(7));
    const r = seeded(9);
    run(g, () => ({ mx: r() * 2 - 1, mz: r() * 2 - 1, jump: r() < 0.05, butt: r() < 0.05, lick: r() < 0.5, sprint: r() < 0.3 }), 120);
    for (const o of [g.goat, ...g.stuff, ...g.people]) {
      expect(Number.isFinite(o.x + o.y + o.z)).toBe(true);
      expect(Math.abs(o.x)).toBeLessThan(G.HALF + 3);
      expect(o.y).toBeGreaterThan(0);
    }
    expect(G.points(g)).toBeLessThanOrEqual(G.MAX_POINTS);
  });
});

describe('Goat Town in space, and the Goat Closet', () => {
  it('standing on the rocket pad blasts off to space, and back', () => {
    const g = G.newGame(seeded(1));
    g.goat.x = G.PADS.town.x; g.goat.z = G.PADS.town.z;
    run(g, idle, 2.5);
    expect(g.zone).toBe('space');
    expect(g.stats.spaceTrips).toBe(1);
    expect(g.people.every((p) => p.alien)).toBe(true);
    expect(g.newDone).toContain('space');
    g.goat.x = G.PADS.space.x; g.goat.z = G.PADS.space.z;
    run(g, idle, 2.5);
    expect(g.zone).toBe('town');
  });

  it('space has low gravity: jumps go way higher', () => {
    const top = (zone) => {
      const g = G.newGame(seeded(1));
      if (zone === 'space') G.enterZone(g, 'space');
      g.goat.x = 10; g.goat.z = -2;
      run(g, idle, 0.5);
      let hi = 0;
      for (let i = 0; i < 120; i++) { G.step(g, { jump: i < 2 }, 1 / 30); hi = Math.max(hi, g.goat.y); }
      return hi;
    };
    expect(top('space')).toBeGreaterThan(top('town') * 2.5);
  });

  it('things float in the zero-gravity room', () => {
    const g = G.newGame(seeded(1));
    G.enterZone(g, 'space');
    g.goat.x = G.ZERO_G.x; g.goat.z = G.ZERO_G.z; g.goat.y = 4; g.goat.vy = 0;
    run(g, idle, 1);
    expect(g.goat.y).toBeGreaterThan(3);
    expect(g.stats.floats).toBe(1);
  });

  it('licking the space fridge and flopping aliens count', () => {
    const g = G.newGame(seeded(1));
    G.enterZone(g, 'space');
    g.goat.x = -10; g.goat.z = 13.5; g.goat.yaw = 0;
    G.step(g, { lick: true }, 1 / 30);
    expect(g.stats.fridgeLicks).toBe(1);
    const a = g.people[0];
    a.x = 5; a.z = 2; a.tx = 5; a.tz = 2;
    g.goat.x = 5; g.goat.z = 0.5; g.goat.yaw = 0;
    G.step(g, { butt: true }, 1 / 30);
    expect(g.stats.alienFlops).toBe(1);
  });

  it('buy with chaos points, then wear it', () => {
    const g = G.newGame(seeded(1), { bank: 1000 });
    expect(G.bank(g)).toBe(1000);
    expect(G.buy(g, 'animal', 'llama')).toBe(false); // 1500
    g.score = 600;
    expect(G.buy(g, 'animal', 'llama')).toBe(true);
    expect(G.bank(g)).toBe(100);
    expect(G.buy(g, 'animal', 'llama')).toBe(false); // already have it
    expect(G.wear(g, 'animal', 'cow')).toBe(false); // don't own it
    expect(G.wear(g, 'animal', 'llama')).toBe(true);
    const s = G.toSave(g);
    expect(s.bank).toBe(100);
    expect(s.wear.animal).toBe('llama');
    // comes back next time
    const again = G.newGame(seeded(1), s);
    expect(again.wear.animal).toBe('llama');
    // can't wear what you don't own, even if the save says so
    expect(G.wearFrom({ wear: { animal: 'cow', hat: 'crown' } })).toEqual({ animal: 'goat', power: 'none', hat: 'none', glasses: 'none', cape: 'none' });
  });

  it('the jetpack flies, the balloon floats down', () => {
    const fly = (power) => {
      const g = G.newGame(seeded(1), { owned: [`power:${power}`], wear: { power } });
      g.goat.x = 10; g.goat.z = -2;
      run(g, idle, 0.3);
      let hi = 0; let fallSpeed = 0;
      for (let i = 0; i < 90; i++) { G.step(g, { jump: true }, 1 / 30); hi = Math.max(hi, g.goat.y); fallSpeed = Math.min(fallSpeed, g.goat.vy); }
      return { hi, fallSpeed };
    };
    const plain = fly('none');
    expect(fly('jetpack').hi).toBeGreaterThan(plain.hi * 2);
    expect(fly('balloon').fallSpeed).toBeGreaterThan(-3);
    expect(plain.fallSpeed).toBeLessThan(-6);
  });

  it('cows bonk harder, cats triple jump, pigs roll through things', () => {
    const push = (animal) => {
      const g = G.newGame(seeded(1), { owned: [`animal:${animal}`], wear: { animal } });
      const s = g.stuff.find((x) => x.kind === 'barrel');
      g.goat.x = s.x; g.goat.z = s.z + 1.3; g.goat.yaw = Math.PI;
      G.step(g, { butt: true }, 1 / 30);
      return Math.hypot(s.vx, s.vz);
    };
    expect(push('cow')).toBeGreaterThan(push('goat') * 1.4);
    const cat = G.newGame(seeded(1), { owned: ['animal:cat'], wear: { animal: 'cat' } });
    run(cat, idle, 0.3);
    run(cat, (i) => ({ jump: i % 8 < 2 }), 1.2);
    expect(cat.stats.flips).toBe(2);
    const pig = G.newGame(seeded(1), { owned: ['animal:pig'], wear: { animal: 'pig' } });
    pig.goat.x = 0; pig.goat.z = 12; // roll toward the ball at (6, 6)
    run(pig, toward(pig, 6.5, 5.5, { sprint: true }), 2);
    expect(pig.stats.knocks).toBeGreaterThan(0);
  });
});
