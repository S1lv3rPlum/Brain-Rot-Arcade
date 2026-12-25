import { describe, it, expect } from 'vitest';
import * as G from '../src/games/mini-golf/golf.js';
import { gameById } from '../src/config/games.js';

const roll = (h, a, p, t = 0) => { const b = G.newBall(h); G.shoot(b, Math.sin(a), -Math.cos(a), p); G.simulate(h, b, t); return b; };

describe('Sugar Rush Mini Golf', () => {
  it('9 holes, tees and cups on the green, not in the chocolate', () => {
    expect(G.HOLES.length).toBe(9);
    expect(gameById('mini-golf')).toBeTruthy();
    for (const h of G.HOLES) {
      const [x0, z0, x1, z1] = h.bounds;
      for (const [x, z] of [h.tee, h.cup]) {
        expect(x > x0 && x < x1 && z > z0 && z < z1).toBe(true);
        expect(G.floorAt(h, x, z)).not.toBe('river');
        for (const [bx0, bz0, bx1, bz1] of h.blocks || []) expect(x > bx0 && x < bx1 && z > bz0 && z < bz1).toBe(false);
      }
    }
  });

  it('there is a hole in one on hole 1; too soft stops short', () => {
    const h = G.HOLES[0];
    // somewhere in a small range of aims and powers there's a hole in one
    let sunk = false;
    for (let deg = -20; deg <= 20 && !sunk; deg += 1) for (let p = 0.3; p <= 1.001 && !sunk; p += 0.02) sunk = roll(h, (deg * Math.PI) / 180, p).sunk;
    expect(sunk).toBe(true);
    const soft = roll(h, 0, 0.15);
    expect(soft.sunk).toBe(false);
    expect(soft.moving).toBe(false);
  });

  it('rolling into the chocolate river splashes you back', () => {
    const h = G.HOLES[4];
    const b = G.newBall(h);
    b.x = 1.6; b.z = 3; // off to the side, away from the ramp
    G.shoot(b, 0, -1, 0.5);
    const { evs } = G.simulate(h, b, 0);
    expect(evs).toContain('splash');
    expect(b.splash).toBe(1);
    expect([b.x, b.z]).toEqual([1.6, 3]);
  });

  it('a hard putt up the peppermint ramp jumps the river', () => {
    const h = G.HOLES[4];
    const b = roll(h, 0, 0.9);
    expect(b.splash).toBe(0);
    expect(b.z).toBeLessThan(-1.2);
  });

  it('gummy patches slow the ball much more than grass', () => {
    const h = { ...G.HOLES[0], bumpers: [] };
    const sticky = { ...h, floor: [{ type: 'sticky', x0: -2, z0: -7, x1: 2, z1: 7 }] };
    const a = roll(h, 0, 0.3); const s = roll(sticky, 0, 0.3);
    expect(h.tee[1] - a.z).toBeGreaterThan((h.tee[1] - s.z) * 2);
  });

  it('the windmill shuts its gap now and then', () => {
    const m = G.HOLES[5].movers[0];
    const states = new Set(Array.from({ length: 200 }, (_, i) => G.moverAt(m, i * 0.05).shut));
    expect(states).toEqual(new Set([true, false]));
  });

  it('the same shot always rolls the same way', () => {
    const h = G.HOLES[6];
    const a = roll(h, 0.1, 0.7, 1.3); const b = roll(h, 0.1, 0.7, 1.3);
    expect([a.x, a.z]).toEqual([b.x, b.z]);
  });

  it('points: hole in one is best', () => {
    expect(G.holePoints(1, 3)).toBe(10);
    expect(G.holePoints(3, 3)).toBe(6);
    expect(G.holePoints(2, 3)).toBe(8);
    expect(G.holePoints(9, 3)).toBe(1);
    expect(G.holePoints(1, 2) * 9).toBeLessThanOrEqual(gameById('mini-golf').maxScore);
  });
});
