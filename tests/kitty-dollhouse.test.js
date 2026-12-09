import { describe, it, expect } from 'vitest';
import * as K from '../src/games/kitty-dollhouse/house.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const run = (m, secs) => { for (let t = 0; t < secs; t += 0.05) K.step(m, 0.05); };

describe('Kitty Dollhouse', () => {
  it('starts with 2 cats and no hearts, and loads a save', () => {
    const m = K.fromSave(null, seeded(1));
    expect(m.cats).toHaveLength(2);
    expect(m.hearts).toBe(0);
    const back = K.fromSave(K.toSave({ ...m, hearts: 20, cats: [...m.cats, { breed: 'siamese', name: 'Mochi' }] }), seeded(2));
    expect(back.hearts).toBe(20);
    expect(back.cats.map((c) => c.breed)).toEqual(['tabby', 'calico', 'siamese']);
  });
  it('ignores junk in a save', () => {
    const m = K.fromSave({ hearts: -5, cats: [{ b: 'dragon', n: 'X' }, { b: 'tabby', n: 'Bean' }] }, seeded(1));
    expect(m.hearts).toBe(0);
    expect(m.cats).toHaveLength(1);
  });
  it('the girl rides the elevator to other floors', () => {
    const m = K.fromSave(null, seeded(3));
    K.goToRoom(m, 'bedroom');
    run(m, 12);
    expect(K.arrived(m)).toBe(true);
    expect(K.girlRoom(m)).toBe('bedroom');
    K.goToRoom(m, 'garden');
    run(m, 12);
    expect(K.girlRoom(m)).toBe('garden');
    K.goToRoom(m, 'kitchen');
    run(m, 12);
    expect(K.girlRoom(m)).toBe('kitchen');
    expect(m.girl.y).toBe(K.FLOOR_Y[0]);
  });
  it('cats only wish for things that are built, at most 2 at a time', () => {
    const m = K.fromSave({ cats: ['tabby', 'calico', 'ginger', 'black'].map((b, i) => ({ b, n: K.NAMES[i] })) }, seeded(4));
    run(m, 120);
    const wishes = m.cats.filter((c) => c.wish);
    expect(wishes.length).toBeGreaterThan(0);
    expect(wishes.length).toBeLessThanOrEqual(2);
    for (const c of wishes) expect(K.WISHES[c.wish].ready).toBe(true);
  });
  it('granting a wish gives hearts; petting gives a little, not over and over', () => {
    const m = K.fromSave(null, seeded(5));
    const c = m.cats[0];
    c.wish = 'hungry';
    expect(K.grant(m, c)).toBeGreaterThanOrEqual(3);
    expect(c.wish).toBe(null);
    const before = m.hearts;
    expect(K.petCat(m, m.cats[1])).toBe(true);
    expect(K.petCat(m, m.cats[1])).toBe(false);
    expect(m.hearts).toBe(before + 1);
  });
  it('the Sneaky Kitty gives hearts once, then hides somewhere else', () => {
    const m = K.fromSave(null, seeded(6));
    const room = m.sneaky.room;
    expect(K.findSneaky(m)).toBe(true);
    expect(K.findSneaky(m)).toBe(false);
    expect(m.hearts).toBe(5);
    run(m, 3);
    expect(m.sneaky.found).toBe(0);
    expect(m.sneaky.room).not.toBe(room);
  });
  it('adopting costs hearts, needs a real name, and stops at the max', () => {
    const m = K.fromSave(null, seeded(7));
    expect(K.adopt(m, 'tuxedo', 'Bean')).toBe(null);
    m.hearts = 1000;
    expect(K.adopt(m, 'tuxedo', 'Hacker')).toBe(null);
    const cost = K.adoptCost(m, 'tuxedo');
    const c = K.adopt(m, 'tuxedo', 'Bean');
    expect(c.breed).toBe('tuxedo');
    expect(m.hearts).toBe(1000 - cost);
    for (let i = 0; i < 20; i++) K.adopt(m, 'ginger', 'Taco');
    expect(m.cats.length).toBe(K.MAX_CATS);
  });
  it('every hiding spot is inside its room', () => {
    for (const [room, x] of K.SNEAKY_SPOTS) { const r = K.ROOMS[room]; expect(x).toBeGreaterThanOrEqual(r.x0); expect(x).toBeLessThanOrEqual(r.x1); }
  });
});

describe('Kitty Dollhouse: the girl never gets stuck', () => {
  it('tapping somewhere new while riding the elevator still gets her there', () => {
    const m = K.fromSave(null, seeded(3));
    K.goToRoom(m, 'bedroom');
    let n = 0; while (!m.girl.riding && n++ < 400) K.step(m, 0.05);
    run(m, 0.3);
    expect(m.girl.riding).toBe(true);
    K.goToRoom(m, 'kitchen'); // back to the floor she started on
    run(m, 15);
    expect(K.girlRoom(m)).toBe('kitchen');
    expect(m.girl.y).toBe(K.FLOOR_Y[0]);
  });
  it('a kid tapping all over the house for 5 minutes never strands her', () => {
    const rnd = seeded(11);
    const m = K.fromSave(null, seeded(12));
    const rooms = Object.keys(K.ROOMS);
    let next = 0;
    for (let t = 0; t < 300; t += 0.05) {
      if (t >= next) {
        next = t + rnd() * 2.5;
        const room = rooms[Math.floor(rnd() * rooms.length)];
        if (rnd() < 0.2) K.goTo(m, Math.floor(rnd() * 4), K.ELEV_X); else K.goToRoom(m, room);
      }
      K.step(m, 0.05);
      // she's always either standing on her floor or in the elevator
      if (!m.girl.riding) expect(Math.abs(m.girl.y - K.FLOOR_Y[m.girl.floor])).toBeLessThanOrEqual(1);
    }
    for (const room of rooms) {
      K.goToRoom(m, room);
      run(m, 15);
      expect(K.girlRoom(m)).toBe(room);
    }
  });
});

it('remembers that the help was seen', () => {
  const m = K.fromSave(null, seeded(1));
  expect(m.seenHelp).toBe(false);
  m.seenHelp = true;
  expect(K.fromSave(K.toSave(m), seeded(1)).seenHelp).toBe(true);
});
