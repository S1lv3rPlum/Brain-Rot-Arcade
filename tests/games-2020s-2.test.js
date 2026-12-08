import { describe, it, expect } from 'vitest';
import * as BB from '../src/games/block-blitz/engine.js';
import * as WR from '../src/games/wobble-run/engine.js';
import * as RB from '../src/games/rizz-ball/engine.js';
import { GAMES } from '../src/config/games.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

describe('Block Blitz', () => {
  it('filling a row clears it and scores', () => {
    const g = BB.newGame(seeded(2));
    for (let c = 0; c < 7; c++) g.board[0][c] = '#fff';
    g.hand[0] = { ...BB.PIECES.find((p) => p.id === 'dot'), color: '#f00' };
    BB.place(g, 0, 7, 0);
    expect(g.board[0].every((c) => !c)).toBe(true);
    expect(g.lines).toBe(1);
    expect(g.score).toBeGreaterThan(10);
  });
  it('rejects pieces that overlap or hang off the board', () => {
    const g = BB.newGame(seeded(3));
    const sq = { ...BB.PIECES.find((p) => p.id === 'sq'), color: '#f00' };
    expect(BB.fits(g, sq, 7, 0)).toBe(false);
    g.board[3][3] = '#fff';
    expect(BB.fits(g, sq, 2, 2)).toBe(false);
    expect(BB.fits(g, sq, 0, 0)).toBe(true);
  });
  it('a full random game ends with no moves', () => {
    const g = BB.newGame(seeded(7));
    let guard = 0;
    while (!g.over && guard++ < 500) {
      const i = g.hand.findIndex((p) => p && BB.anyFit(g, p));
      const p = g.hand[i];
      outer: for (let r = 0; r < BB.N; r++) for (let c = 0; c < BB.N; c++) if (BB.fits(g, p, c, r)) { BB.place(g, i, c, r); break outer; }
    }
    expect(g.over).toBe(true);
    expect(g.score).toBeGreaterThan(20);
  });
});

describe('Wobble Run', () => {
  it('runs three rounds or ends when you are knocked out', () => {
    for (const s of [1, 2, 3]) {
      const g = WR.newGame(seeded(s));
      g.all[0].me = false; // let the computer drive "you"
      g.all[0].skill = 0.9;
      let t = 0;
      while (!g.over && t < 600) { WR.step(g, 1 / 30); t += 1 / 30; }
      expect(g.over).toBe(true);
      const last = g.results[g.results.length - 1];
      expect(last.round === 2 || !last.qualified).toBe(true);
      expect(g.beans.length).toBe(WR.FIELD[g.round]);
    }
  });
  it('a fake door blocks you and a real one breaks open', () => {
    const g = WR.newGame(seeded(5));
    g.phase = 'race';
    const doors = { type: 'doors', y: 200, real: [false, true, false, false, false], open: Array(5).fill(false) };
    g.course = { obs: [doors], checkpoints: [0], len: 5000 };
    g.beans = [g.all[0]];
    const b = g.all[0];
    Object.assign(b, { x: WR.doorX(0), y: 150, vx: 0, vy: 0 });
    for (let i = 0; i < 60; i++) WR.step(g, 1 / 30);
    expect(b.y).toBeLessThan(200);
    Object.assign(b, { x: WR.doorX(1), y: 150, stun: 0 });
    for (let i = 0; i < 60; i++) WR.step(g, 1 / 30);
    expect(doors.open[1]).toBe(true);
    expect(b.y).toBeGreaterThan(200);
  });
});

describe('Rizz Ball', () => {
  it('a ball in the right goal scores for you', () => {
    const g = RB.newGame(0, seeded(1));
    g.phase = 'play';
    Object.assign(g.ball, { x: RB.W - 10, y: RB.FLOOR - 30, vx: 300, vy: 0 });
    RB.step(g, 1 / 60);
    expect(g.goals.you).toBe(1);
  });
  it('a full match ends, and the sleepy bot scores on an idle player', () => {
    const g = RB.newGame(0, seeded(4));
    let t = 0;
    while (!g.over && t < 300) { RB.step(g, 1 / 60); t += 1 / 60; }
    expect(g.over).toBe(true);
    expect(g.goals.bot).toBeGreaterThan(0);
    expect(g.result).toBe('lose');
  });
  it('double jump flips', () => {
    const g = RB.newGame(0, seeded(1));
    expect(RB.jump(g.you)).toBe('hop');
    g.you.onGround = false;
    expect(RB.jump(g.you)).toBe('hop');
    expect(g.you.flipT).toBeGreaterThan(0);
    expect(RB.jump(g.you)).toBe(null);
  });
});

it('batch 2 is in the 2020s', () => {
  for (const id of ['block-blitz', 'wobble-run', 'rizz-ball']) expect(GAMES.find((x) => x.id === id).year).toBeGreaterThanOrEqual(2020);
});
