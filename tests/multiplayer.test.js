import { describe, it, expect } from 'vitest';
import * as rf from '../src/games/rizz-four/engine.js';
import * as fd from '../src/games/freeze-dance/engine.js';
import * as qp from '../src/games/quiz-party/engine.js';
import { QUESTIONS } from '../src/games/quiz-party/questions.js';
import { hostOf, playerList } from '../src/lib/rooms.js';

const players = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

describe('rooms', () => {
  it('picks the first to join as host, the same on every device', () => {
    const room = { players: { b: { joinedAt: 2 }, a: { joinedAt: 5 }, c: { joinedAt: 2 } } };
    expect(hostOf(room)).toBe('b');
    expect(playerList(room).map((p) => p.id)).toEqual(['b', 'c', 'a']);
    expect(hostOf({})).toBe(null);
  });
});

describe('Rizz Four', () => {
  it('takes turns, ignores out-of-turn moves, and finds four in a row', () => {
    let s = rf.start(players, 1);
    expect(s.seats).toEqual(['a', 'b']);
    const play = (id, col) => {
      const next = rf.hostTick(s, { [id]: { game: s.game, move: s.moves, col } });
      if (next) s = next;
      return !!next;
    };
    expect(play('b', 0)).toBe(false); // not b's turn
    for (let i = 0; i < 3; i++) { play('a', 0); play('b', 1); }
    expect(s.phase).toBe('play');
    play('a', 0);
    expect(s.phase).toBe('done');
    expect(s.winner).toBe('a');
    expect(s.line).toHaveLength(4);
    expect(rf.points(s, 'a')).toBe(rf.POINTS.win);
    expect(rf.points(s, 'b')).toBe(rf.POINTS.loss);
    expect(rf.points(s, 'c')).toBe(0);
  });
});

describe('Freeze Dance', () => {
  it('puts out non-dancers when the music stops and dancers after the grace period', () => {
    let s = fd.start(players, 0, () => 0);
    const music = { a: { game: s.game, dancing: true }, b: { game: s.game, dancing: true }, c: { game: s.game, dancing: false } };
    s = fd.hostTick(s, music, s.until) || s;
    expect(s.phase).toBe('freeze');
    expect(s.out.c).toBe(1);
    // a freezes, b keeps dancing past the grace period
    const freeze = { a: { game: s.game, dancing: false }, b: { game: s.game, dancing: true } };
    s = fd.hostTick(s, freeze, s.freezeAt + fd.GRACE_MS + 50) || s;
    expect(s.phase).toBe('done');
    expect(s.winners).toEqual(['a']);
    expect(fd.points(s, 'a')).toBeGreaterThan(fd.points(s, 'b'));
  });
});

describe('Quiz Party', () => {
  it('scores right answers, moves on, and names a winner', () => {
    let s = qp.start(players.slice(0, 2), 0, () => 0.3);
    for (let i = 0; i < s.order.length; i++) {
      const q = QUESTIONS[s.order[s.i]];
      const inputs = {
        a: { game: s.game, i: s.i, choice: q.answer, t: s.askedAt + 500 },
        b: { game: s.game, i: s.i, choice: (q.answer + 1) % 4, t: s.askedAt + 500 },
      };
      s = qp.hostTick(s, inputs, s.askedAt + 600);
      expect(s.phase).toBe('reveal');
      s = qp.hostTick(s, {}, s.until);
    }
    expect(s.phase).toBe('done');
    expect(s.winners).toEqual(['a']);
    expect(s.correct.a).toBe(qp.ROUNDS);
    expect(qp.points(s, 'a')).toBeLessThanOrEqual(qp.POINTS.max);
    expect(qp.points(s, 'b')).toBe(qp.POINTS.play);
  });
});
