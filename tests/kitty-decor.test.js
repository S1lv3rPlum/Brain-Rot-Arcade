import { describe, it, expect } from 'vitest';
import * as K from '../src/games/kitty-dollhouse/house.js';
import * as D from '../src/games/kitty-dollhouse/decor.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const house = (save = {}) => K.fromSave({ hearts: 100, ...save }, seeded(1));

describe('Kitty Dollhouse decorating', () => {
  it('starts with the plain rooms and the girl in her teal dress', () => {
    const m = house();
    expect(m.decor.rooms.kitchen).toEqual({ wall: null, floor: null, items: [] });
    expect(m.decor.girl).toEqual(D.DEFAULT_GIRL);
  });

  it('wallpaper costs hearts once, then it can go in any room', () => {
    const m = house({ hearts: 10 });
    expect(D.setWall(m, m.decor, 'kitchen', 'night')).toBe(true); // 10
    expect(m.hearts).toBe(0);
    expect(D.setWall(m, m.decor, 'bedroom', 'night')).toBe(true); // already yours
    expect(D.setWall(m, m.decor, 'spa', 'lilac')).toBe(false); // can't afford
    expect(m.decor.rooms.bedroom.wall).toBe('night');
  });

  it('furniture goes in the room and stays inside it', () => {
    const m = house();
    const it = D.addItem(m, m.decor, 'bedroom', 'sofa');
    expect(it).toBeTruthy();
    const r = K.ROOMS.bedroom;
    expect(it.x).toBeGreaterThanOrEqual(r.x0);
    expect(it.x).toBeLessThanOrEqual(r.x1);
    // dragged way off: still in the room, still on the floor
    D.moveItem(m, m.decor, 'bedroom', 0, -500, 10);
    const moved = m.decor.rooms.bedroom.items[0];
    expect(moved.x).toBe(r.x0 + D.ITEMS.sofa.size / 2);
    expect(moved.y).toBe(K.FLOOR_Y[r.floor] - 8);
    // wall things can go up and down the wall
    D.addItem(m, m.decor, 'bedroom', 'clock');
    D.moveItem(m, m.decor, 'bedroom', 1, 400, K.FLOOR_Y[r.floor] - 120);
    expect(m.decor.rooms.bedroom.items[1].y).toBeLessThan(K.FLOOR_Y[r.floor] - 50);
  });

  it('a room holds up to 8 things', () => {
    const m = house();
    for (let i = 0; i < 12; i++) D.addItem(m, m.decor, 'craft', 'plant');
    expect(m.decor.rooms.craft.items).toHaveLength(D.MAX_ITEMS);
    expect(m.hearts).toBe(100 - D.ITEMS.plant.cost); // bought once
    D.removeItem(m, m.decor, 'craft', 0);
    expect(m.decor.rooms.craft.items).toHaveLength(D.MAX_ITEMS - 1);
  });

  it('dress up the girl and the cats, and it all saves', () => {
    const m = house();
    expect(D.dressGirl(m, m.decor, 'dress', 'purple')).toBe(true);
    expect(D.dressGirl(m, m.decor, 'hair', 'pigtails')).toBe(true);
    expect(D.dressGirl(m, m.decor, 'acc', 'crown')).toBe(true);
    expect(D.dressCat(m, m.decor, m.cats[0], 'party')).toBe(true);
    D.setFloor(m, m.decor, 'music', 'rainbow');
    D.addItem(m, m.decor, 'garden', 'yarn');
    const again = K.fromSave(JSON.parse(JSON.stringify(K.toSave(m))), seeded(2));
    expect(again.decor.girl).toEqual({ hair: 'pigtails', dress: 'purple', shoes: 'pink', acc: 'crown' });
    expect(again.cats[0].acc).toBe('party');
    expect(again.decor.rooms.music.floor).toBe('rainbow');
    expect(again.decor.rooms.garden.items[0].k).toBe('yarn');
    expect(again.hearts).toBe(m.hearts);
  });

  it("can't wear what you haven't bought, even if a save says so", () => {
    const m = K.fromSave({ decor: { girl: { dress: 'rainbow', acc: 'crown' }, rooms: { spa: { wall: 'nope', items: [{ k: 'dragon' }, { k: 'plant' }] } } } }, seeded(1));
    expect(m.decor.girl.dress).toBe('teal');
    expect(m.decor.girl.acc).toBe('star');
    expect(m.decor.rooms.spa.wall).toBe(null);
    expect(m.decor.rooms.spa.items.map((i) => i.k)).toEqual(['plant']);
  });

  it('cats nap in their beds and play with their toys', () => {
    const m = house();
    D.addItem(m, m.decor, 'bedroom', 'catbed');
    D.addItem(m, m.decor, 'bedroom', 'yarn');
    for (const c of m.cats) K.moveCatTo(c, 'bedroom', null, m.rnd);
    const used = new Set();
    for (let i = 0; i < 1200; i++) { K.step(m, 0.05); for (const c of m.cats) if (c.use) used.add(c.use.kind); }
    expect(used.has('bed') || used.has('toy')).toBe(true);
  });
});
