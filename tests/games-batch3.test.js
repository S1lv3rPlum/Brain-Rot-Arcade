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
  it('draws a line along a road and captures a neighbor one guy at a time', () => {
    const g = tower.newGame(() => 0.5);
    g.banner = 0;
    g.aiT = 999;
    const mine = g.towers[0];
    const far = g.towers[1];
    expect(tower.toggleLine(g, mine, far)).toBe(null); // no road there
    const target = tower.neighbors(g, mine).find((t) => t.owner === 0);
    mine.units = 40;
    expect(tower.tap(g, mine.x, mine.y)).toBe('tap');
    expect(tower.tap(g, target.x, target.y)).toBe('line');
    for (let i = 0; i < 60; i++) tower.step(g, 0.05);
    expect(g.units.filter((u) => u.owner === tower.ME).length).toBeGreaterThan(0);
    for (let i = 0; i < 800 && target.owner !== tower.ME; i++) tower.step(g, 0.05);
    expect(target.owner).toBe(tower.ME);
    // tapping the line cuts it
    const l = g.lines[0];
    const a = g.towers[l.from]; const b = g.towers[l.to];
    expect(tower.tap(g, (a.x + b.x) / 2, (a.y + b.y) / 2)).toBe('cut');
    expect(g.lines).toHaveLength(0);
  });
  it('a simple player can beat level 1', () => {
    const g = tower.newGame(() => 0.5);
    for (let i = 0; i < 20000 && g.level === 0 && !g.over; i++) {
      if (i % 40 === 0) {
        for (const t of g.towers.filter((x) => x.owner === tower.ME)) {
          const out = tower.linesFrom(g, t);
          if (t.units < 4) { for (const l of out) tower.toggleLine(g, t, g.towers[l.to]); continue; }
          if (out.length) continue;
          const near = tower.neighbors(g, t);
          const enemy = near.filter((n) => n.owner !== tower.ME).sort((x, y) => x.units - y.units)[0];
          if (enemy && (t.units > enemy.units + 4 || t.units >= tower.CAP - 2)) tower.toggleLine(g, t, enemy);
          else if (!enemy && t.units > 12) {
            const front = near.find((n) => tower.neighbors(g, n).some((m) => m.owner !== tower.ME));
            if (front) tower.toggleLine(g, t, front);
          }
        }
      }
      tower.step(g, 0.05);
    }
    expect(g.level).toBeGreaterThan(0);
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
