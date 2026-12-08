import { describe, it, expect } from 'vitest';
import { shopSpots, gameSpots, houseSpots, lotSpot, MAX_LOTS, PATH_WIDTH, PLAZA, ROADS, WORLD_RADIUS, DECADES, decadeOf, decadeSlices, decadeArches, busDrop } from '../src/world/layout.js';
import { GAMES } from '../src/config/games.js';

const all = () => [
  ...shopSpots(),
  ...gameSpots(),
  ...Array.from({ length: MAX_LOTS }, (_, i) => lotSpot(i)),
];

describe('map layout', () => {
  it('puts every ring game in its decade, with a headline game on the inner ring', () => {
    const ring = GAMES.filter((g) => g.onRing !== false);
    const spots = gameSpots();
    const placed = spots.filter((s) => s.game);
    expect(placed).toHaveLength(ring.length);
    expect(new Set(placed.map((s) => s.game.id)).size).toBe(ring.length);
    for (const s of placed) expect(s.decade).toBe(decadeOf(s.game.year).id);
    for (const d of DECADES) {
      const head = spots.find((s) => s.headline && s.decade === d.id);
      expect(head.game?.id ?? d.headline).toBe(d.headline);
    }
  });

  it('slices cover the whole circle, with the 2020s straight ahead', () => {
    const sl = decadeSlices();
    const total = sl.reduce((n, x) => n + (x.end - x.start), 0);
    expect(total).toBeCloseTo(Math.PI * 2);
    const now = sl.find((x) => x.id === 2020);
    expect(now.start).toBeLessThan(0);
    expect(now.end).toBeGreaterThan(0);
    // each game sits inside its own slice
    for (const s of gameSpots()) {
      const x = sl.find((d) => d.id === s.decade);
      const a = s.angle;
      const inside = [a, a + Math.PI * 2, a - Math.PI * 2].some((v) => v >= x.start - 1e-6 && v <= x.end + 1e-6);
      expect(inside).toBe(true);
    }
  });

  it('the bus drops you at each decade arch, out on the open road', () => {
    for (const a of decadeArches()) {
      const p = busDrop(a.decade.id);
      expect(Math.hypot(p.x, p.z)).toBeCloseTo(24, 0);
    }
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

import { stageSpot, onStage, STAGE_RADIUS } from '../src/world/layout.js';

describe('Event Stage', () => {
  it('counts the plaza side of the stage as on stage, and the back as off', () => {
    const s = stageSpot();
    const front = { x: s.x + Math.sin(s.rot) * 2, z: s.z + Math.cos(s.rot) * 2 };
    const back = { x: s.x - Math.sin(s.rot) * 2, z: s.z - Math.cos(s.rot) * 2 };
    expect(onStage(front.x, front.z, s)).toBe(true);
    expect(onStage(back.x, back.z, s)).toBe(false);
    expect(onStage(s.x + Math.sin(s.rot) * (STAGE_RADIUS + 1), s.z + Math.cos(s.rot) * (STAGE_RADIUS + 1), s)).toBe(false);
    // The stage's front faces the plaza.
    expect(Math.hypot(front.x, front.z)).toBeLessThan(Math.hypot(s.x, s.z));
  });
});
