import { describe, it, expect } from 'vitest';
import * as O from '../src/games/ohio-survivors/engine.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

// A pretend kid who steps away from nearby critters.
function play(seed, style = 'kite') {
  const g = O.newGame(seeded(seed));
  let n = 0;
  while (!g.over && n++ < 20000) {
    if (g.phase === 'pick') O.choose(g, Math.floor(g.rnd() * g.choices.length));
    const p = g.p;
    if (style === 'kite') {
      let fx = 0; let fy = 0;
      for (const e of g.enemies) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < 160) { fx += (p.x - e.x) / (d * d + 1); fy += (p.y - e.y) / (d * d + 1); } }
      g.move = { x: fx * 300 + Math.cos(g.t * 0.4) * 0.4, y: fy * 300 + Math.sin(g.t * 0.4) * 0.4 };
    }
    O.step(g, 1 / 30);
  }
  return g;
}

describe('Ohio Survivors', () => {
  it('a careful player can survive the 5 minutes; standing still does not', () => {
    const wins = [1, 2, 3].map((s) => play(s).won).filter(Boolean).length;
    expect(wins).toBeGreaterThanOrEqual(2);
    const lazy = play(4, 'still');
    expect(lazy.won).toBe(false);
    expect(lazy.t).toBeGreaterThan(20);
  });
  it('the boss arrives at 4:00 and the score stays under the cap', () => {
    const g = play(5);
    if (g.t > O.BOSS_TIME) expect(g.bossOut).toBe(true);
    expect(g.score).toBeLessThanOrEqual(3000);
    expect(g.level).toBeGreaterThan(3);
  });
  it('level-up choices are real and picking one applies it', () => {
    const g = O.newGame(seeded(9));
    g.xp = g.need;
    O.step(g, 0.01);
    expect(g.phase).toBe('pick');
    expect(g.choices.length).toBeGreaterThan(0);
    expect(g.choices.length).toBeLessThanOrEqual(3);
    expect(g.choices.some((c) => c.kind === 'weapon' && c.lv === 1)).toBe(true);
    const c = g.choices.find((x) => x.kind === 'weapon' && x.lv === 1);
    O.choose(g, g.choices.indexOf(c));
    expect(O.weapon(g, c.id)).toBeTruthy();
    expect(g.phase).toBe('play');
  });
  it('never offers more than 4 weapons or levels past 5', () => {
    const g = O.newGame(seeded(3));
    for (let i = 0; i < 60; i++) {
      g.choices = O.makeChoices(g); g.phase = 'pick';
      O.choose(g, 0);
    }
    expect(g.weapons.length).toBeLessThanOrEqual(O.MAX_WEAPONS);
    expect(g.weapons.every((w) => w.lv <= O.MAX_LV)).toBe(true);
    expect(Object.values(g.passives).every((v) => v <= O.MAX_LV)).toBe(true);
  });
});
