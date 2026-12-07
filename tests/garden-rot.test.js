import { describe, it, expect } from 'vitest';
import * as gr from '../src/games/garden-rot/engine.js';

describe('Garden Rot', () => {
  it('plants with sunbeans and shoots a Brain Rot in its lane', () => {
    const g = gr.newGame(0);
    g.queue = [];
    expect(gr.pickSeed(g, 'pea')).toBe('tap');
    gr.tap(g, gr.laneX(2), gr.rowY(8));
    expect(g.plants).toHaveLength(1);
    expect(g.sun).toBe(50);
    g.rots.push({ kind: 'snail', lane: 2, y: gr.GRID_TOP + 10, hp: 3, max: 3, slow: 0, dug: true, chew: 0 });
    for (let i = 0; i < 200 && g.rots.length; i++) gr.step(g, 0.05);
    expect(g.rots).toHaveLength(0);
    expect(g.won).toBe(true);
  });
  it('locks plants until later levels and sends a boss on level 5', () => {
    expect(gr.plantsFor(0)).toEqual(['sprout', 'pea']);
    expect(gr.plantsFor(14)).toHaveLength(7);
    expect(gr.waveFor(4).some((q) => q.kind === 'boss')).toBe(true);
    expect(gr.waveFor(3).some((q) => q.kind === 'boss')).toBe(false);
  });
  it('a leaf blower saves the lane once, then hearts go', () => {
    const g = gr.newGame(0);
    g.queue = [];
    const rot = () => ({ kind: 'gnome', lane: 0, y: gr.HOUSE_Y - 1, hp: 99, max: 99, slow: 0, dug: true, chew: 0 });
    g.rots.push(rot());
    gr.step(g, 0.5);
    expect(g.blowers[0]).toBe(false);
    expect(g.hearts).toBe(3);
    g.over = false; g.rots.push(rot());
    gr.step(g, 0.5);
    expect(g.hearts).toBe(2);
  });
  it('a Mewing Mole digs under the first plant', () => {
    const g = gr.newGame(5);
    g.queue = [];
    g.plants.push({ kind: 'wall', lane: 1, row: 3, hp: 40 });
    g.rots.push({ kind: 'mole', lane: 1, y: gr.rowY(3) - 30, hp: 12, max: 12, slow: 0, dug: false, chew: 0 });
    gr.step(g, 0.1); gr.step(g, 0.1);
    expect(g.rots[0].dug).toBe(true);
    expect(g.rots[0].y).toBeGreaterThan(gr.rowY(3));
  });
});
