import { describe, it, expect } from 'vitest';
import * as sus from '../src/games/whos-sus/engine.js';

const players = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
const order = () => 0; // shuffle keeps 'b' first as Sus with this random

function game(now = 1000) {
  const s = sus.start(players, now, order);
  return sus.hostTick(s, {}, now + sus.ROLES_MS);
}
const inp = (s, extra) => ({ game: s.game, ...extra });

describe("Who's Sus?", () => {
  it('picks one Sus for 4 players and two for 7', () => {
    expect(sus.start(players, 0).sus).toHaveLength(1);
    const seven = 'abcdefg'.split('').map((id) => ({ id }));
    expect(sus.start(seven, 0).sus).toHaveLength(2);
  });

  it('every task station and seat is walkable', () => {
    for (const st of sus.STATIONS) expect(sus.walkable(st.x, st.y)).toBe(true);
    for (let i = 0; i < 8; i++) { const p = sus.seat(i, 8); expect(sus.walkable(p.x, p.y)).toBe(true); }
    expect(sus.walkable(sus.BUTTON.x, sus.BUTTON.y)).toBe(true);
  });

  it('tags, reports, votes out the Sus, and the workers win', () => {
    let s = game();
    expect(s.phase).toBe('play');
    const [bad] = s.sus;
    const [victim, reporter, other] = s.in.filter((id) => id !== bad);
    const now = 20000;
    // tag too early (cooldown) does nothing
    let inputs = { [bad]: inp(s, { x: 100, y: 130, tag: victim, tagN: 1 }), [victim]: inp(s, { x: 110, y: 130 }) };
    let n = sus.hostTick(s, inputs, 5000);
    expect(n.alive[victim]).toBe(true);
    s = n;
    inputs = { ...inputs, [bad]: inp(s, { x: 100, y: 130, tag: victim, tagN: 2 }) };
    s = sus.hostTick(s, inputs, now);
    expect(s.alive[victim]).toBe(false);
    expect(s.ghosts).toHaveLength(1);
    // report the ghost spot
    inputs = { ...inputs, [reporter]: inp(s, { x: 120, y: 140, reportN: 1 }) };
    s = sus.hostTick(s, inputs, now + 100);
    expect(s.phase).toBe('discuss');
    expect(s.reason).toBe('report');
    inputs = { ...inputs, [reporter]: { ...inputs[reporter], chat: 7, chatN: 1 } };
    s = sus.hostTick(s, inputs, now + 200);
    expect(s.chat[0]).toEqual({ id: reporter, msg: 7 });
    s = sus.hostTick(s, inputs, now + 200 + sus.DISCUSS_MS);
    expect(s.phase).toBe('vote');
    // everyone left votes the Sus (Sus votes skip)
    inputs = {
      ...inputs,
      [reporter]: { ...inputs[reporter], vote: bad, voteN: 1 },
      [other]: inp(s, { vote: bad, voteN: 1 }),
      [bad]: { ...inputs[bad], vote: 'skip', voteN: 1 },
    };
    s = sus.hostTick(s, inputs, now + 300 + sus.DISCUSS_MS);
    expect(s.phase).toBe('eject');
    expect(s.ejected).toEqual({ id: bad, wasSus: true });
    s = sus.hostTick(s, inputs, now + 400 + sus.DISCUSS_MS + sus.EJECT_MS);
    expect(s.phase).toBe('done');
    expect(s.winSide).toBe('workers');
    expect(sus.points(s, other)).toBe(sus.POINTS.play + sus.POINTS.win);
    expect(sus.points(s, bad)).toBe(sus.POINTS.play);
  });

  it('a tie means nobody is voted out', () => {
    let s = game();
    const [a, b, c, d] = s.in;
    s = sus.hostTick(s, { [a]: inp(s, { x: 400, y: 510, callN: 1 }) }, 9000);
    expect(s.reason).toBe('button');
    s = sus.hostTick(s, {}, 9000 + sus.DISCUSS_MS);
    const inputs = { [a]: inp(s, { vote: b, voteN: 1 }), [b]: inp(s, { vote: a, voteN: 1 }), [c]: inp(s, { vote: 'skip', voteN: 1 }), [d]: inp(s, { vote: 'skip', voteN: 1 }) };
    s = sus.hostTick(s, inputs, 9100 + sus.DISCUSS_MS);
    expect(s.ejected).toEqual({ id: null });
    s = sus.hostTick(s, inputs, 9200 + sus.DISCUSS_MS + sus.EJECT_MS);
    expect(s.phase).toBe('play');
    // the big button only works once per player
    const again = sus.hostTick(s, { ...inputs, [a]: inp(s, { x: 400, y: 510, callN: 2 }) }, 40000);
    expect(again?.phase ?? 'play').toBe('play');
  });

  it('workers win by finishing every task', () => {
    let s = game();
    const inputs = {};
    for (const id of s.in) inputs[id] = inp(s, { tasksDone: s.tasks[id] });
    s = sus.hostTick(s, inputs, 9000);
    expect(s.phase).toBe('done');
    expect(s.winSide).toBe('workers');
  });

  it('the Sus wins when they match the workers', () => {
    let s = game();
    const [bad] = s.sus;
    const workers = s.in.filter((id) => id !== bad);
    let t = 20000; let n = 1;
    for (const w of workers.slice(0, 2)) {
      s = sus.hostTick(s, { [bad]: inp(s, { x: 100, y: 130, tag: w, tagN: n++ }), [w]: inp(s, { x: 110, y: 130 }) }, t);
      t += sus.TAG_COOLDOWN + 1;
    }
    expect(s.phase).toBe('done');
    expect(s.winSide).toBe('sus');
  });
});
