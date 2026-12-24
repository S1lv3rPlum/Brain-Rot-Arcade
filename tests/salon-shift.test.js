import { describe, it, expect } from 'vitest';
import { newOrder, startWork, scoreWork, orderLines, makeupParts, OUTFITS, NAIL_COLORS } from '../src/games/glow-up-salon/salon.js';
import { partById } from '../src/games/glow-up-salon/looks.js';
import { ITEMS } from '../src/config/items.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

describe('Run the Salon', () => {
  it('orders only ask for things the salon has', () => {
    const rnd = seeded(5);
    for (let i = 0; i < 50; i++) {
      const o = newOrder(rnd);
      expect(partById('hair').options.some((x) => x.id === o.hair)).toBe(true);
      expect(NAIL_COLORS.some((c) => c.id === o.nails.color)).toBe(true);
      expect(OUTFITS.some((x) => x.id === o.outfit)).toBe(true);
      expect(Object.keys(o.makeup).length).toBe(2);
      for (const [p, id] of Object.entries(o.makeup)) expect(partById(p).options.some((x) => x.id === id && id !== 'none')).toBe(true);
      expect(makeupParts(o).slice(0, 2)).toEqual(Object.keys(o.makeup));
      expect(Object.values(orderLines(o)).every((s) => typeof s === 'string' && !s.includes('undefined'))).toBe(true);
    }
  });

  it('doing everything right scores 100; doing nothing scores low', () => {
    const o = newOrder(seeded(9));
    const w = startWork(o);
    expect(scoreWork(o, w).total).toBeLessThan(30);
    const done = {
      ...w, ...o.makeup, washed: 1, hair: o.hair, hairColor: o.hairColor, outfit: o.outfit,
      nails: { color: o.nails.color, art: o.nails.art, gem: o.nails.gem, painted: [true, true, true, true, true] },
    };
    expect(scoreWork(o, done).total).toBe(100);
    // forgetting two nails costs a little
    const two = { ...done, nails: { ...done.nails, painted: [true, true, true, false, false] } };
    expect(scoreWork(o, two).total).toBe(96);
  });

  it('the Salon Boutique sells hair and makeup', () => {
    const b = ITEMS.filter((i) => i.shop === 'salon-boutique');
    expect(b.filter((i) => i.slot === 'hat').length).toBeGreaterThanOrEqual(5);
    expect(b.filter((i) => i.slot === 'face').length).toBeGreaterThanOrEqual(5);
  });
});
