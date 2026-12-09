import { describe, it, expect } from 'vitest';
import { makeRace, raceLevel, RACES } from '../src/games/duel/race.jsx';
import { canDuel } from '../src/games/duel/registry.js';
import { seeded } from '../src/games/duel/seed.js';
import * as BB from '../src/games/block-blitz/engine.js';
import * as IS from '../src/games/i-spy/engine.js';
import * as DR from '../src/games/daily-rot/engine.js';

const inp = (game, score, done = false, t = 0) => ({ game, score, done, t });

describe('race mode', () => {
  it('every race game can be played live', () => {
    for (const id of Object.keys(RACES)) expect(canDuel(id)).toBe(true);
  });
  it('races at the highest level both kids have unlocked', () => {
    expect(raceLevel('munch-math', [{ lv: 7 }, { lv: 2 }])).toBe(2);
    expect(raceLevel('munch-math', [{ lv: 99 }, { lv: 99 }])).toBe(11);
    expect(raceLevel('i-spy', [{}, { lv: 4 }])).toBe(0);
    expect(raceLevel('block-blitz', [{ lv: 3 }, { lv: 3 }])).toBe(0);
  });
  it('the same seed gives both kids the same puzzle', () => {
    const a = BB.newGame(seeded(42)); const b = BB.newGame(seeded(42));
    expect(a.hand.map((p) => p.id)).toEqual(b.hand.map((p) => p.id));
    expect(IS.newGame(3, seeded(7)).scene.targets.map((t) => t.e)).toEqual(IS.newGame(3, seeded(7)).scene.targets.map((t) => t.e));
    const d1 = DR.newGame({ day: 1, playedDaily: true, rnd: seeded(9) }); const d2 = DR.newGame({ day: 1, playedDaily: true, rnd: seeded(9) });
    expect(d1.picks).toEqual(d2.picks);
  });
  it('higher score wins; a tie on points goes to whoever finished first', () => {
    const R = makeRace('munch-math');
    let s = R.start(['a', 'b'], 0, () => 0.5, [{ lv: 1 }, { lv: 1 }]);
    s = R.hostTick(s, {}, 3000);
    expect(s.phase).toBe('play');
    s = R.hostTick(s, { a: inp(s.game, 120, true, 5000), b: inp(s.game, 90, true, 4000) }, 6000);
    expect(s.phase).toBe('done');
    expect(R.won(s, 'a')).toBe(true);
    expect(R.points(s, 'b')).toBe(90);
    let t = R.hostTick({ ...R.start(['a', 'b'], 0), phase: 'play' }, { a: inp('0', 100, true, 9000), b: inp('0', 100, true, 8000) }, 9500);
    expect(R.won(t, 'b')).toBe(true);
    t = R.hostTick({ ...R.start(['a', 'b'], 0), phase: 'play' }, { a: inp('0', 100, true, 8000), b: inp('0', 100, true, 8000) }, 9500);
    expect(R.tie(t)).toBe(true);
  });
  it('I Spy: the first one to find everything wins right away', () => {
    const R = makeRace('i-spy');
    let s = { ...R.start(['a', 'b'], 0), phase: 'play' };
    s = R.hostTick(s, { a: inp(s.game, 60, false), b: inp(s.game, 90, false) }, 5000);
    expect(s.phase).toBe('play');
    s = R.hostTick(s, { a: inp(s.game, 120, true, 6000), b: inp(s.game, 150, false) }, 6100);
    expect(s.phase).toBe('done');
    expect(R.won(s, 'a')).toBe(true);
  });
  it('timed races end when the clock runs out, using the last scores', () => {
    const R = makeRace('block-blitz');
    let s = { ...R.start(['a', 'b'], 0), phase: 'play' };
    s = R.hostTick(s, { a: inp(s.game, 300), b: inp(s.game, 450) }, 60000);
    expect(s.phase).toBe('play');
    s = R.hostTick(s, { a: inp(s.game, 300), b: inp(s.game, 450) }, s.startAt + 181000);
    expect(s.phase).toBe('done');
    expect(s.timeUp).toBe(true);
    expect(R.won(s, 'b')).toBe(true);
  });
  it('ignores inputs from an old race and caps silly scores', () => {
    const R = makeRace('munch-math');
    let s = { ...R.start(['a', 'b'], 1000), phase: 'play' };
    s = R.hostTick(s, { a: inp('old', 999, true), b: inp(s.game, 1e9) }, 2000) || s;
    expect(s.prog.a).toBeUndefined();
    expect(s.prog.b.score).toBe(300);
    expect(R.hostTick(s, { b: inp(s.game, 1e9) }, 2100)).toBe(null); // nothing changed, nothing written
  });
});
