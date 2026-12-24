import { describe, it, expect } from 'vitest';
import { TELEPORTERS, teleDrop, oppositePad, gameSpots, shopSpots, SPAWN, WORLD_RADIUS } from '../src/world/layout.js';

describe('teleporters', () => {
  it('four pads, one on each straight path, none on top of a building', () => {
    expect(TELEPORTERS.map((p) => p.name)).toEqual(['North', 'East', 'South', 'West']);
    const spots = [...gameSpots(), ...shopSpots()];
    for (const p of TELEPORTERS) {
      for (const s of spots) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(s.r + 2);
      expect(Math.hypot(p.x, p.z)).toBeLessThan(WORLD_RADIUS);
    }
  });
  it('other side lands near the opposite pad but not on it; spawn lands at spawn', () => {
    for (const p of TELEPORTERS) {
      const o = oppositePad(p);
      const d = teleDrop(p, 'other');
      const off = Math.hypot(d.x - o.x, d.z - o.z);
      expect(off).toBeGreaterThan(2.6); // off the pad, so it doesn't start charging again
      expect(off).toBeLessThan(5);
      expect(teleDrop(p, 'spawn')).toEqual({ x: SPAWN.x, z: SPAWN.z, rot: SPAWN.rot });
    }
    expect(oppositePad(TELEPORTERS[0]).name).toBe('South');
    expect(oppositePad(TELEPORTERS[1]).name).toBe('West');
  });
});
