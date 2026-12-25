import { describe, it, expect } from 'vitest';
import { PETS, TOYS, MOUNTS, stuffItem, checkStuffBuy, cleanGear, petsOwned, stuffKey } from '../src/config/stuff.js';
import { SHOPS } from '../src/config/shops.js';

describe('Pet Shop, Toy Box, Garage', () => {
  it('has unique ids and sensible prices', () => {
    for (const list of [PETS, TOYS, MOUNTS]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const x of list) expect(x.price).toBeGreaterThan(0);
    }
    expect(MOUNTS.filter((m) => m.seats > 1).map((m) => m.id)).toEqual(['tandem', 'gokart', 'giant-nugget', 'unicorn', 'baby-dragon', 'cloud']);
  });
  it('opens all three shops', () => {
    for (const id of ['pet-shop', 'toy-box', 'garage']) expect(SHOPS.find((s) => s.id === id).status).toBe('open');
  });
  it('checks buying', () => {
    const pup = stuffItem('pet:nugget-pup');
    expect(checkStuffBuy(pup, { tickets: 100, inventory: [] }).ok).toBe(false);
    expect(checkStuffBuy(pup, { tickets: 500, inventory: [] })).toEqual({ ok: true, cost: 500 });
    expect(checkStuffBuy(pup, { tickets: 9999, inventory: ['pet:nugget-pup'] }).ok).toBe(false);
    expect(stuffItem('pet:nope')).toBe(null);
    expect(checkStuffBuy(null, {}).ok).toBe(false);
  });
  it('only lets you take out things you own', () => {
    const inv = [stuffKey('pet', 'aura-fox'), stuffKey('mount', 'bike')];
    expect(cleanGear({ pet: 'aura-fox', toy: 'mic', mount: 'bike' }, inv)).toEqual({ pet: 'aura-fox', toy: null, mount: 'bike' });
    expect(petsOwned(inv).map((p) => p.id)).toEqual(['aura-fox']);
  });
});
