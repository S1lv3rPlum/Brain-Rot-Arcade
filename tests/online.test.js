import { describe, it, expect } from 'vitest';
import { whereText, decadeAt, livePings, makeLimiter, PING_TTL, WAVE_GAP, INVITE_GAP } from '../src/lib/online.js';
import { decadeSlices, busDrop } from '../src/world/layout.js';

describe("Who's online", () => {
  it('says where people are', () => {
    expect(whereText('game:rizz-ball')).toBe('playing Rizz Ball');
    expect(whereText('house:k1', { k1: 'Sam' })).toBe("at Sam's house");
    expect(whereText('world:')).toBe('in the plaza');
    expect(whereText('world:1990')).toBe('in the 1990s');
    expect(whereText('shop:prize-booth')).toBe('shopping');
  });
  it('knows which decade a spot is in (matches the bus drops)', () => {
    expect(decadeAt(0, 0)).toBe('');
    for (const d of decadeSlices()) {
      const p = busDrop(d.id);
      expect(decadeAt(p.x * 1.6, p.z * 1.6)).toBe(String(d.id));
    }
  });
  it('drops old pings, hidden senders, and junk', () => {
    const now = 1e9;
    const pings = [
      { id: 'a', from: 'k1', kind: 'wave', emoji: 0, t: now - 1000 },
      { id: 'b', from: 'k2', kind: 'wave', emoji: 1, t: now - 1000 },
      { id: 'c', from: 'k1', kind: 'invite', game: 'rizz-ball', t: now - PING_TTL - 1 },
      { id: 'd', from: 'k1', kind: 'wave', emoji: 99, t: now },
      { id: 'e', from: 'k1', kind: 'shout', t: now },
    ];
    expect(livePings(pings, ['k2'], now).map((p) => p.id)).toEqual(['a']);
  });
  it('rate-limits waves and invites to each kid', () => {
    const lim = makeLimiter();
    expect(lim('k1', 'wave', 0)).toBe(0);
    expect(lim('k1', 'wave', 1000)).toBeGreaterThan(0);
    expect(lim('k2', 'wave', 1000)).toBe(0);
    expect(lim('k1', 'wave', WAVE_GAP + 1)).toBe(0);
    expect(lim('k1', 'invite', 0)).toBe(0);
    expect(lim('k1', 'invite', INVITE_GAP - 1)).toBeGreaterThan(0);
  });
});
