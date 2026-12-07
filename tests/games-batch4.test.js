import { describe, it, expect } from 'vitest';
import * as hole from '../src/games/black-hole-rizz/engine.js';
import * as army from '../src/games/aura-army/engine.js';
import { newProgress, bump, reach, scoreOf, CHALLENGES } from '../src/games/brain-rot-sandbox/challenges.js';

describe('Black Hole Rizz', () => {
  it('swallows small things, grows, and skips big ones', () => {
    const g = hole.newGame(() => 0.5);
    g.things = [{ id: 0, kind: 'cone', x: 0.2, z: 0, r: hole.KINDS.cone.r }, { id: 1, kind: 'house', x: 0.5, z: 0, r: hole.KINDS.house.r }];
    hole.step(g, 0.016);
    expect(g.score).toBe(hole.KINDS.cone.pts);
    expect(g.r).toBeGreaterThan(hole.START_R);
    expect(g.things.filter((t) => !t.gone).map((t) => t.kind)).toEqual(['house']);
  });
  it('a bigger hole swallows a smaller one, which comes back smaller', () => {
    const g = hole.newGame(() => 0.5);
    const rival = g.rivals[0];
    Object.assign(rival, { x: 0, z: 0, r: 3, area: Math.PI * 9, shield: 0 });
    g.shield = 0;
    g.r = 1.5; g.area = Math.PI * 2.25;
    hole.step(g, 0.016);
    expect(g.out).toBeGreaterThan(0);
    for (let i = 0; i < 100; i++) hole.step(g, 0.05);
    expect(g.out).toBe(0);
    expect(g.r).toBeLessThan(1.5);
  });
  it('gives a bonus for hitting a size goal', () => {
    const g = hole.newGame(() => 0.5);
    g.things = [];
    g.r = hole.GOALS[0].r; g.area = Math.PI * g.r * g.r;
    g.things.push({ id: 0, kind: 'house', x: 30, z: 30, r: 3.1 });
    hole.step(g, 0.016);
    expect(g.score).toBe(hole.GOALS[0].bonus);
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

describe('Aura Army extras', () => {
  const run = (g, x) => { army.steer(g, x); for (let i = 0; i < 3; i++) army.step(g, 0.05); g.x = x; };
  it('dodges an army on the other side and beats one on your side', () => {
    const g = army.newGame(() => 0.3);
    g.squad = 50;
    g.course = [{ kind: 'army', z: -1, zNow: -1, size: 10, side: -1 }, { kind: 'army', z: -3, zNow: -3, size: 10, side: 1 }, { kind: 'stairs', z: -100 }];
    run(g, 3);
    for (let i = 0; i < 30; i++) army.step(g, 0.05);
    expect(g.squad).toBe(40);
    expect(g.bonus).toBe(10);
  });
  it('a shield blocks a wall, and gems add points', () => {
    const g = army.newGame(() => 0.3);
    g.squad = 20;
    g.course = [{ kind: 'power', z: -1, side: 1, power: 'shield' }, { kind: 'wall', z: -2, side: 1, cut: 0.3 }, { kind: 'gems', z: -3, side: 1, count: 3 }, { kind: 'stairs', z: -100 }];
    run(g, 3);
    for (let i = 0; i < 30; i++) army.step(g, 0.05);
    expect(g.squad).toBe(20);
    expect(g.shield).toBe(false);
    expect(g.bonus).toBe(3 * army.GEM_PTS);
  });
});
