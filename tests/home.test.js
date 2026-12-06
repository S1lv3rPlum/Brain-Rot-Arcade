import { describe, it, expect } from 'vitest';
import {
  HOME_CATEGORIES, homeItem, homeKey, checkHomeBuy, canPlace, footprint, fullHouse, floorsOwned,
  piecesOwned, placedCounts, ownsHome, DEFAULT_HOUSE, ROOM_TILES,
} from '../src/config/home.js';

describe('home shop catalog', () => {
  it('has unique ids in every category and a free starter in each outside one', () => {
    for (const c of HOME_CATEGORIES) {
      const ids = c.items.map((i) => i.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    for (const id of ['layout', 'roof', 'wall', 'paint', 'door', 'wallpaper', 'floor']) {
      const c = HOME_CATEGORIES.find((x) => x.id === id);
      expect(c.items.find((i) => i.id === DEFAULT_HOUSE[c.field] || (c.room && i.price === 0))?.price).toBe(0);
    }
  });

  it('looks items up by key', () => {
    expect(homeItem('layout:victorian')).toMatchObject({ name: 'Victorian', cat: 'layout', key: 'layout:victorian' });
    expect(homeItem('layout:nope')).toBeNull();
    expect(homeItem('bogus')).toBeNull();
  });

  it('checks prices, ownership, aura, and upgrade order', () => {
    const vic = homeItem('layout:victorian');
    expect(checkHomeBuy(vic, { tickets: 18000 })).toEqual({ ok: false, reason: 'Needs 2,000 more tickets' });
    expect(checkHomeBuy(vic, { tickets: 20000 })).toEqual({ ok: true, cost: 20000 });
    expect(checkHomeBuy(vic, { tickets: 999, inventory: [vic.key] }).reason).toBe('You already have it');
    expect(checkHomeBuy(homeItem('layout:craftsman'), { tickets: 999 }).reason).toBe('You already have it');
    expect(checkHomeBuy(homeItem('upgrade:floors-2'), { tickets: 99999, aura: 1 }).reason).toBe('Unlocks at Aura Level 2');
    expect(checkHomeBuy(homeItem('upgrade:floors-3'), { tickets: 9999, aura: 9 }).reason).toBe('Get 2 Floors first');
    expect(checkHomeBuy(homeItem('upgrade:floors-3'), { tickets: 100000, aura: 9, inventory: ['upgrade:floors-2'] }).ok).toBe(true);
    expect(floorsOwned(['upgrade:floors-2'])).toBe(2);
    expect(floorsOwned([])).toBe(1);
  });

  it('lets furniture be bought again, up to the limit', () => {
    const couch = homeItem('furniture:couch');
    expect(checkHomeBuy(couch, { tickets: 600, furniture: { couch: 3 } }).ok).toBe(true);
    expect(checkHomeBuy(couch, { tickets: 600, furniture: { couch: 20 } }).ok).toBe(false);
    expect(piecesOwned({}, 'bed')).toBe(1); // free starter bed
    expect(ownsHome({ price: 0 }, [])).toBe(true);
  });
});

describe('placing furniture', () => {
  const room = fullHouse(null).rooms[0]; // bed at 0,0 (2x2) and rug at 3,4

  it('fills in a default house', () => {
    const h = fullHouse({ layout: 'igloo' });
    expect(h.layout).toBe('igloo');
    expect(h.rooms).toHaveLength(3);
    expect(placedCounts(h)).toEqual({ bed: 1, rug: 1 });
  });

  it('turns footprints', () => {
    expect(footprint({ id: 'couch', x: 2, z: 2, r: 0 })).toEqual([[2, 2], [3, 2]]);
    expect(footprint({ id: 'couch', x: 2, z: 2, r: 1 })).toEqual([[2, 2], [2, 3]]);
  });

  it('blocks overlaps and the walls, but rugs can go under things', () => {
    expect(canPlace(room, { id: 'couch', x: 1, z: 1, r: 0 })).toBe(false); // on the bed
    expect(canPlace(room, { id: 'couch', x: 3, z: 4, r: 0 })).toBe(true); // on the rug is fine
    expect(canPlace(room, { id: 'couch', x: ROOM_TILES - 1, z: 0, r: 0 })).toBe(false); // off the edge
    expect(canPlace(room, { id: 'pizza-rug', x: 0, z: 0, r: 0 })).toBe(true);
    expect(canPlace(room, { id: 'bed', x: 0, z: 0, r: 1 }, 0)).toBe(true); // turning itself
  });

  it('uses keys like category:id', () => {
    expect(homeKey('roof', 'pizza')).toBe('roof:pizza');
  });
});
