import { describe, it, expect } from 'vitest';
import { plazaSeats, yardSeats, FOUNTAIN, PLAZA_BENCHES } from '../src/world/layout.js';
import { LAWN_SEATS, LAWN, lawnCenter } from '../src/config/home.js';
import { EMOTES, EMOTE_EMOJI, STICKERS } from '../src/config/catalog.js';

describe('hangout', () => {
  it('every emote has an emoji, and stickers fit the presence rules', () => {
    expect(EMOTE_EMOJI.length).toBe(EMOTES.length);
    expect(EMOTES.length).toBeLessThan(50);
    expect(STICKERS.length).toBeLessThan(50);
  });

  it('fountain seats sit on the edge and face out; bench seats face the fountain', () => {
    const seats = plazaSeats();
    const fountain = seats.filter((s) => s.id.startsWith('fountain'));
    expect(fountain.length).toBe(8);
    for (const s of fountain) {
      expect(Math.hypot(s.x - FOUNTAIN.x, s.z - FOUNTAIN.z)).toBeCloseTo(1.95, 5);
      // facing direction points away from the middle
      expect(Math.sin(s.rot) * s.x + Math.cos(s.rot) * s.z).toBeGreaterThan(0);
    }
    const bench = seats.filter((s) => s.id.startsWith('bench'));
    expect(bench.length).toBe(PLAZA_BENCHES.length * 2);
    for (const s of bench) expect(Math.sin(s.rot) * s.x + Math.cos(s.rot) * s.z).toBeLessThan(0);
  });

  it('yard seats follow the house and the piece turning', () => {
    const lawn = [{ id: 'lawn-chair', x: 0, z: 0, r: 0 }];
    const [c] = lawnCenter(lawn[0]);
    const flat = yardSeats({ x: 0, z: 0, rot: 0 }, lawn, (id) => LAWN_SEATS[id], lawnCenter, 'k');
    expect(flat[0].x).toBeCloseTo(c, 5);
    // turn the whole house half way round: the seat lands on the other side
    const turned = yardSeats({ x: 10, z: 0, rot: Math.PI }, lawn, (id) => LAWN_SEATS[id], lawnCenter, 'k');
    expect(turned[0].x).toBeCloseTo(10 - flat[0].x, 5);
    expect(turned[0].z).toBeCloseTo(-flat[0].z, 5);
    expect(turned[0].rot).toBeCloseTo(Math.PI, 5);
    // only real ornaments have seats
    for (const id of Object.keys(LAWN_SEATS)) expect(LAWN.some((x) => x.id === id)).toBe(true);
    expect(yardSeats({ x: 0, z: 0, rot: 0 }, [{ id: 'swing-set', x: 0, z: 0, r: 1 }], (id) => LAWN_SEATS[id], lawnCenter, 'k').every((s) => s.swing)).toBe(true);
  });
});
