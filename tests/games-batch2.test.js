import { describe, it, expect } from 'vitest';
import * as dodge from '../src/games/ohio-dodge/engine.js';
import * as inv from '../src/games/sus-invaders/engine.js';
import * as cross from '../src/games/ohio-crossing/engine.js';
import * as farm from '../src/games/aura-farmer/engine.js';
import * as barrel from '../src/games/barrel-brainrot/engine.js';

const fixed = (v) => () => v;

describe('Ohio Dodge', () => {
  it('shields block one hit; three hits end the game', () => {
    const g = dodge.newGame(fixed(0.9));
    const drop = (kind) => g.things.push({ kind, x: g.x, y: dodge.PLAYER_Y, r: 24, vy: 0, spin: 0 });
    drop('coin'); dodge.step(g, 0.01);
    expect(g.shield).toBe(1);
    drop('duck'); dodge.step(g, 0.01);
    expect(g.hearts).toBe(3);
    for (let i = 0; i < 3; i++) { g.hurt = 0; drop('pizza'); dodge.step(g, 0.01); }
    expect(g.over).toBe(true);
  });
});

describe('Sus Invaders', () => {
  it('shoots aliens for points and starts a new wave when they are gone', () => {
    const g = inv.newGame(fixed(0.99));
    const a = g.aliens[g.aliens.length - 1];
    g.shots.push({ x: a.x, y: a.y });
    inv.step(g, 0.001);
    expect(a.alive).toBe(false);
    expect(g.score).toBe(inv.ROW_POINTS[a.r]);
    for (const al of g.aliens) al.alive = false;
    inv.step(g, 0.001);
    expect(g.wave).toBe(2);
  });
});

describe('Ohio Crossing', () => {
  it('scores forward hops and loses a life on the road', () => {
    const g = cross.newGame(fixed(0.5));
    cross.hop(g, 'up');
    expect(g.score).toBe(10);
    const lane = g.lanes.find((l) => l.kind === 'road');
    lane.things = [{ x: 0, len: cross.COLS }];
    lane.speed = 0;
    g.py = lane.row;
    cross.step(g, 0.01);
    expect(g.lives).toBe(2);
  });
});

describe('Aura Farmer', () => {
  it('taps and upgrades add up, and the season ends', () => {
    const g = farm.newGame();
    for (let i = 0; i < 15; i++) farm.farm(g, 0, 0);
    expect(farm.buy(g, 'hoe')).toBe('win');
    expect(farm.tapPower(g)).toBe(2);
    expect(farm.buy(g, 'tree')).toBe('bonk');
    farm.step(g, farm.SEASON + 1);
    expect(g.over).toBe(true);
  });
});

describe('Barrel Brainrot', () => {
  it('climbs ladders and gets hit by meatballs', () => {
    const g = barrel.newGame(fixed(0.99));
    g.x = barrel.LADDERS[0][0];
    g.wantUp = 1;
    for (let i = 0; i < 60; i++) barrel.step(g, 0.05);
    expect(g.tier).toBeGreaterThanOrEqual(1);
    g.wantUp = 0;
    g.climb = null;
    g.balls = [{ x: g.x, tier: g.tier, fall: 0, spin: 0 }];
    g.spawn = 99;
    barrel.step(g, 0.001);
    expect(g.lives).toBe(2);
  });
});
