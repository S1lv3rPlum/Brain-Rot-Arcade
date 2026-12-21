import { describe, it, expect } from 'vitest';
import * as F from '../src/games/fanum-farm/farm.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const T0 = new Date(2026, 11, 9, 10, 0, 0).getTime();
const MIN = 60000;
const fresh = (save, now = T0) => F.fromSave(save, now, seeded(1));

describe('Fanum Farm', () => {
  it('starts small: coins, 6 plots, one chicken, three chores', () => {
    const m = fresh(null);
    expect(m.coins).toBe(30);
    expect(m.plots).toHaveLength(6);
    expect(m.animals.map((a) => a.kind)).toEqual(['chicken']);
    expect(m.chores.list).toHaveLength(3);
    expect(m.orders).toHaveLength(1);
  });

  it('crops grow in real time, even while you are away', () => {
    const m = fresh(null);
    expect(F.plant(m, 0, 'potato', T0)).toBe(true);
    expect(m.coins).toBe(28);
    expect(F.harvest(m, 0, T0 + MIN)).toBe(false);
    // leave and come back later
    const back = fresh(F.toSave(m), T0 + 3 * MIN);
    expect(F.harvest(back, 0, T0 + 3 * MIN)).toBe(true);
    expect(back.barn.potato).toBe(1);
  });

  it('watering makes a crop grow faster and gives a bonus one', () => {
    const m = fresh(null);
    F.plant(m, 0, 'potato', T0);
    expect(F.water(m, 0, T0)).toBe(true);
    expect(F.water(m, 0, T0)).toBe(false);
    expect(m.plots[0].at).toBe(T0 + 2 * MIN * 0.7);
    expect(F.harvest(m, 0, T0 + 1.5 * MIN)).toBe(true);
    expect(m.barn.potato).toBe(2);
  });

  it("can't plant locked crops or without coins", () => {
    const m = fresh({ coins: 1 });
    expect(F.plant(m, 0, 'pumpkin', T0)).toBe(false);
    expect(F.plant(m, 0, 'potato', T0)).toBe(false);
    expect(F.plant(m, 0, 'wheat', T0)).toBe(true);
  });

  it('chickens fill their nest up to a limit', () => {
    const m = fresh(null);
    F.tick(m, T0 + 60 * 1000);
    expect(m.animals[0].have).toBe(3);
    F.tick(m, T0 + 60 * MIN);
    expect(m.animals[0].have).toBe(F.ANIMALS.chicken.cap);
    expect(F.collect(m, 0)).toBe(6);
    expect(m.barn.egg).toBe(6);
  });

  it('cooks recipes from what is in the barn', () => {
    const m = fresh({ barn: { potato: 4 } });
    expect(F.cook(m, 'fries')).toBe(true);
    expect(m.barn).toEqual({ potato: 1, fries: 1 });
    expect(F.cook(m, 'fries')).toBe(false);
  });

  it('customers pay more than selling, and new ones come along', () => {
    const m = fresh({ barn: { wheat: 50, potato: 50, egg: 50 } });
    const o = m.orders[0];
    const base = Object.entries(o.want).reduce((s, [id, n]) => s + F.itemInfo(id).price * n, 0);
    expect(o.pay).toBeGreaterThan(base);
    const coins = m.coins;
    if (F.canFill(m, o)) {
      expect(F.fill(m, o.id, T0)).toBe(true);
      expect(m.coins).toBe(coins + o.pay);
    }
    F.tick(m, T0 + 25000);
    expect(m.orders.length).toBeGreaterThan(0);
    F.tick(m, T0 + 50000); F.tick(m, T0 + 75000);
    expect(m.orders.length).toBeLessThanOrEqual(F.ORDER_SLOTS);
  });

  it('helpers run the farm while you are away', () => {
    const m = fresh({ coins: 5000, level: 4 });
    expect(F.hire(m, 'collector')).toBe(true);
    expect(F.hire(m, 'harvester')).toBe(true);
    expect(F.hire(m, 'seller')).toBe(true);
    for (let i = 0; i < 6; i++) F.plant(m, i, 'potato', T0);
    const coins = m.coins;
    // gone 2 hours
    const back = fresh(F.toSave(m), T0 + 120 * MIN);
    // eggs kept coming (more than one nest's worth), Stan sold the extra
    expect(back.coins).toBeGreaterThan(coins + 100);
    expect(back.barn.egg).toBeLessThanOrEqual(F.KEEP);
    // Tia kept replanting
    expect(back.plots.every((p) => p && p.c === 'potato')).toBe(true);
  });

  it('upgrading a helper makes them faster, up to a max', () => {
    const m = fresh({ coins: 1e6 });
    F.hire(m, 'collector');
    const slow = F.helperEvery('collector', 1);
    for (let i = 0; i < 10; i++) F.hire(m, 'collector');
    expect(m.helpers.collector.lv).toBe(F.HELPER_MAX);
    expect(F.helperEvery('collector', F.HELPER_MAX)).toBeLessThan(slow / 3);
  });

  it('levels up from farming and unlocks new things', () => {
    const m = fresh({ barn: { potato: 300 } });
    for (let i = 0; i < 60; i++) F.cook(m, 'fries');
    expect(m.level).toBeGreaterThan(3);
    expect(F.unlocked(m, F.CROPS)).toContain('tomato');
  });

  it('chores pay once per day, with a bonus for all three', () => {
    const m = fresh(null);
    expect(F.unpaidPoints(m)).toBe(0);
    for (const c of m.chores.list) c.have = c.need;
    expect(F.unpaidPoints(m)).toBe(3 * F.CHORE_POINTS + F.CHORE_BONUS);
    expect(F.payChores(m)).toBe(80);
    expect(F.payChores(m)).toBe(0);
    // same day, come back: still paid
    const again = fresh(F.toSave(m), T0 + 60 * MIN);
    expect(F.unpaidPoints(again)).toBe(0);
    // next day: new chores
    const tomorrow = fresh(F.toSave(m), T0 + 24 * 60 * MIN);
    expect(tomorrow.chores.day).not.toBe(m.chores.day);
    expect(tomorrow.chores.list.every((c) => c.have === 0)).toBe(true);
  });

  it('chores count what you do', () => {
    const m = fresh({ coins: 500, barn: { potato: 30, wheat: 10, egg: 10, milk: 5 } });
    m.chores = { day: F.dayKey(T0), list: [{ id: 'plant', need: 2, have: 0 }, { id: 'cook', need: 2, have: 0 }, { id: 'water', need: 1, have: 0 }], paid: 0 };
    F.plant(m, 0, 'wheat', T0); F.plant(m, 1, 'wheat', T0);
    F.cook(m, 'fries'); F.cook(m, 'fries');
    F.water(m, 0, T0);
    expect(F.unpaidPoints(m)).toBe(80);
  });

  it('a broke farm gets a little gift so nobody gets stuck', () => {
    const m = fresh({ coins: 0, animals: [] });
    expect(m.coins).toBeGreaterThan(0);
  });

  it('ignores junk in a save', () => {
    const m = fresh({ coins: -50, level: 999, plots: [{ c: 'dragonfruit' }], animals: [{ kind: 'dragon' }], barn: { gold: 5, egg: -3 }, helpers: { wizard: { lv: 3 } } });
    expect(m.coins).toBe(10); // nothing at all, so the gift kicks in
    expect(m.level).toBe(F.MAX_LEVEL);
    expect(m.plots[0]).toBe(null);
    expect(m.animals).toHaveLength(0);
    expect(m.barn).toEqual({});
    expect(m.helpers).toEqual({});
  });

  it('chores are picked the same way for everyone on a day', () => {
    expect(F.choresFor('2026-12-9')).toEqual(F.choresFor('2026-12-9'));
    expect(new Set(F.choresFor('2026-12-9').map((c) => c.id)).size).toBe(3);
  });
});

