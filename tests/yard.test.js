import { describe, it, expect } from 'vitest';
import {
  LAWN, MAX_LAWN, canPlaceLawn, lawnFootprint, yardBlocked, fullHouse, checkHomeBuy, homeItem,
  statueLevel, statueRoom, STATUE_LEVELS, STATUE_MAX, STATUE_KINDS, YARD_PATH,
} from '../src/config/home.js';

const house = (lawn = [], yard = ['mailbox']) => fullHouse({ yard, lawn });

describe('lawn ornaments', () => {
  it('every ornament has a price and a size', () => {
    const ids = LAWN.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of LAWN) {
      expect(x.price).toBeGreaterThan(0);
      expect(x.size.length).toBe(2);
      expect(homeItem(`lawn:${x.id}`)).toBeTruthy();
    }
    expect(LAWN.filter((x) => x.id.startsWith('gnome')).length).toBeGreaterThanOrEqual(8);
  });

  it('pieces fit on the grid, not on the path, the mailbox, or each other', () => {
    const h = house();
    expect(canPlaceLawn(h, { id: 'grill', x: 0, z: 0, r: 0 })).toBe(true);
    expect(canPlaceLawn(h, { id: 'grill', x: YARD_PATH, z: 2, r: 0 })).toBe(false); // the path
    expect(canPlaceLawn(h, { id: 'grill', x: 5, z: 0, r: 0 })).toBe(false); // mailbox
    expect(canPlaceLawn(h, { id: 'grill', x: 9, z: 0, r: 0 })).toBe(false); // off the edge
    expect(canPlaceLawn(h, { id: 'swing-set', x: 3, z: 1, r: 0 })).toBe(false); // would cross the path
    const h2 = house([{ id: 'swing-set', x: 0, z: 2, r: 0 }]);
    expect(canPlaceLawn(h2, { id: 'flamingo', x: 1, z: 2, r: 0 })).toBe(false);
    expect(canPlaceLawn(h2, { id: 'flamingo', x: 2, z: 2, r: 0 })).toBe(true);
    // you can move a piece onto its own old spot
    expect(canPlaceLawn(h2, { id: 'swing-set', x: 0, z: 2, r: 0 }, 0)).toBe(true);
  });

  it("turning swaps a piece's width and depth", () => {
    expect(lawnFootprint({ id: 'bench', x: 0, z: 0, r: 0 })).toEqual([[0, 0], [1, 0]]);
    expect(lawnFootprint({ id: 'bench', x: 0, z: 0, r: 1 })).toEqual([[0, 0], [0, 1]]);
  });

  it('the fence and gnome yard extras block their tiles', () => {
    expect(yardBlocked(house([], ['fence'])).has('3,1')).toBe(true);
    expect(yardBlocked(house([], [])).has('3,1')).toBe(false);
  });

  it('buy up to MAX_LAWN of each', () => {
    const item = homeItem('lawn:flamingo');
    expect(checkHomeBuy(item, { tickets: 1000, lawn: {} }).ok).toBe(true);
    expect(checkHomeBuy(item, { tickets: 1000, lawn: { flamingo: MAX_LAWN } }).ok).toBe(false);
    expect(checkHomeBuy(homeItem('lawn:gnome-gold'), { tickets: 99999, aura: 1, lawn: {} }).ok).toBe(false);
  });

  it('old saves without a lawn still load', () => {
    expect(fullHouse({ yard: [] }).lawn).toEqual([]);
    expect(fullHouse({ lawn: [{ id: 'not-a-thing', x: 0, z: 0 }] }).lawn).toEqual([]);
  });
});

describe('yard statue', () => {
  it('levels go up with tickets and stop at the top', () => {
    expect(statueLevel(0)).toBe(0);
    expect(statueLevel(STATUE_LEVELS[1] - 1)).toBe(0);
    expect(statueLevel(STATUE_LEVELS[1])).toBe(1);
    expect(statueLevel(1e9)).toBe(STATUE_MAX);
    expect(statueRoom(STATUE_LEVELS[STATUE_MAX])).toBe(0);
    expect(statueRoom(STATUE_LEVELS[STATUE_MAX] - 10)).toBe(10);
    expect(STATUE_KINDS.map((k) => k.id)).toEqual(['gnome', 'totem', 'nugget', 'fountain']);
  });
});
