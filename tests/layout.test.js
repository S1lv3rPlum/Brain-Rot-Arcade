import { describe, it, expect } from 'vitest';
import { shopSpots, gameSpots, houseSpots, lotSpot, MAX_LOTS, PATH_WIDTH, PLAZA, ROADS, WORLD_RADIUS } from '../src/world/layout.js';
import { GAMES } from '../src/config/games.js';

const all = () => [
  ...shopSpots(),
  ...gameSpots(),
  ...Array.from({ length: MAX_LOTS }, (_, i) => lotSpot(i)),
];

describe('map layout', () => {
  it('puts every game in a fixed era-ordered spot', () => {
    const spots = gameSpots();
    expect(spots).toHaveLength(GAMES.length);
    const years = spots.map((s) => s.game.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
  });

  it('never overlaps buildings', () => {
    const spots = all();
    for (let i = 0; i < spots.length; i++) {
      for (let j = i + 1; j < spots.length; j++) {
        const d = Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z);
        expect(d).toBeGreaterThan(spots[i].r + spots[j].r + 1);
      }
    }
  });

  it('keeps buildings off the 4 straight paths, the ring roads, and the plaza', () => {
    for (const s of all()) {
      expect(Math.abs(s.x)).toBeGreaterThan(PATH_WIDTH / 2 + s.r * 0.5);
      expect(Math.abs(s.z)).toBeGreaterThan(PATH_WIDTH / 2 + s.r * 0.5);
      const d = Math.hypot(s.x, s.z);
      expect(d - s.r).toBeGreaterThan(PLAZA.r);
      expect(d + s.r).toBeLessThan(WORLD_RADIUS + 1);
      for (const road of ROADS) expect(Math.abs(d - road.r)).toBeGreaterThan(s.r * 0.7 + road.width / 2);
    }
  });

  it('gives houses stable lots and fills gaps for players without one', () => {
    const spots = houseSpots([{ id: 'b', lot: 0 }, { id: 'a' }, { id: 'c', lot: 2 }]);
    const lotOf = (id) => spots.find((s) => s.owner.id === id).lot;
    expect(lotOf('b')).toBe(0);
    expect(lotOf('c')).toBe(2);
    expect(lotOf('a')).toBe(1);
  });
});