describe('Fanum Farm friends', () => {
  it('shares a small view of the farm, without coins or the barn', () => {
    const m = fresh({ coins: 500, barn: { egg: 3 }, decor: ['pond'] });
    F.plant(m, 0, 'potato', T0);
    const v = F.publicView(m);
    expect(v).toEqual({ lv: 1, plots: [{ c: 'potato', at: T0 + 2 * MIN, w: 0 }, 0, 0, 0, 0, 0], an: ['chicken'], decor: ['pond'] });
    expect(JSON.stringify(v)).not.toMatch(/coins|barn|egg/);
  });

  it('shows which of a friend\'s crops are thirsty', () => {
    const v = { plots: [{ c: 'potato', at: T0 + 2 * MIN, w: 0 }, ['wheat', T0 - 1, 0], { c: 'carrot', at: T0 + MIN, w: 1 }, 0, ['dragonfruit', 1, 0]] };
    const p = F.friendPlots(v, T0);
    expect(p[0].thirsty).toBe(true);
    expect(p[1].ready).toBe(true);
    expect(p[1].thirsty).toBe(false);
    expect(p[2].thirsty).toBe(false);
    expect(p[3]).toBe(null);
    expect(p[4]).toBe(null);
    expect(F.friendPlots(null, T0)).toEqual([]);
  });

  it('helping a friend pays a few coins, up to 5 times a day per friend', () => {
    const m = fresh(null);
    const coins = m.coins;
    for (let i = 0; i < 7; i++) F.helped(m, 'mia', T0);
    expect(m.coins).toBe(coins + 5 * F.FRIEND_PAY);
    expect(F.helpsLeft(m, 'mia', T0)).toBe(0);
    expect(F.helpsLeft(m, 'leo', T0)).toBe(5);
    expect(F.helpsLeft(m, 'mia', T0 + 24 * 60 * MIN)).toBe(5);
    // remembered after saving
    expect(F.helpsLeft(fresh(F.toSave(m), T0 + MIN), 'mia', T0 + MIN)).toBe(0);
  });

  it("a friend's watering makes your crop grow faster, even if you open the farm later", () => {
    const m = fresh({ level: 5 });
    expect(F.plant(m, 0, 'corn', T0)).toBe(true);
    const back = fresh(F.toSave(m), T0 + 30 * MIN);
    expect(F.friendWatered(back, 0, T0 + 10 * MIN, 'Mia')).toBe(true);
    // 35 minutes were left when Mia watered; now 30% less
    expect(back.plots[0].at).toBe(T0 + 10 * MIN + 35 * MIN * 0.7);
    expect(back.plots[0].by).toBe('Mia');
    // only once
    expect(F.friendWatered(back, 0, T0 + 11 * MIN, 'Leo')).toBe(false);
  });

  it("doesn't water a different crop than the one the friend saw", () => {
    const m = fresh(null);
    F.plant(m, 0, 'wheat', T0);
    F.harvest(m, 0, T0 + 2 * MIN);
    F.plant(m, 0, 'wheat', T0 + 5 * MIN);
    // watering sent back when the old wheat was growing
    expect(F.friendWatered(m, 0, T0 + 30000, 'Mia')).toBe(false);
    expect(F.friendWatered(m, 5, T0, 'Mia')).toBe(false);
  });
});
