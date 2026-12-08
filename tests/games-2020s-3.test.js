import { describe, it, expect } from 'vitest';
import * as DR from '../src/games/daily-rot/engine.js';
import * as MM from '../src/games/munch-math/engine.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

describe('Daily Rot', () => {
  it('colors letters like the real thing, repeats included', () => {
    expect(DR.score('APPLE', 'APPLE')).toEqual(['hit', 'hit', 'hit', 'hit', 'hit']);
    expect(DR.score('PAPER', 'APPLE')).toEqual(['near', 'near', 'hit', 'near', 'miss']);
    expect(DR.score('LLAMA', 'HELLO')).toEqual(['near', 'near', 'miss', 'miss', 'miss']);
  });
  it('every word is 5 letters and there are no repeats', () => {
    expect(DR.WORDS.every((x) => x.w.length === 5 && /^[A-Z]+$/.test(x.w))).toBe(true);
    expect(new Set(DR.WORDS.map((x) => x.w)).size).toBe(DR.WORDS.length);
  });
  it('today\'s word is the same for everyone, and it changes each day', () => {
    const a = DR.newGame({ day: 20000, rnd: seeded(1) });
    const b = DR.newGame({ day: 20000, rnd: seeded(2) });
    expect(a.picks[0]).toBe(b.picks[0]);
    expect(DR.dailyIndex(20000)).not.toBe(DR.dailyIndex(20001));
    const again = DR.newGame({ day: 20000, playedDaily: true, rnd: seeded(3) });
    expect(again.picks).not.toContain(DR.dailyIndex(20000));
  });
  it('solving scores more with fewer guesses and hints cost points', () => {
    const g = DR.newGame({ day: 1, rnd: seeded(1) });
    const w = DR.current(g).w;
    for (const ch of w) DR.type(g, ch);
    expect(DR.submit(g)).toBe('solved');
    const fast = g.score;
    DR.next(g);
    DR.hint(g);
    const w2 = DR.current(g).w;
    for (const ch of 'ZZZZZ') DR.type(g, ch);
    DR.submit(g);
    for (const ch of w2) DR.type(g, ch);
    DR.submit(g);
    expect(g.score - fast).toBeLessThan(fast);
  });
});

describe('Munch Math', () => {
  it('every level makes sensible problems at every difficulty', () => {
    const rnd = seeded(9);
    MM.LEVELS.forEach((L, lv) => {
      for (const d of [0, 0.5, 1]) for (let i = 0; i < 60; i++) {
        const p = MM.makeProblem(lv, d, rnd);
        const real = p.sym === '+' ? p.a + p.b : p.sym === '−' ? p.a - p.b : p.sym === '×' ? p.a * p.b : p.a / p.b;
        expect(real).toBe(p.ans);
        expect(Number.isInteger(p.ans) && p.ans >= 0).toBe(true);
        expect([p.a, p.b, p.ans]).not.toContain(67);
        expect([p.a, p.b, p.ans]).not.toContain(69);
        if (lv <= 3) expect(Math.max(p.a, p.b, p.ans)).toBeLessThanOrEqual(10);
        if (lv <= 6) expect(Math.max(p.a, p.b, p.ans)).toBeLessThanOrEqual(20);
        const c = MM.choicesFor(p, rnd);
        expect(c).toHaveLength(4);
        expect(c.map((x) => x.v)).toContain(p.ans);
        expect(new Set(c.map((x) => x.v)).size).toBe(4);
      }
    });
  });
  it('gets harder when you are right and easier when you miss', () => {
    const g = MM.newGame(1, seeded(2));
    const d0 = g.d;
    MM.answer(g, g.prob.ans); MM.advance(g);
    expect(g.d).toBeGreaterThan(d0);
    const d1 = g.d;
    MM.answer(g, -1); MM.advance(g);
    expect(g.d).toBeLessThan(d1);
  });
  it('15 snacks end the level; 10 right passes, and stopping early keeps points', () => {
    const g = MM.newGame(0, seeded(3));
    for (let i = 0; i < 15; i++) { MM.answer(g, i < 10 ? g.prob.ans : -1); MM.advance(g); }
    expect(g.over).toBe(true);
    expect(g.won).toBe(true);
    const h = MM.newGame(0, seeded(4));
    for (let i = 0; i < 4; i++) { MM.answer(h, h.prob.ans); MM.advance(h); }
    MM.finish(h);
    expect(h.over).toBe(true);
    expect(h.won).toBe(false);
    expect(h.score).toBeGreaterThan(0);
  });
});
