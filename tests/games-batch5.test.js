import { describe, it, expect } from 'vitest';
import * as cat from '../src/games/cat-burglar/engine.js';
import * as snap from '../src/games/brain-rot-snap/engine.js';
import * as kart from '../src/games/nugget-kart/engine.js';

describe('Cat Burglar', () => {
  it('walks, picks things up, and whips dogs', () => {
    const g = cat.newGame();
    for (let i = 0; i < 40; i++) cat.step(g, 0.05); // banner
    g.keys.right = true;
    const x0 = g.cat.x;
    for (let i = 0; i < 10; i++) cat.step(g, 0.05);
    expect(g.cat.x).toBeGreaterThan(x0);
    g.items.push({ kind: 'gem', x: g.cat.x + 10, y: g.cat.y + 13 });
    cat.step(g, 0.016);
    expect(g.score).toBe(50);
    g.dogs.push({ x: g.cat.x + g.cat.w + 4, y: g.cat.y, w: 30, h: 28, vx: 0, stun: 0, alive: true });
    g.cat.face = 1;
    cat.whip(g);
    cat.step(g, 0.016);
    expect(g.dogs[g.dogs.length - 1].alive).toBe(false);
  });
  it('has an exit in every level', () => {
    for (const L of cat.LEVELS) expect(L.map.join('')).toContain('E');
  });
});

describe('Brain Rot Snap', () => {
  it('scores a centered photo and uses film', () => {
    const g = snap.newGame(() => 0.5);
    const b = g.buddies[0];
    b.state = 'silly';
    g.x = 400;
    const p = snap.screenPos(g, b);
    snap.setAim(g, p.x, p.y);
    expect(snap.snap(g)).toBe('win');
    expect(g.film).toBe(snap.FILM - 1);
    expect(g.score).toBeGreaterThan(150);
  });
  it('wakes sleepy buddies with a nugget', () => {
    const g = snap.newGame(() => 0.5);
    const dino = g.buddies.find((b) => b.kind === 'dino');
    g.x = dino.x - 100;
    snap.setAim(g, snap.screenPos(g, dino).x, snap.GROUND);
    snap.throwNugget(g);
    expect(dino.state).not.toBe('sleep');
  });
});

describe('Nugget Kart', () => {
  it('closes the track loop and finishes a race', () => {
    const g = kart.newGame(() => 0.5, 1);
    expect(g.track).toHaveLength(kart.SAMPLES);
    // let the computer drive for you
    g.karts[0].ai = true;
    for (let i = 0; i < 20000 && !g.over; i++) kart.step(g, 0.05);
    expect(g.over).toBe(true);
    expect(g.score).toBeGreaterThan(0);
  });
});
