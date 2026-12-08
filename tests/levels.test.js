import { describe, it, expect } from 'vitest';
import { GAMES } from '../src/config/games.js';
import { withBeat } from '../src/games/kit.jsx';
import * as cat from '../src/games/cat-burglar/engine.js';
import * as tower from '../src/games/tower-takeover/engine.js';
import * as kart from '../src/games/nugget-kart/engine.js';
import * as snap from '../src/games/brain-rot-snap/engine.js';
import * as army from '../src/games/aura-army/engine.js';
import * as hole from '../src/games/black-hole-rizz/engine.js';

describe('levels', () => {
  it('every level game names each level', () => {
    const leveled = GAMES.filter((g) => g.levels);
    expect(leveled.map((g) => g.id).sort()).toEqual(['aura-army', 'black-hole-rizz', 'brain-rot-snap', 'cat-burglar', 'garden-rot', 'i-spy', 'munch-math', 'nugget-kart', 'rizz-ball', 'tower-takeover'].sort());
    for (const g of leveled) expect(g.levelNames).toHaveLength(g.levels);
  });
  it('level counts match the games', () => {
    expect(cat.LEVELS).toHaveLength(8);
    expect(tower.LEVELS).toHaveLength(8);
    expect(kart.TRACKS).toHaveLength(8);
    expect(snap.LEVELS).toHaveLength(6);
    expect(hole.LEVELS).toHaveLength(6);
  });
  it('each game starts at the level picked', () => {
    expect(cat.newGame(5).level).toBe(5);
    expect(tower.newGame(() => 0.5, 6).towers).toHaveLength(tower.LEVELS[6].towers.length);
    expect(kart.newGame(() => 0.5, 7).def.name).toBe('Ohio Volcano');
    expect(snap.newGame(() => 0.5, 4).night).toBe(true);
    expect(hole.newGame(() => 0.5, 5).rivals).toHaveLength(3);
    expect(army.newGame(() => 0.5, 9).course.length).toBeGreaterThan(army.newGame(() => 0.5, 0).course.length);
  });
  it('reports a beaten level once', () => {
    const beats = [];
    const step = withBeat((g) => { g.over = true; g.won = true; return []; }, 3, (l) => beats.push(l));
    const g = {};
    step(g, 0.1); step(g, 0.1);
    expect(beats).toEqual([3]);
  });
});
