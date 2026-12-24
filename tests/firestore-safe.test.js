// Every game's save goes to Firestore, which rejects some shapes: lists inside
// lists, undefined values, and NaN. A rejected save silently loses progress
// (that happened to Fanum Farm), so check them all here.
import { describe, it, expect } from 'vitest';
import * as Farm from '../src/games/fanum-farm/farm.js';
import * as Kitty from '../src/games/kitty-dollhouse/house.js';
import * as Decor from '../src/games/kitty-dollhouse/decor.js';
import * as Goat from '../src/games/goat-town/engine.js';
import * as Mech from '../src/games/mech-mayhem/parts.js';
import * as Mow from '../src/games/mow-town/shop.js';
import * as Isle from '../src/games/monster-island/island.js';

function problems(v, path = 'save', inArray = false) {
  if (v === undefined) return [`${path} is undefined`];
  if (typeof v === 'number' && !Number.isFinite(v)) return [`${path} is ${v}`];
  if (Array.isArray(v)) {
    if (inArray) return [`${path} is a list inside a list`];
    return v.flatMap((x, i) => problems(x, `${path}[${i}]`, true));
  }
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => problems(x, `${path}.${k}`, false));
  return [];
}
const ok = (v) => expect(problems(v)).toEqual([]);

describe('saves Firestore will accept', () => {
  it('Fanum Farm (and the view friends see)', () => {
    const now = Date.now();
    const m = Farm.fromSave({ coins: 5000, level: 6 }, now);
    Farm.plant(m, 0, 'potato', now); Farm.water(m, 0, now); Farm.plant(m, 1, 'wheat', now);
    Farm.buyAnimal(m, 'cow'); Farm.hire(m, 'collector'); Farm.buyDecor(m, 'pond'); Farm.helped(m, 'mia', now);
    Farm.friendWatered(m, 1, now + 1000, 'Mia');
    ok(Farm.toSave(m));
    ok(Farm.publicView(m));
  });
  it('Kitty Dollhouse', () => {
    const m = Kitty.fromSave({ hearts: 200 });
    Decor.setWall(m, m.decor, 'kitchen', 'night'); Decor.addItem(m, m.decor, 'bedroom', 'catbed'); Decor.dressGirl(m, m.decor, 'dress', 'pink'); Decor.dressCat(m, m.decor, m.cats[0], 'crown');
    ok(Kitty.toSave(m));
  });
  it('Goat Town', () => {
    const g = Goat.newGame(Math.random, { bank: 5000 });
    Goat.buy(g, 'animal', 'cow'); Goat.wear(g, 'animal', 'cow'); Goat.step(g, { mx: 1 }, 0.5);
    ok(Goat.toSave(g, {}));
  });
  it('Mech Mayhem', () => {
    const gs = Mech.garageFromSave({ coins: 5000 });
    Mech.buyPart(gs, 'weapon', 'laser'); Mech.equip(gs, 'left', 'laser'); Mech.upgradePart(gs, 'weapon', 'laser'); Mech.buyPattern(gs, 'flames');
    ok(Mech.garageToSave(gs));
  });
  it('Monster Melody Island', () => {
    const now = Date.now();
    const g = Isle.newIsland(now);
    g.coins = 5000;
    Isle.buyMonster(g, 'sproutle', now);
    Isle.startBreed(g, g.mons[0].id, g.mons[2].id, now, () => 0.1);
    ok(Isle.toSave(g));
    ok(Isle.toSave(Isle.fromSave(Isle.toSave(g), now + 1e7)));
    Isle.like(g, 'friend', now);
    ok(Isle.toSave(g));
    ok(Isle.publicView(g));
  });

  it('Mow Town', () => {
    const s = Mow.shopFromSave({ coins: 5000 });
    Mow.pick(s, 'mower', 'rider'); Mow.upgrade(s, 'width'); Mow.buyRobot(s); s.stars.grandma = 2;
    ok(Mow.shopToSave(s));
  });
  it('the checker catches lists inside lists', () => {
    expect(problems({ plots: [['potato', 1, 0]] })).toEqual(['save.plots[0] is a list inside a list']);
  });
});
