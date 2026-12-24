// A live 1-vs-1 match in its own room. Whoever got there first runs the
// game; the other kid sends taps and swipes. Handles waiting for your
// friend, a friend who leaves, tickets, and rematches.
import { useEffect, useMemo, useRef, useState } from 'react';
import { joinRoom, hostOf, playerList, removeRoom } from '../../lib/rooms.js';
import { submitScore } from '../../lib/api.js';
import { gameById } from '../../config/games.js';
import { sfx } from '../../lib/sound.js';
import PlaceIcon from '../../icons/PlaceIcon.jsx';
import { DUELS } from './registry.js';
import { EventGains } from '../../screens/Events.jsx';

export const WAIT_LIMIT = 120; // seconds to wait for your friend
export const LEFT_LIMIT = 5000; // ms a kid can drop out before the other one wins

export default function DuelHost({ gameId, room: roomId, friend, mode, kid, household, onExit, onSolo }) {
  const game = gameById(gameId);
  const mod = DUELS[gameId];
  const [room, setRoom] = useState({});
  const ctl = useRef(null);
  const live = useRef(room);
  live.current = room;
  const [waited, setWaited] = useState(0);

  useEffect(() => {
    ctl.current = joinRoom(roomId, { id: kid.id, name: kid.nickname, color: kid.character?.color || '#e0a043', household, lv: kid.levels?.[gameId] ?? 0, mode: mode || null }, setRoom);
    const t = setInterval(() => setWaited((w) => w + 1), 1000);
    return () => {
      clearInterval(t);
      // clear the room only when we know it's just us in it
      const ps = playerList(live.current);
      ctl.current?.leave();
      if (ps.length === 1 && ps[0].id === kid.id) removeRoom(roomId);
    };
    // Join once per match.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, kid.id]);

  const players = useMemo(() => playerList(room), [room]);
  const isHost = hostOf(room) === kid.id;
  const state = room.state;
  const seats = state?.seats || players.slice(0, 2).map((p) => p.id);
  const names = seats.map((id) => players.find((p) => p.id === id)?.name || (id === kid.id ? kid.nickname : friend) || 'Friend');
  const full = !state && players.length > 2 && !players.slice(0, 2).some((p) => p.id === kid.id);

  // The host starts the match once both kids are here, and runs it.
  const gone = useRef({});
  useEffect(() => {
    if (!isHost) return undefined;
    const t = setInterval(() => {
      const r = live.current;
      const ps = playerList(r);
      const now = Date.now();
      if (!r.state && ps.length >= 2) { ctl.current.clearInputs(); ctl.current.setState(mod.start(ps.slice(0, 2).map((p) => p.id), now, Math.random, ps.slice(0, 2))); return; }
      const s = r.state;
      if (!s) return;
      if (s.phase === 'done') {
        // rematch when both kids ask for one
        const want = s.seats.every((id) => r.inputs?.[id]?.rematch === s.game);
        if (want && ps.filter((p) => s.seats.includes(p.id)).length === 2) { ctl.current.clearInputs(); ctl.current.setState(mod.start(s.seats, now, Math.random, s.seats.map((id) => ps.find((p) => p.id === id)))); }
        return;
      }
      // a kid who left for good loses
      for (const id of s.seats) {
        if (ps.some((p) => p.id === id)) { delete gone.current[id]; continue; }
        gone.current[id] = gone.current[id] || now;
        if (now - gone.current[id] > LEFT_LIMIT) {
          const stay = s.seats.find((o) => o !== id);
          ctl.current.setState(mod.forfeit(s, stay));
          return;
        }
      }
      const next = mod.hostTick(s, r.inputs || {}, now);
      if (next) ctl.current.setState(next);
    }, 100);
    return () => clearInterval(t);
  }, [isHost, mod]);

  // Tickets, once per match.
  const [reward, setReward] = useState(null);
  const [evGains, setEvGains] = useState([]);
  const paidFor = useRef(null);
  useEffect(() => {
    if (state?.phase !== 'done' || paidFor.current === state.game || !state.seats?.includes(kid.id)) return;
    paidFor.current = state.game;
    setReward(null);
    const pts = mod.points(state, kid.id);
    if (mod.won(state, kid.id)) sfx.win(); else sfx.tap();
    if (pts > 0) submitScore(household, kid, gameId, pts).then((r) => { setReward(r.tickets); setEvGains(r.events || []); }).catch(() => {});
    mod.reward?.(state, kid, household); // a game's own prize (like coins for your mech)
  }, [state, kid, household, gameId, mod]);

  const send = (input) => ctl.current?.sendInput({ ...input, game: state?.game });
  const friendName = friend || names.find((_, i) => seats[i] !== kid.id) || 'your friend';
  const alone = !state && players.length < 2;

  return (
    <div className="duel">
      <div className="duel-top">
        <span className="pill icon-label"><PlaceIcon id={gameId} size={26} />{game?.name} · LIVE</span>
        <button className="ghost small game-exit-inline" onClick={onExit}>Leave</button>
      </div>

      {full && (
        <div className="panel duel-card"><h2>This match is full</h2><button onClick={onExit}>Back</button></div>
      )}

      {alone && !full && (
        <div className="panel duel-card">
          {waited < WAIT_LIMIT ? (
            <>
              <div className="duel-wait">⏳</div>
              <h2 style={{ margin: 0 }}>Waiting for {friendName}…</h2>
              <p className="muted" style={{ margin: 0 }}>They got your invite. The match starts as soon as they tap Let&apos;s go!</p>
              <div className="duel-bar"><div style={{ width: `${(waited / WAIT_LIMIT) * 100}%` }} /></div>
              <button className="secondary" onClick={onExit}>Cancel</button>
            </>
          ) : (
            <>
              <h2 style={{ margin: 0 }}>{friendName} couldn&apos;t come right now</h2>
              <p className="muted" style={{ margin: 0 }}>Maybe they&apos;re busy. You can play the computer instead!</p>
              <button onClick={onSolo}>Play the computer</button>
              <button className="secondary" onClick={onExit}>Back to the world</button>
            </>
          )}
        </div>
      )}

      {state && state.seats?.includes(kid.id) && (
        <div className="duel-stage">
          <mod.View state={state} me={kid.id} names={names} send={send} kid={kid} household={household} />
        </div>
      )}
      {state && !state.seats?.includes(kid.id) && <div className="panel duel-card"><h2>This match is full</h2><button onClick={onExit}>Back</button></div>}

      {state?.phase === 'done' && state.seats?.includes(kid.id) && (
        <div className="panel duel-card duel-result">
          <h2 style={{ margin: 0 }}>{mod.won(state, kid.id) ? 'You won! 🏆' : mod.tie(state) ? "It's a tie!" : 'GG! 🤝'}</h2>
          {state.forfeit && <p className="muted" style={{ margin: 0 }}>{mod.won(state, kid.id) ? `${friendName} left the match.` : ''}</p>}
          {mod.summary && <p style={{ margin: 0 }}>{mod.summary(state, kid.id, names)}</p>}
          {reward ? <span className="pill" style={{ background: 'var(--mint)', color: '#003322' }}>+{reward} tickets</span> : null}
          <EventGains events={evGains} />
          {!state.forfeit && players.length >= 2 && (
            room.inputs?.[kid.id]?.rematch === state.game
              ? <p className="muted" style={{ margin: 0 }}>Waiting for {friendName} to say rematch…</p>
              : <button onClick={() => send({ rematch: state.game })}>Rematch! 🔁</button>
          )}
          <button className="secondary" onClick={onExit}>Back to the world</button>
        </div>
      )}
    </div>
  );
}
