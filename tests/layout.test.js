import { describe, it, expect } from 'vitest';
import { shopSpots, gameSpots, houseSpots, lotSpot, MAX_LOTS, PATH_WIDTH, PLAZA, ROADS, WORLD_RADIUS, GAME_SLOTS } from '../src/world/layout.js';
import { GAMES } from '../src/config/games.js';

const all = () => [
  ...shopSpots(),
  ...gameSpots(),
  ...Array.from({ length: MAX_LOTS }, (_, i) => lotSpot(i)),
];

describe('map layout', () => {
  it('gives every ring game its own fixed slot', () => {
    const ring = GAMES.filter((g) => g.onRing !== false);
    const slots = ring.map((g) => g.slot);
    expect(slots.every((s) => Number.isInteger(s) && s >= 0 && s < GAME_SLOTS)).toBe(true);
    expect(new Set(slots).size).toBe(slots.length);
    const spots = gameSpots();
    expect(spots).toHaveLength(GAME_SLOTS);
    expect(spots.filter((s) => s.game)).toHaveLength(ring.length);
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
