import { describe, it, expect } from 'vitest';
import * as I from '../src/games/monster-island/island.js';
import { PARTS } from '../src/games/monster-island/song.js';
import { gameById } from '../src/config/games.js';

const T = 1_000_000_000_000;

describe('Monster Melody Island', () => {
  it('every monster sings a real part, and every element combo has a name', () => {
    for (const m of I.MONSTERS) expect(PARTS[m.part], m.id).toBeTruthy();
    expect(new Set(I.MONSTERS.map((m) => m.part)).size).toBe(I.MONSTERS.length); // no two sing the same part
    const pairs = I.MONSTERS.filter((m) => m.els.length === 2);
    expect(pairs.length).toBe(10);
    expect(gameById('monster-island')).toBeTruthy();
  });

  it('starts with two singing monsters and some coins', () => {
    const g = I.newIsland(T);
    expect(g.mons.map((m) => m.k)).toEqual(['embertot', 'bubbloo']);
    expect(g.coins).toBeGreaterThan(0);
  });

  it('coins pile up while away, up to a full bank, and collecting keeps leftovers', () => {
    const g = I.newIsland(T);
    const m = g.mons[0];
    expect(I.banked(m, T + 10 * 60000)).toBe(20); // 2 a minute
    expect(I.banked(m, T + 999 * 60000)).toBe(I.BANK_MINUTES * 2);
    const before = g.coins;
    expect(I.collect(g, m.id, T + 10.75 * 60000)).toBe(21);
    expect(g.coins).toBe(before + 21);
    expect(I.banked(m, T + 10.75 * 60000)).toBe(0); // 0.25 min left over: half a coin
    expect(I.banked(m, T + 11 * 60000)).toBe(1);
  });

  it('feeding levels a monster up and makes it earn more', () => {
    const g = I.newIsland(T);
    g.food = 100;
    const m = g.mons[0];
    const r0 = I.coinRate(m);
    I.feed(g, m.id);
    const r = I.feed(g, m.id);
    expect(r.level).toBe(2);
    expect(I.coinRate(m)).toBeGreaterThan(r0);
    g.food = 0;
    expect(I.feed(g, m.id).err).toMatch(/food/);
  });

  it('breeding two elements can make the combo, or one of the parents', () => {
    expect(I.breedOptions('embertot', 'bubbloo')).toEqual([{ k: 'steamy', chance: 0.5 }, { k: 'embertot', chance: 0.25 }, { k: 'bubbloo', chance: 0.25 }]);
    expect(I.breedOptions('steamy', 'sproutle')[0].k).toBe('jungle-jammer');
    // 4 elements: no such monster, so one of the parents
    expect(I.breedOptions('steamy', 'mossmo').map((o) => o.k)).toEqual(['steamy', 'mossmo']);
    const g = I.newIsland(T);
    const [a, b] = g.mons;
    expect(I.startBreed(g, a.id, b.id, T, () => 0.1)).toBe(null);
    expect(g.breed.r).toBe('steamy');
    expect(I.tick(g, T + 60000)).toBe(null);
    expect(I.tick(g, T + I.BREED_MINUTES[2] * 60000)).toBe('egg');
    const r = I.hatch(g, T + 5 * 60000);
    expect(r).toEqual({ k: 'steamy', isNew: true });
    expect(g.mons.length).toBe(3);
    expect(g.seen).toContain('steamy');
  });

  it('a full island stops buying and hatching', () => {
    const g = I.newIsland(T);
    g.coins = 1e6;
    while (g.mons.length < g.slots) expect(I.buyMonster(g, 'sproutle', T)).toBe(null);
    expect(I.buyMonster(g, 'sproutle', T)).toMatch(/full/);
    expect(I.buySlot(g)).toBe(null);
    expect(g.slots).toBe(I.START_SLOTS + 1);
    expect(I.buyMonster(g, 'steamy', T)).toMatch(/Breed/);
  });

  it('old or broken saves load safely', () => {
    const g = I.fromSave({ coins: NaN, mons: [{ k: 'nope' }, { k: 'whiffle', lv: 99 }], slots: 99 }, T);
    expect(g.coins).toBe(0);
    expect(g.mons.map((m) => m.k)).toEqual(['whiffle']);
    expect(g.mons[0].lv).toBe(I.MAX_LEVEL);
    expect(g.slots).toBe(I.MAX_SLOTS);
    expect(I.fromSave(null, T).mons.length).toBe(2);
  });

  it('friends: a public view to visit, and one like per friend per day', () => {
    const g = I.newIsland(T);
    const v = I.publicView(g);
    expect(v.mons).toEqual([{ k: 'embertot', lv: 1 }, { k: 'bubbloo', lv: 1 }]);
    expect(I.friendMons({ mons: [{ k: 'whiffle', lv: 3 }, { k: 'nope' }] }).map((m) => m.k)).toEqual(['whiffle']);
    expect(I.friendMons(null)).toEqual([]);
    const c = g.coins;
    expect(I.like(g, 'amy', T)).toBe(null);
    expect(g.coins).toBe(c + I.VISIT_COINS);
    expect(I.like(g, 'amy', T + 3600000)).toMatch(/already/);
    expect(I.like(g, 'amy', T + 86400000)).toBe(null); // next day
    I.gotLike(g);
    expect(g.likes).toBe(1);
    const back = I.fromSave(I.toSave(g), T);
    expect(back.likes).toBe(1);
    expect(I.likedToday(back, 'amy', T + 86400000)).toBe(true);
  });

  it('rhythm: notes on the beat after a count-in, judged by timing', () => {
    const notes = I.rhythmNotes(() => 0.5);
    expect(Math.min(...notes.map((n) => n.beat))).toBe(4);
    expect(I.judge(30)).toBe(2);
    expect(I.judge(-100)).toBe(1);
    expect(I.judge(300)).toBe(0);
  });
});
