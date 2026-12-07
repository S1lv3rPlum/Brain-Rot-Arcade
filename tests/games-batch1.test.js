import { describe, it, expect } from 'vitest';
import * as snake from '../src/games/sigma-snake/engine.js';
import * as blocks from '../src/games/block-rot/engine.js';
import * as reflex from '../src/games/rizz-reflex/engine.js';
import * as memory from '../src/games/mewing-memory/engine.js';
import { copyScore, themeScore, startLook, randomLook, PARTS, THEMES } from '../src/games/glow-up-salon/looks.js';
import { gameById, ticketsForScore } from '../src/config/games.js';

const fixed = (v) => () => v;

describe('Sigma Snake', () => {
  it('eats, grows, wraps walls, and ends on hitting itself', () => {
    const g = snake.newGame(fixed(0.5));
    g.food = [7, g.snake[0][1]];
    snake.step(g, g.every);
    expect(g.snake).toHaveLength(4);
    expect(g.score).toBe(snake.POINTS_PER_NUGGET);
    g.snake = [[snake.COLS - 1, 0], [snake.COLS - 2, 0], [snake.COLS - 3, 0]];
    g.food = [5, 5];
    snake.step(g, g.every + 0.001);
    expect(g.snake[0]).toEqual([0, 0]); // wrapped
    snake.turn(g, 'left'); // can't reverse
    expect(g.queue).toEqual([]);
    g.snake = [[5, 5], [6, 5], [6, 6], [5, 6], [4, 6], [4, 5]];
    g.dir = 'up'; g.queue = ['right'];
    snake.turn(g, 'down');
    g.queue = ['down'];
    g.food = [0, 0];
    snake.step(g, g.every + 0.001);
    expect(g.over).toBe(true);
  });
});

describe('Block Rot', () => {
  it('clears full lines for points', () => {
    const g = blocks.newGame(fixed(0));
    g.board[blocks.ROWS - 1] = Array(blocks.COLS).fill(1);
    g.board[blocks.ROWS - 1][0] = null;
    g.piece = { shape: 0, cells: [[0, 0], [0, 1], [0, 2], [0, 3]], x: 0, y: 0 }; // vertical I in column 0
    const ev = blocks.hardDrop(g);
    expect(ev).toContain('line');
    expect(g.lines).toBe(1);
    expect(g.score).toBeGreaterThanOrEqual(100);
  });
  it('stops pieces at the walls', () => {
    const g = blocks.newGame(fixed(0));
    for (let i = 0; i < 20; i++) blocks.move(g, -1);
    expect(g.piece.cells.every(([cx]) => g.piece.x + cx >= 0)).toBe(true);
  });
});

describe('Rizz Reflex', () => {
  it('averages five rounds and punishes early taps', () => {
    const g = reflex.newGame(fixed(0));
    reflex.tap(g); // start
    for (let r = 0; r < reflex.ROUNDS; r++) {
      if (r === 0) { expect(reflex.tap(g)).toBe('bonk'); } else {
        while (g.phase !== 'go') reflex.step(g, 0.05);
        reflex.step(g, 0.2);
        reflex.tap(g);
      }
      while (g.phase === 'result' && !g.over) reflex.step(g, 0.1);
    }
    expect(g.over).toBe(true);
    expect(g.times[0]).toBe(reflex.EARLY_MS);
    expect(g.score).toBeGreaterThan(200);
  });
  it('pays more tickets for faster times', () => {
    const game = gameById('rizz-reflex');
    expect(ticketsForScore(game, 250)).toBeGreaterThan(ticketsForScore(game, 600));
  });
});

describe('Mewing Memory', () => {
  it('matches pairs and moves through the levels', () => {
    const g = memory.newGame(fixed(0.3));
    g.banner = 0;
    const rects = memory.layout(g);
    const center = (i) => [rects[i].x + 5, rects[i].y + 5];
    const pair = (face) => g.cards.map((c, i) => (c.face === face ? i : -1)).filter((i) => i >= 0);
    const [a, b] = pair(g.cards[0].face);
    memory.tap(g, ...center(a));
    expect(memory.tap(g, ...center(b))).toMatch(/point|win/);
    expect(g.score).toBeGreaterThanOrEqual(memory.MATCH_POINTS);
  });
});

describe('Glow Up Salon', () => {
  it('scores copies and themes from 0 to 100', () => {
    const target = randomLook(fixed(0.4));
    expect(copyScore(target, target)).toBe(100);
    expect(copyScore(startLook(), target)).toBeLessThan(100);
    for (const t of THEMES) {
      const best = { ...startLook() };
      for (const p of PARTS) best[p.id] = (p.options.find((o) => o.tags.includes(t.id)) || p.options[0]).id;
      expect(themeScore(best, t.id)).toBe(100);
    }
  });
});
