import { describe, it, expect } from 'vitest';
import { judgeScore } from '../functions/scoring.js';
import { GAMES, ticketsForScore } from '../src/config/games.js';

describe('scores above the limit', () => {
  const kid = { beta: true };
  const aura = GAMES.find((g) => g.id === 'aura-army');
  it('a really high score counts as the max and pays full tickets (no error)', () => {
    const v = judgeScore({ gameId: 'aura-army', score: aura.maxScore * 4, kid });
    expect(v.ok).toBe(true);
    expect(v.score).toBe(aura.maxScore);
    expect(v.tickets).toBe(ticketsForScore(aura, aura.maxScore));
  });
  it('normal scores are unchanged', () => {
    const v = judgeScore({ gameId: 'aura-army', score: 800, kid });
    expect(v.score).toBe(800);
    expect(v.tickets).toBe(ticketsForScore(aura, 800));
  });
  it('junk is still turned away', () => {
    expect(judgeScore({ gameId: 'aura-army', score: -5, kid }).ok).toBe(false);
    expect(judgeScore({ gameId: 'aura-army', score: NaN, kid }).ok).toBe(false);
  });
  it('works for every game', () => {
    for (const g of GAMES.filter((x) => x.status === 'released')) {
      const v = judgeScore({ gameId: g.id, score: g.maxScore + 1, kid });
      expect(v.ok, g.id).toBe(true);
      expect(v.score).toBe(g.maxScore);
    }
  });
});
