import { useEffect, useMemo, useRef, useState } from 'react';
import { joinRoom, hostOf, playerList } from '../../lib/rooms.js';
import { submitScore } from '../../lib/api.js';
import { gameById } from '../../config/games.js';
import { sfx } from '../../lib/sound.js';
import { MULTIPLAYER } from './registry.js';
import PlaceIcon from '../../icons/PlaceIcon.jsx';
import { EventGains } from '../../screens/Events.jsx';

// Lobby, game, and results for a multiplayer game. The host's device runs
// the game (hostTick) a few times a second; everyone renders the shared state.
export default function MultiplayerHost({ gameId, kid, household, onExit }) {
  const game = gameById(gameId);
  const mod = MULTIPLAYER[gameId];
  const [room, setRoom] = useState({});
  const ctl = useRef(null);
  const roomRef = useRef(room);
  roomRef.current = room;

  useEffect(() => {
    ctl.current = joinRoom(gameId, {
      id: kid.id, name: kid.nickname, color: kid.character?.color || '#e0a043', household,
      look: kid.character || null, outfit: kid.outfit || null,
    }, setRoom);
    return () => ctl.current?.leave();
    // Join once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, kid.id]);

  const players = useMemo(() => playerList(room), [room]);
  const hostId = hostOf(room);
  const isHost = hostId === kid.id;
  const state = room.state;
  const inGame = state && state.phase !== 'lobby' && players.some((p) => p.id === kid.id) && mod.isPlayer(state, kid.id);

  // The host runs the game.
  useEffect(() => {
    if (!isHost) return undefined;
    const t = setInterval(() => {
      const r = roomRef.current;
      if (!r.state || r.state.phase === 'done' || r.state.phase === 'lobby') return;
      const next = mod.hostTick(r.state, r.inputs || {}, Date.now());
      if (next) ctl.current.setState(next);
    }, 150);
    return () => clearInterval(t);
  }, [isHost, mod]);

  // Pay out once per finished game.
  const [reward, setReward] = useState(null);
  const [evGains, setEvGains] = useState([]);
  const paidFor = useRef(null);
  useEffect(() => {
    if (state?.phase !== 'done' || paidFor.current === state.game || !mod.isPlayer(state, kid.id)) return;
    paidFor.current = state.game;
    const pts = mod.points(state, kid.id);
    if (pts > 0) {
      submitScore(household, kid, gameId, pts).then((r) => { setReward(r.tickets); setEvGains(r.events || []); }).catch(() => setReward(null));
      if (mod.won(state, kid.id)) sfx.win();
    }
  }, [state, kid, household, gameId, mod]);

  const startGame = () => {
    sfx.win();
    setReward(null);
    ctl.current.clearInputs();
    ctl.current.setState(mod.start(players.slice(0, mod.meta.max), Date.now()));
  };
  const send = (input) => ctl.current?.sendInput({ ...input, game: state?.game });

  const lobby = !state || state.phase === 'lobby' || state.phase === 'done';
  const enough = players.length >= mod.meta.min;

  return (
    <div className="screen top" style={{ justifyContent: 'flex-start', paddingTop: 'max(14px, env(safe-area-inset-top))' }}>
      <div className="row" style={{ width: 'min(720px, 100%)', justifyContent: 'space-between' }}>
        <h2 className="icon-label"><PlaceIcon id={gameId} size={40} />{game?.name}</h2>
        <button className="ghost small game-exit-inline" onClick={onExit}>Leave</button>
      </div>

      {state && state.phase !== 'lobby' && (
        <mod.View state={state} room={room} me={kid.id} players={players} send={send} inGame={inGame} />
      )}

      {state?.phase === 'done' && mod.isPlayer(state, kid.id) && (
        <div className="panel" style={{ textAlign: 'center' }}>
          <h3>{mod.won(state, kid.id) ? 'W! You won!' : 'GG!'}</h3>
          {reward ? <p className="pill" style={{ display: 'inline-block', background: 'var(--mint)', color: '#003322', marginTop: 8 }}>+{reward} tickets</p> : null}
          <EventGains events={evGains} />
        </div>
      )}

      {lobby && (
        <div className="panel">
          <h3>{state?.phase === 'done' ? 'Play again?' : 'Waiting for players'}</h3>
          <p className="muted small">{mod.meta.min === mod.meta.max ? `${mod.meta.min} players` : `${mod.meta.min} to ${mod.meta.max} players`}. Friends join by walking up to the building.</p>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {players.map((p, i) => (
              <li key={p.id} className="row" style={{ gap: 10, padding: '6px 0', opacity: i < mod.meta.max ? 1 : 0.5 }}>
                <span className="kid-dot" style={{ width: 28, height: 28, background: p.color }} />
                {p.name}{p.id === kid.id ? ' (you)' : ''}{p.id === hostId ? ' · host' : ''}{i >= mod.meta.max ? ' · next game' : ''}
              </li>
            ))}
          </ul>
          {isHost ? (
            <button onClick={startGame} disabled={!enough} style={{ width: '100%' }}>
              {enough ? 'Start!' : `Need ${mod.meta.min - players.length} more`}
            </button>
          ) : (
            <p className="muted">Waiting for {players.find((p) => p.id === hostId)?.name || 'the host'} to start…</p>
          )}
        </div>
      )}

      {state && !lobby && !inGame && <p className="muted">Game in progress. You'll be in the next one!</p>}
    </div>
  );
}
