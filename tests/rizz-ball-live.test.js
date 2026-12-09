import { describe, it, expect } from 'vitest';
import * as B from '../src/games/duel/ball.js';
import { DUELS } from '../src/games/duel/registry.js';
import { W } from '../src/games/rizz-ball/engine.js';

// pretend kids: drive at the ball from their own side, jump when it's up high
function playMatch(mode, smart = true) {
  let now = 0;
  let s = B.start(['a', 'b'], now, Math.random, [{ lv: 3, mode }, { lv: 1 }]);
  const jumps = { a: 0, b: 0 };
  while (s.phase !== 'done' && now < 400000) {
    now += 100;
    const inputs = {};
    for (const kid of ['a', 'b']) {
      const c = s.cars?.find((x) => x.who === kid);
      if (!c || !smart) continue;
      const attackRight = c.team === 'blue';
      const tx = s.ball.x + (attackRight ? -30 : 30);
      const keys = { left: tx < c.x - 10, right: tx > c.x + 10, boost: Math.abs(tx - c.x) > 200 };
      if (Math.abs(s.ball.x - c.x) < 100 && s.ball.y < c.y - 50) jumps[kid] += 1;
      inputs[kid] = { game: s.game, keys, jump: jumps[kid] };
    }
    s = B.hostTick(s, inputs, now) || s;
  }
  return { s, secs: now / 1000 };
}

describe('Rizz Ball live', () => {
  it('vs: blue against orange, a full match ends and both kids get tickets', () => {
    const { s, secs } = playMatch('vs');
    expect(s.phase).toBe('done');
    expect(s.cars).toHaveLength(2);
    expect(B.teamOf(s, 'a')).toBe('blue');
    expect(B.teamOf(s, 'b')).toBe('orange');
    expect(secs).toBeGreaterThan(90);
    if (s.winTeam) expect(B.won(s, 'a') !== B.won(s, 'b')).toBe(true);
    for (const k of ['a', 'b']) expect(B.points(s, k)).toBeLessThanOrEqual(1200);
  });
  it('team: both kids on blue against two computer cars at the lower kid\'s level', () => {
    const { s } = playMatch('team');
    expect(s.mode).toBe('team');
    expect(s.cars.filter((c) => c.team === 'blue').map((c) => c.who).sort()).toEqual(['a', 'b']);
    expect(s.cars.filter((c) => c.team === 'orange').map((c) => c.who).sort()).toEqual(['chaser', 'goalie']);
    expect(s.level).toBe(1);
    expect(B.won(s, 'a')).toBe(B.won(s, 'b'));
  });
  it('the computer team beats kids who just sit there (most of the time)', () => {
    // the computer cars roll dice, so a lucky bounce can still go blue's way:
    // check several matches with fixed dice instead of betting on one
    const seeded = (k) => () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
    let cpuWins = 0;
    for (let m = 1; m <= 6; m++) {
      const rnd = seeded(m * 101);
      let now = 0;
      let s = B.start(['a', 'b'], now, rnd, [{ mode: 'team', lv: 1 }, { lv: 1 }]);
      while (s.phase !== 'done' && now < 400000) { now += 100; s = B.hostTick(s, {}, now, rnd) || s; }
      expect(s.goals.orange).toBeGreaterThan(0);
      if (s.winTeam === 'orange') cpuWins += 1;
    }
    expect(cpuWins).toBeGreaterThanOrEqual(4);
  });
  it('a ball in the right goal is a blue goal', () => {
    let s = { ...B.start(['a', 'b'], 0, Math.random, [{}, {}]), phase: 'play', kick: 0 };
    s = { ...s, kick: 0, ball: { x: W - 10, y: 520, vx: 300, vy: 0, spin: 0 } };
    s = B.hostTick(s, {}, 50);
    expect(s.goals.blue).toBe(1);
  });
  it('leaving: in vs the other kid wins; in team nobody does', () => {
    const vs = DUELS['rizz-ball'].forfeit({ ...B.start(['a', 'b'], 0, Math.random, [{}, {}]), phase: 'play' }, 'b');
    expect(B.won(vs, 'b')).toBe(true);
    const team = DUELS['rizz-ball'].forfeit({ ...B.start(['a', 'b'], 0, Math.random, [{ mode: 'team' }, {}]), phase: 'play' }, 'b');
    expect(B.won(team, 'b')).toBe(false);
  });
  it('keeps what goes through the room small', () => {
    const s = B.start(['a', 'b'], 0, Math.random, [{ mode: 'team' }, {}]);
    expect(JSON.stringify(s).length).toBeLessThan(2500);
  });
  it('offers both ways to play at the building', () => {
    expect(DUELS['rizz-ball'].modes.map((m) => m.id)).toEqual(['vs', 'team']);
  });
});

it('each team\'s first car wears the team color', () => {
  const vs = B.start(['a', 'b'], 0, Math.random, [{}, {}]);
  expect(vs.cars.map((c) => c.color)).toEqual([B.BLUE, B.ORANGE]);
});
