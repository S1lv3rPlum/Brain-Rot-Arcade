import { describe, it, expect } from 'vitest';
import { GAMES, buildingState, ticketsForScore, gameById } from '../src/config/games.js';
import { weekKey, monthKey } from '../src/lib/periods.js';
import { allowedPhrases, checkNickname } from '../src/lib/slang.js';
import { isOpenNow } from '../src/lib/hours.js';
import { newGame, flap, step } from '../src/games/flappy-nugget/engine.js';
import { auraLevel } from '../src/config/catalog.js';

describe('games list', () => {
  it('has unique ids and valid statuses', () => {
    const ids = GAMES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of GAMES) expect(['coming-soon', 'in-test', 'released', 'hidden']).toContain(g.status);
  });
  it('shows in-test games only to beta testers', () => {
    const g = { status: 'in-test' };
    expect(buildingState(g, { isBeta: true })).toBe('test');
    expect(buildingState(g, { isBeta: false })).toBe('construction');
    expect(buildingState({ status: 'released' })).toBe('open');
    expect(buildingState({ status: 'hidden' })).toBe('none');
  });
  it('caps tickets at the max score', () => {
    const g = gameById('flappy-nugget');
    expect(ticketsForScore(g, 10)).toBe(20);
    expect(ticketsForScore(g, 999999)).toBe(g.maxScore * g.ticketsPerPoint);
    expect(ticketsForScore(g, -5)).toBe(0);
  });
});

describe('leaderboard periods (New York time)', () => {
  it('weeks start Monday', () => {
    expect(weekKey(new Date('2026-11-29T17:00:00Z'))).toBe('2026-11-23'); // Sunday
    expect(weekKey(new Date('2026-11-30T17:00:00Z'))).toBe('2026-11-30'); // Monday
  });
  it('uses New York, not UTC, near midnight', () => {
    // 2am UTC Dec 1 is still Nov 30 in New York.
    expect(monthKey(new Date('2026-12-01T02:00:00Z'))).toBe('2026-11');
  });
});

describe('slang and nicknames', () => {
  const slang = [{ phrase: '6-7', on: false }, { phrase: 'rizz', on: true }];
  it('drops phrases with switched-off slang', () => {
    expect(allowedPhrases(['GG', 'so 6-7', 'rizz up', ''], slang)).toEqual(['GG', 'rizz up']);
  });
  it('checks nicknames', () => {
    expect(checkNickname('Nugget Ninja', slang)).toBeNull();
    expect(checkNickname('x')).toBeTruthy();
    expect(checkNickname('Kid67', slang)).toBeTruthy();
    expect(checkNickname('bad<tag>')).toBeTruthy();
  });
});

describe('open hours', () => {
  it('is open with no hours set', () => expect(isOpenNow(null)).toBe(true));
  it('respects start and end in New York time', () => {
    const h = { start: '07:00', end: '20:00' };
    expect(isOpenNow(h, new Date('2026-11-30T15:00:00Z'))).toBe(true); // 10am NY
    expect(isOpenNow(h, new Date('2026-12-01T03:00:00Z'))).toBe(false); // 10pm NY
  });
});

describe('Flappy Nugget', () => {
  it('waits for the first flap, then falls and ends on the ground', () => {
    const g = newGame(() => 0.5);
    step(g, 0.5);
    expect(g.over).toBe(false);
    flap(g);
    for (let i = 0; i < 300 && !g.over; i++) step(g, 1 / 60);
    expect(g.over).toBe(true);
  });
  it('scores when flapping through gaps', () => {
    const g = newGame(() => 0.5);
    flap(g);
    for (let i = 0; i < 60 * 20 && !g.over; i++) {
      const next = g.pipes.find((p) => p.x > 60);
      const target = next ? next.top + next.gap / 2 + 10 : 350;
      if (g.y > target && g.vy > 0) flap(g);
      step(g, 1 / 60);
    }
    expect(g.score).toBeGreaterThan(3);
  });
});

describe('aura level', () => {
  it('never goes backward as lifetime tickets grow', () => {
    let prev = 0;
    for (let t = 0; t < 100000; t += 500) { const l = auraLevel(t); expect(l).toBeGreaterThanOrEqual(prev); prev = l; }
    expect(auraLevel(10000)).toBe(10);
  });
});

import { newGame as newFanum, step as stepFanum, tap as tapFanum, holePos, START_FRIES } from '../src/games/fanum-tax/engine.js';
import { newGame as newMaze, step as stepMaze, steer, MAZE } from '../src/games/aura-maze/engine.js';

describe('Fanum Tax', () => {
  it('scores taps on hands and loses fries to missed hands', () => {
    const g = newFanum(() => 0.5);
    stepFanum(g, 1);
    expect(g.hands.length).toBe(1);
    const p = holePos(g.hands[0].hole);
    expect(tapFanum(g, p.x, p.y - 20)).toBe(1);
    expect(g.score).toBe(1);
    for (let i = 0; i < 60 * 120 && !g.over; i++) stepFanum(g, 1 / 60);
    expect(g.over).toBe(true);
    expect(g.fries).toBe(0);
    expect(START_FRIES).toBeGreaterThan(0);
  });
});

describe('Aura Maze', () => {
  it('eats orbs as the player moves and ends after three catches', () => {
    let seed = 7;
    const g = newMaze(() => ((seed = (seed * 16807) % 2147483647) / 2147483647));
    const start = g.orbs.size;
    for (let i = 0; i < 60 * 240 && !g.over; i++) {
      if (i % 30 === 0) steer(g, ['left', 'up', 'right', 'down'][(i / 30) % 4]);
      stepMaze(g, 1 / 60);
    }
    expect(g.orbs.size).toBeLessThan(start);
    expect(g.score).toBeGreaterThan(0);
    expect(g.over).toBe(true);
  });

  it('starts the next level when every orb is eaten', () => {
    const g = newMaze(() => 0.5);
    g.orbs.clear();
    g.ready = 0;
    const ev = stepMaze(g, 1 / 60);
    expect(ev).toContain('clear');
    expect(g.level).toBe(2);
    expect(g.orbs.size).toBeGreaterThan(100);
  });

  it('has a maze with no dead ends', () => {
    const open = (x, y) => MAZE[y]?.[x] !== undefined && MAZE[y][x] !== '#';
    MAZE.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '#') return;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => open(x + dx, y + dy)).length;
      expect(n).toBeGreaterThanOrEqual(2);
    }));
  });
});

describe('Fanum Tax speed', () => {
  it('reaches top speed by 30 points with up to 5 hands', async () => {
    const { TUNING } = await import('../src/games/fanum-tax/engine.js');
    const g = newFanum(() => 0.5);
    g.score = 30;
    for (let i = 0; i < 40; i++) stepFanum(g, 0.1);
    expect(g.hands.length).toBeLessThanOrEqual(TUNING.maxHands);
    expect(g.hands.every((h) => h.reach === TUNING.minReach)).toBe(true);
  });
});
