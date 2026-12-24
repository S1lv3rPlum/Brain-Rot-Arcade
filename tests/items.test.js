import { describe, it, expect } from 'vitest';
import { ITEMS, SETS, SLOTS, itemById, checkBuy, setPrice, completedSets, onSale } from '../src/config/items.js';
import { SHOPS } from '../src/config/shops.js';

describe('shop items', () => {
  it('has unique ids, real slots, real shops, and a price or Aura level', () => {
    const ids = ITEMS.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const i of ITEMS) {
      expect(SLOTS.map((s) => s.id)).toContain(i.slot);
      if (i.event) { if (i.model) expect(itemById(i.model), `${i.id} looks like ${i.model}`).toBeTruthy(); continue; } // event prizes aren't sold
      expect([...SHOPS.map((s) => s.id), 'salon-boutique']).toContain(i.shop);
      expect(i.price != null || i.aura != null).toBe(true);
    }
    for (const s of SETS) for (const id of s.items) expect(itemById(id)).toBeTruthy();
  });

  it('checks tickets, Aura level, ownership, and holiday months', () => {
    const crown = itemById('crown');
    expect(checkBuy(crown, { tickets: 49999 }).ok).toBe(false);
    expect(checkBuy(crown, { tickets: 50000 })).toEqual({ ok: true, cost: 50000 });
    expect(checkBuy(crown, { tickets: 90000, inventory: ['crown'] }).ok).toBe(false);
    const rainbow = itemById('rainbow-sneakers');
    expect(checkBuy(rainbow, { aura: 9 }).ok).toBe(false);
    expect(checkBuy(rainbow, { aura: 10 })).toEqual({ ok: true, cost: 0 });
    const santa = itemById('santa-hat');
    expect(onSale(santa, new Date('2026-12-10T12:00:00Z'), 'winter')).toBe(true);
    expect(checkBuy(santa, { tickets: 9999 }, new Date('2026-07-10T12:00:00Z')).ok).toBe(false);
  });

  it('discounts only the set pieces you still need, and completes the set', () => {
    const knight = SETS.find((s) => s.id === 'knight');
    const full = knight.items.reduce((sum, id) => sum + itemById(id).price, 0);
    expect(setPrice(knight, []).cost).toBe(Math.round(full * 0.8));
    const helmet = itemById('knight-helmet').price;
    expect(setPrice(knight, ['knight-helmet']).cost).toBe(Math.round((full - helmet) * 0.8));
    expect(completedSets(knight.items).map((s) => s.id)).toEqual(['knight']);
    expect(completedSets(knight.items.slice(1))).toEqual([]);
  });
});
