import { describe, it, expect } from 'vitest';
import * as live from '../src/games/duel/golf.js';
import { HOLES, newBall, shoot, step } from '../src/games/mini-golf/golf.js';
import { DUELS } from '../src/games/duel/registry.js';

// What Firebase's live database does to data: no nulls, no empty lists.
function likeRtdb(v) {
  if (Array.isArray(v)) {
    const kept = v.map(likeRtdb);
    if (kept.every((x) => x === undefined)) return undefined;
    if (kept.some((x) => x === undefined)) return Object.fromEntries(kept.map((x, i) => [i, x]).filter(([, x]) => x !== undefined));
    return kept;
  }
  if (v && typeof v === 'object') {
    const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, likeRtdb(x)]).filter(([, x]) => x !== undefined));
    return Object.keys(o).length ? o : undefined;
  }
  return v === null ? undefined : v;
}
const list = (a) => (Array.isArray(a) ? a : a ? Object.values(a) : []);

function begin() {
  let now = 1000;
  let s = live.start(['a', 'b'], now);
  now += 3100;
  s = likeRtdb(live.hostTick(s, {}, now));
  return { s, now };
}
// aim right at the cup, softer when close
function putt(s, seq) {
  const h = HOLES[s.hole];
  const b = list(s.balls)[s.turn ?? 0];
  const dx = h.cup[0] - b.x; const dz = h.cup[1] - b.z;
  return { game: s.game, shot: { s: seq, dx, dz, p: Math.min(1, 0.15 + Math.hypot(dx, dz) * 0.06), t: 0.5 } };
}

describe('live mini golf', () => {
  it('is registered as a live game', () => {
    expect(DUELS['mini-golf'].View).toBeTruthy();
    expect(DUELS['mini-golf'].modes[0].id).toBe('vs');
  });

  it('only the kid whose turn it is can putt, then it is the other kid', () => {
    let { s, now } = begin();
    expect(s.phase).toBe('play');
    expect(s.turn ?? 0).toBe(0);
    const wrong = live.hostTick(s, { b: putt(s, 5) }, now + 100);
    expect(wrong).toBeNull();
    s = likeRtdb(live.hostTick(s, { a: putt(s, 5) }, now + 100));
    expect(list(s.strokes)[0]).toBe(1);
    expect(s.shot.who ?? 0).toBe(0);
    // nothing happens while the ball rolls
    expect(live.hostTick(s, { b: putt(s, 6) }, now + 200)).toBeNull();
    expect(s.turn).toBe(list(s.sunk)[1] ? 0 : 1);
    // the same shot isn't counted twice
    now = s.shot.until + 10;
    const again = live.hostTick(s, { a: putt(s, 5) }, now);
    expect(again).toBeNull();
  });

  it('every phone replays the roll to the same spot the host saved', () => {
    let { s, now } = begin();
    s = likeRtdb(live.hostTick(s, { a: putt(s, 9) }, now + 50));
    const sh = s.shot;
    const h = HOLES[s.hole];
    const b = { ...newBall(h), x: sh.from.x, z: sh.from.z, last: [sh.from.x, sh.from.z] };
    shoot(b, sh.dx, sh.dz, sh.p);
    let t = sh.t0;
    while (b.moving) { step(h, b, t, 1 / 60); t += 1 / 60; }
    const saved = list(s.balls)[sh.who ?? 0];
    expect(b.x).toBeCloseTo(saved.x, 2);
    expect(b.z).toBeCloseTo(saved.z, 2);
  });

  it('plays all 9 holes through the live database and picks a winner', () => {
    let { s, now } = begin();
    let seq = 1;
    for (let guard = 0; guard < 2000 && s.phase !== 'done'; guard++) {
      now += 50;
      const kid = s.seats[s.turn ?? 0];
      const next = live.hostTick(s, { [kid]: putt(s, ++seq) }, now);
      if (next) s = likeRtdb(next);
      if (s.shot?.until > now) now = s.shot.until;
      else now += live.NEXT_HOLE_MS;
    }
    expect(s.phase).toBe('done');
    const cards = [0, 1].map((i) => live.cardOf(s, i));
    expect(cards[0]).toHaveLength(9);
    expect(cards[1]).toHaveLength(9);
    cards.flat().forEach((n) => expect(n).toBeGreaterThanOrEqual(1));
    const tot = cards.map((c) => c.reduce((a, b) => a + b, 0));
    if (tot[0] === tot[1]) expect(live.tie(s)).toBe(true);
    else expect(live.won(s, tot[0] < tot[1] ? 'a' : 'b')).toBe(true);
    expect(live.points(s, 'a')).toBeGreaterThan(0);
    expect(live.points(s, 'a')).toBeLessThanOrEqual(120);
    expect(live.summary(s, 'a', ['A', 'B'])).toMatch(/strokes/);
  });

  it('leaving hands the win to the kid who stayed', () => {
    const { s } = begin();
    const f = live.forfeit(s, 'b');
    expect(live.won(f, 'b')).toBe(true);
    expect(live.tie(f)).toBe(false);
  });
});
