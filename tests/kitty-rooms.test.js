import { describe, it, expect } from 'vitest';
import { WISHES, ROOMS } from '../src/games/kitty-dollhouse/house.js';
import { ACTIVITY_FOR, SONGS, KEYS } from '../src/games/kitty-dollhouse/MoreActivities.jsx';

describe('Kitty Dollhouse rooms', () => {
  it('every wish is ready and its room has something to do', () => {
    for (const [id, w] of Object.entries(WISHES)) {
      expect(w.ready, id).toBe(true);
      expect(ROOMS[w.room], id).toBeTruthy();
      expect(typeof ACTIVITY_FOR[w.room], id).toBe('function');
    }
  });
  it('the songs only use keys on the piano', () => {
    for (const s of SONGS) {
      expect(s.notes.length).toBeGreaterThan(5);
      for (const n of s.notes) expect(KEYS[n]).toBeTruthy();
    }
  });
});
