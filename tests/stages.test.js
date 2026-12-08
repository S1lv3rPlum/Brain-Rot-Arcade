import { describe, it, expect } from 'vitest';
import * as flappy from '../src/games/flappy-nugget/engine.js';
import * as snake from '../src/games/sigma-snake/engine.js';
import * as dodge from '../src/games/ohio-dodge/engine.js';
import * as cross from '../src/games/ohio-crossing/engine.js';
import * as fanum from '../src/games/fanum-tax/engine.js';
import * as block from '../src/games/block-rot/engine.js';
import { stageOf, updateStage } from '../src/games/kit.jsx';

describe('endless game stages', () => {
  it('every game has 5 stages that start at 0 (or crossing 1) and go up', () => {
    for (const S of [flappy.STAGES, snake.STAGES, dodge.STAGES, cross.STAGES, fanum.STAGES, block.STAGES]) {
      expect(S).toHaveLength(5);
      for (let i = 1; i < S.length; i++) expect(S[i].at).toBeGreaterThan(S[i - 1].at);
      for (const s of S.slice(1)) expect(s.note).toBeTruthy();
    }
  });
  it('stage helpers', () => {
    const S = [{ at: 0 }, { at: 10 }, { at: 20 }];
    expect(stageOf(S, 15)).toBe(1);
    const g = {};
    expect(updateStage(g, S, 5, 0.1)).toBe(false);
    expect(updateStage(g, S, 12, 0.1)).toBe(true);
    expect(g.stageT).toBeGreaterThan(2);
  });
  it('Flappy moves up a stage after 10 points', () => {
    const g = flappy.newGame(() => 0.5);
    g.started = true;
    g.score = 9;
    g.pipes = [{ x: flappy.W * 0.3 - 40, top: 0, base: 0, gap: 9999, scored: false }];
    g.y = 300;
    flappy.step(g, 0.01);
    expect(g.stage).toBe(1);
  });
  it('Fanum Tax gift hands give a fry when left alone, and gloves need 2 taps', () => {
    const g = fanum.newGame(() => 0.99);
    g.fries = 5;
    g.hands = [{ hole: 0, age: 0, reach: 0.1, kind: 'gift', hp: 1 }];
    fanum.step(g, 0.2);
    expect(g.fries).toBe(6);
    g.hands = [{ hole: 4, age: 0, reach: 9, kind: 'tough', hp: 2 }];
    const p = fanum.holePos(4);
    expect(fanum.tap(g, p.x, p.y - 20)).toBe(0);
    expect(fanum.tap(g, p.x, p.y - 20)).toBe(2);
  });
  it('Sigma Snake bumps into rocks', () => {
    const g = snake.newGame(() => 0.5);
    const [hx, hy] = g.snake[0];
    g.rocks = [[hx + 1, hy]];
    for (let i = 0; i < 5 && !g.over; i++) snake.step(g, g.every);
    expect(g.over).toBe(true);
  });
  it('Block Rot junk rows push up from the bottom', () => {
    const g = block.newGame(() => 0.5);
    block.addJunk(g);
    expect(g.board[block.ROWS - 1].filter(Boolean)).toHaveLength(block.COLS - 1);
  });
  it('Ohio Dodge lasers hurt when you stand in them', () => {
    const g = dodge.newGame(() => 0.5);
    g.stage = 4; g.score = 1200;
    g.lasers = [{ x: g.x, t: 1.25 }];
    dodge.step(g, 0.01);
    expect(g.hearts).toBe(2);
  });
});
