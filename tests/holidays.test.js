import { describe, it, expect } from 'vitest';
import { HOLIDAYS, activeHoliday, huntKey, huntSpots, holidayById, HUNT_COUNT } from '../src/config/holidays.js';
import { ITEMS, onSale, checkBuy } from '../src/config/items.js';
import { TROPHIES } from '../src/config/catalog.js';

const ny = (m, d, y = 2026) => new Date(Date.UTC(y, m - 1, d, 17)); // noon in New York

describe('holiday themes', () => {
  it('picks the holiday by date', () => {
    expect(activeHoliday('auto', ny(12, 15)).id).toBe('winter');
    expect(activeHoliday('auto', ny(12, 31)).id).toBe('newyear');
    expect(activeHoliday('auto', ny(1, 1, 2027)).id).toBe('newyear');
    expect(activeHoliday('auto', ny(10, 31)).id).toBe('halloween');
    expect(activeHoliday('auto', ny(11, 20)).id).toBe('fall');
    expect(activeHoliday('auto', ny(2, 14)).id).toBe('valentine');
    expect(activeHoliday('auto', ny(7, 4)).id).toBe('july4');
    expect(activeHoliday('auto', ny(6, 15))).toBe(null);
  });
  it('the admin can choose one or turn it off', () => {
    expect(activeHoliday('halloween', ny(6, 15)).id).toBe('halloween');
    expect(activeHoliday('off', ny(12, 15))).toBe(null);
  });
  it('every holiday has outfits, a trophy, and a hunt prop', () => {
    for (const h of HOLIDAYS) {
      expect(ITEMS.filter((i) => i.holiday === h.id).length).toBeGreaterThanOrEqual(2);
      expect(TROPHIES.some((t) => t.id === h.trophy.id)).toBe(true);
      expect(h.find.prop).toBeTruthy();
    }
  });
  it('holiday outfits are only sold during their holiday', () => {
    const hat = ITEMS.find((i) => i.id === 'pumpkin-head');
    expect(onSale(hat, ny(10, 20), 'halloween')).toBe(true);
    expect(onSale(hat, ny(10, 20), null)).toBe(false);
    expect(checkBuy(hat, { tickets: 99999, inventory: [] }, ny(12, 1), 'winter').ok).toBe(false);
  });
  it('the hunt has 5 spots, different each year, off the straight paths', () => {
    const w = holidayById('winter');
    const a = huntSpots(huntKey(w, ny(12, 10)));
    const b = huntSpots(huntKey(w, ny(12, 10, 2027)));
    expect(a).toHaveLength(HUNT_COUNT);
    expect(a.map((p) => p.x)).not.toEqual(b.map((p) => p.x));
    for (const p of a) expect(Math.min(Math.abs(p.x), Math.abs(p.z))).toBeGreaterThan(1.5);
    // New Year's Day still counts as the December hunt
    const n = holidayById('newyear');
    expect(huntKey(n, ny(1, 1, 2027))).toBe('newyear-2026');
  });
});

it('every holiday has decorations that are not the hunt item', () => {
  for (const h of HOLIDAYS) expect(h.props.filter((p) => p !== h.find.prop).length).toBeGreaterThan(0);
});
