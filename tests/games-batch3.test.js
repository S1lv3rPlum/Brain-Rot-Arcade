import { describe, it, expect } from 'vitest';
import * as pop from '../src/games/pop-defense/engine.js';
import * as tower from '../src/games/tower-takeover/engine.js';
import * as turf from '../src/games/turf-rizz/engine.js';
import { accuracy, PICTURES, PAINT_IDS } from '../src/games/splat-art/pictures.js';

describe('Pop Defense', () => {
  it('places towers off the path and pops balloons', () => {
    const g = pop.newGame();
    expect(pop.tapMap(g, 120, 140)).toBe('bonk'); // on the path
    expect(pop.tapMap(g, 240, 220)).toBe('tap');
    expect(g.money).toBe(pop.START_MONEY - 100);
    pop.sendWave(g);
    for (let i = 0; i < 2000 && !g.over && (g.queue.length || g.balloons.length); i++) pop.step(g, 0.05);
    expect(g.score).toBeGreaterThan(0);
  });
  it('loses lives when balloons get through', () => {
    const g = pop.newGame();
    pop.sendWave(g);
    for (let i = 0; i < 4000 && !g.over && (g.queue.length || g.balloons.length); i++) pop.step(g, 0.05);
    expect(g.lives).toBeLessThan(pop.START_LIVES);
  });
});

describe('Tower Takeover', () => {
  it('sends half the team and captures a weak tower', () => {
    const g = tower.newGame(() => 0.5);
    g.banner = 0;
    const mine = g.towers.find((t) => t.owner === tower.ME);
    const target = g.towers.find((t) => t.owner === 0 && t.units <= 8);
    mine.units = 40;
    tower.send(g, mine, target);
    expect(mine.units).toBe(20);
    g.aiT = 999;
    for (let i = 0; i < 400; i++) tower.step(g, 0.05);
    expect(target.owner).toBe(tower.ME);
  });
});

describe('Turf Rizz', () => {
  it('claims the inside of a loop', () => {
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const g = turf.newGame(rnd);
    const p = turf.me(g);
    for (const e of g.ents.slice(1)) e.alive = false; // no bots
    for (const e of g.ents.slice(1)) e.respawn = 999;
    const before = turf.percent(g, turf.ME);
    p.dir = 'right'; p.queue = [];
    const go = (dir, n) => { turf.turn(g, dir); for (let i = 0; i < n; i++) turf.step(g, 1 / turf.SPEED + 1e-6); };
    go('right', 0);
    for (let i = 0; i < 5; i++) turf.step(g, 1 / turf.SPEED + 1e-6);
    go('down', 5); go('left', 6); go('up', 5);
    expect(p.alive).toBe(true);
    expect(turf.percent(g, turf.ME)).toBeGreaterThan(before);
  });
});

describe('Splat Art', () => {
  it('scores the percent painted right', () => {
    expect(accuracy(['red', 'blue', null], ['red', 'red', 'blue'])).toBe(50);
    expect(PICTURES.every((p) => p.shapes.every((s) => PAINT_IDS.includes(s.color)))).toBe(true);
  });
});
