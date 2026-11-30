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
