// Race mode: both kids play the same puzzle (same seed) on their own
// devices, and a bar at the top shows how the other kid is doing. Nobody
// runs anyone else's game; each device just shares its score. The kid who
// set up the room decides when the race starts and ends.
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { gameById } from '../../config/games.js';
import { sfx } from '../../lib/sound.js';

export const COUNTDOWN = 3;
// limit: seconds before the race ends anyway. first: the first kid to finish
// wins (I Spy); otherwise the higher score wins. timed: a score race against
// the clock (the clock is shown).
export const RACES = {
  'munch-math': { limit: 480, how: 'Most points wins! Your problems fit you, so anyone can win.' },
  'daily-rot': { limit: 480, how: 'Same 3 words for both of you. Most points wins!' },
  'i-spy': { limit: 480, first: true, how: 'Same picture for both of you. First to find everything wins!' },
  'block-blitz': { limit: 180, timed: true, how: 'Same pieces for both of you. Highest score in 3 minutes wins!' },
  'brain-rot-drop': { limit: 180, timed: true, how: 'Same drops for both of you. Highest score in 3 minutes wins!' },
};

const SCREENS = {
  'munch-math': lazy(() => import('../munch-math/MunchMath.jsx')),
  'daily-rot': lazy(() => import('../daily-rot/DailyRot.jsx')),
  'i-spy': lazy(() => import('../i-spy/ISpy.jsx')),
  'block-blitz': lazy(() => import('../block-blitz/BlockBlitz.jsx')),
  'brain-rot-drop': lazy(() => import('../brain-rot-drop/BrainRotDrop.jsx')),
};

// Levels: race at the highest level BOTH kids have unlocked, so a younger
// kid is never thrown into something they haven't reached.
export function raceLevel(gameId, players) {
  const g = gameById(gameId);
  if (!g?.levels) return 0;
  const unlocked = (p) => Math.min(g.levels - 1, Math.max(0, Number(p?.lv) || 0));
  return Math.min(...players.map(unlocked));
}

export function makeRace(gameId) {
  const R = RACES[gameId];
  const game = gameById(gameId);

  const start = (seats, now, rnd = Math.random, players = []) => ({
    phase: 'countdown', game: `${now}`, seats, startAt: now + COUNTDOWN * 1000, at: now,
    seed: Math.floor(rnd() * 1e9), level: raceLevel(gameId, players), limit: R.limit, prog: {},
  });

  // Who's ahead: the first to finish (I Spy), or the higher score; a tie on
  // points goes to whoever finished first.
  const pickWinner = (s) => {
    const [a, b] = s.seats.map((id) => ({ id, ...(s.prog?.[id] || { score: 0 }) }));
    if (R.first && (a.done || b.done) && a.done !== b.done) return a.done ? a.id : b.id;
    if (R.first && a.done && b.done) return a.t <= b.t ? a.id : b.id;
    if (a.score !== b.score) return a.score > b.score ? a.id : b.id;
    if (a.done && b.done && a.t !== b.t) return a.t < b.t ? a.id : b.id;
    return '';
  };

  const hostTick = (state, inputs, now) => {
    if (state.phase === 'countdown') return now >= state.startAt ? { ...state, phase: 'play' } : null;
    if (state.phase !== 'play') return null;
    const prog = {};
    for (const id of state.seats) {
      const inp = inputs?.[id];
      const old = state.prog?.[id];
      if (!inp || inp.game !== state.game) { if (old) prog[id] = old; continue; }
      prog[id] = { score: Math.max(0, Math.min(game?.maxScore || 1e6, Number(inp.score) || 0)), done: !!inp.done, t: Number(inp.t) || old?.t || 0, extra: inp.extra || null };
    }
    const allDone = state.seats.every((id) => prog[id]?.done);
    const timeUp = now >= state.startAt + state.limit * 1000;
    const firstDone = R.first && state.seats.some((id) => prog[id]?.done);
    const next = { ...state, prog };
    if (allDone || timeUp || firstDone) { next.phase = 'done'; next.winner = pickWinner(next); next.timeUp = timeUp && !allDone; }
    // only write when something changed
    return JSON.stringify(next) === JSON.stringify(state) ? null : next;
  };

  return {
    race: true,
    start,
    hostTick,
    View: (props) => <RaceView {...props} gameId={gameId} />,
    seatOf: (s, kid) => (s?.seats || []).indexOf(kid) + 1,
    won: (s, kid) => !!s?.winner && s.winner === kid,
    tie: (s) => s?.phase === 'done' && !s.winner,
    // tickets: your own score in that game, the same as playing it solo
    points: (s, kid) => Math.round(s?.prog?.[kid]?.score || 0),
    forfeit: (s, stay) => ({ ...s, phase: 'done', forfeit: true, winner: stay }),
    summary: (s, me, names) => s.seats.map((id, i) => `${names[i]}: ${Math.round(s.prog?.[id]?.score || 0)}`).join(' · '),
  };
}

function Bar({ state, me, names, R }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.ceil((state.startAt + state.limit * 1000 - now) / 1000));
  const side = (id, i) => {
    const p = state.prog?.[id];
    const x = p?.extra;
    return (
      <div key={id} className={`race-side ${id === me ? 'me' : ''}`}>
        <b>{id === me ? 'You' : names[i]}</b>
        <span className="race-score">{Math.round(p?.score || 0)}</span>
        {x?.of ? <div className="race-prog"><div style={{ width: `${Math.min(100, (x.done / x.of) * 100)}%` }} /></div> : null}
        {p?.done && <small>Finished! ✅</small>}
      </div>
    );
  };
  return (
    <div className="race-bar">
      {side(state.seats[0], 0)}
      <div className="race-mid">{R.timed && state.phase === 'play' ? <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b> : <b>VS</b>}</div>
      {side(state.seats[1], 1)}
    </div>
  );
}

function RaceView({ state, me, names, send, gameId, kid }) {
  const R = RACES[gameId];
  const Screen = SCREENS[gameId];
  const last = useRef({ score: 0, extra: null });
  const [finished, setFinished] = useState(false);
  const report = (score, extra, done = false) => {
    last.current = { score, extra: extra ?? last.current.extra };
    send({ score, extra: last.current.extra, done, t: Date.now() });
  };
  useEffect(() => { if (state.phase === 'play') sfx.win(); }, [state.phase]);
  const left = Math.max(0, (state.startAt - Date.now()) / 1000);
  return (
    <div className="race">
      <Bar state={state} me={me} names={names} R={R} />
      <div className="race-game">
        {state.phase === 'countdown' && (
          <div className="race-count">
            <div className="race-num">{left > 0.2 ? Math.ceil(left) : 'GO!'}</div>
            <p>{R.how}</p>
          </div>
        )}
        {state.phase === 'play' && !finished && (
          <Suspense fallback={<div className="screen"><div className="spinner" /></div>}>
            <Screen key={state.game} seed={state.seed} level={state.level} look={kid?.character} kidId={kid?.id} kid={kid}
              onProgress={(score, extra) => report(score, extra)}
              onEnd={(score) => { report(score, null, true); setFinished(true); }} />
          </Suspense>
        )}
        {state.phase === 'play' && finished && (
          <div className="race-count">
            <div className="race-num" style={{ fontSize: 48 }}>Finished! 🏁</div>
            <p>Waiting for {names.find((_, i) => state.seats[i] !== me) || 'your friend'} to finish…</p>
          </div>
        )}
      </div>
    </div>
  );
}
