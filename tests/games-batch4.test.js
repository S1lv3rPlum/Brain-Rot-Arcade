import { describe, it, expect } from 'vitest';
import * as hole from '../src/games/black-hole-rizz/engine.js';
import * as army from '../src/games/aura-army/engine.js';
import { newProgress, bump, reach, scoreOf, CHALLENGES } from '../src/games/brain-rot-sandbox/challenges.js';

describe('Black Hole Rizz', () => {
  it('swallows small things, grows, and skips big ones', () => {
    const g = hole.newGame(() => 0.5);
    g.things = [{ kind: 'cone', x: 0.2, z: 0, r: hole.KINDS.cone.r }, { kind: 'house', x: 0.5, z: 0, r: hole.KINDS.house.r }];
    hole.step(g, 0.016);
    expect(g.score).toBe(hole.KINDS.cone.pts);
    expect(g.r).toBeGreaterThan(hole.START_R);
    expect(g.things.map((t) => t.kind)).toEqual(['house']);
  });
  it('moves with the stick and stays in the city', () => {
    const g = hole.newGame(() => 0.5);
    for (let i = 0; i < 400; i++) hole.step(g, 0.05, { x: 1, y: 0 });
    expect(g.x).toBeLessThanOrEqual(hole.SIZE / 2);
    expect(g.x).toBeGreaterThan(10);
  });
});

describe('Aura Army', () => {
  it('does gate math', () => {
    expect(army.applyGate(10, ['+', 5])).toBe(15);
    expect(army.applyGate(10, ['x', 3])).toBe(30);
    expect(army.applyGate(10, ['/', 2])).toBe(5);
    expect(army.applyGate(3, ['-', 5])).toBe(0);
  });
  it('runs a whole course and scores', () => {
    const g = army.newGame(() => 0.2);
    for (let i = 0; i < 5000 && !g.over; i++) army.step(g, 0.05);
    expect(g.over).toBe(true);
    expect(g.score).toBeGreaterThanOrEqual(army.CONSOLATION);
  });
  it('never makes a crowd or boss of 67 or 69', () => {
    for (let s = 1; s < 200; s++) {
      let seed = s;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (const e of army.buildCourse(rnd)) expect([67, 69]).not.toContain(e.size ?? e.hp);
    }
  });
});

describe('Brain Rot Sandbox challenges', () => {
  it('counts progress and scores 10 per finished challenge', () => {
    const p = newProgress();
    for (let i = 0; i < 9; i++) expect(bump(p, 'bounce')).toBe(false);
    expect(bump(p, 'bounce')).toBe(true);
    expect(bump(p, 'bounce')).toBe(false); // already done
    expect(reach(p, 'crowd', 8)).toBe(true);
    expect(scoreOf(p)).toBe(20);
    expect(CHALLENGES).toHaveLength(5);
  });
});
