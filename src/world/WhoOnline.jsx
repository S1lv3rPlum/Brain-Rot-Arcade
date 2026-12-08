// Who's online: everyone on right now and where they are, with Go to,
// Wave (preset emojis), and Invite to play. Incoming waves pop up for a few
// seconds; invites ask "Go" or "No thanks".
import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../lib/sound.js';
import { GAMES, buildingState } from '../config/games.js';
import PlaceIcon from '../icons/PlaceIcon.jsx';
import { canDuel } from '../games/duel/registry.js';
import { newRoomId } from '../lib/rooms.js';
import {
  WAVES, ONLINE_STALE, whereText, watchOnline, watchPings, sendPing, clearPing, livePings, makeLimiter,
} from '../lib/online.js';

export const playableGames = (kid) => GAMES.filter((g) => g.onRing !== false && ['open', 'test'].includes(buildingState(g, { isBeta: kid.beta })));

export default function WhoOnline({ kid, household, players, hidden, others, onGoTo, onPlay, onToast }) {
  const [online, setOnline] = useState({});
  const [pings, setPings] = useState([]);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(null); // { id, mode: 'wave' | 'invite' }
  const [now, setNow] = useState(Date.now());
  const limit = useRef(makeLimiter());
  const seen = useRef(new Set());

  useEffect(() => watchOnline(kid.id, setOnline), [kid.id]);
  useEffect(() => watchPings(kid.id, household, setPings), [kid.id, household]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, []);

  const names = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p.nickname])), [players]);
  const colors = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p.character?.color])), [players]);
  const list = useMemo(() => Object.entries(online)
    .filter(([id, o]) => id !== kid.id && !hidden.has(id) && now - (o.t || 0) < ONLINE_STALE && names[id])
    .map(([id, o]) => ({ id, ...o }))
    .sort((a, b) => names[a.id].localeCompare(names[b.id])), [online, kid.id, hidden, now, names]);

  // incoming: waves pop for a moment; stale or hidden ones are cleared quietly
  const live = livePings(pings, [...hidden], now);
  useEffect(() => {
    for (const p of pings) if (!live.includes(p)) clearPing(kid.id, household, p.id);
    for (const p of live) {
      if (p.kind !== 'wave' || seen.current.has(p.id)) continue;
      seen.current.add(p.id);
      sfx.point();
      setTimeout(() => clearPing(kid.id, household, p.id), 3500);
    }
  });
  const waves = live.filter((p) => p.kind === 'wave');
  const invite = live.find((p) => p.kind === 'invite');

  const send = async (toId, ping) => {
    const to = online[toId];
    if (!to) return;
    const wait = limit.current(toId, ping.kind);
    if (wait) { onToast(`Wait ${wait}s before sending another`); return; }
    // live games: make a room, send the invite, and go wait for them there
    const room = ping.kind === 'invite' && canDuel(ping.game) ? newRoomId() : '';
    try {
      await sendPing(toId, to.household, kid.id, household, room ? { ...ping, room } : ping);
      sfx.tap();
      if (room) { onPlay(ping.game, { room, friend: names[toId] }); return; }
      onToast(ping.kind === 'wave' ? `You waved ${WAVES[ping.emoji]} at ${names[toId]}!` : `Invite sent to ${names[toId]}!`);
    } catch { onToast("Couldn't send that. Try again!"); }
    setPick(null);
  };

  const goTo = (id) => {
    const o = others.current[id];
    if (!o) { onToast(`${names[id]} isn't out in the world right now`); return; }
    onGoTo(o.x, o.z);
    setOpen(false);
    sfx.win();
  };

  const accept = (p) => {
    clearPing(kid.id, household, p.id);
    if (p.game) {
      if (!playableGames(kid).some((g) => g.id === p.game)) { onToast("That game isn't open for you yet"); return; }
      onPlay(p.game, p.room ? { room: p.room, friend: names[p.from] } : null);
      return;
    }
    if (others.current[p.from]) goTo(p.from);
    else onToast(`${names[p.from] || 'They'} moved on. Try the Online list!`);
  };

  const games = playableGames(kid);
  return (
    <>
      <button className="pill" style={{ boxShadow: 'none', color: '#fff', minHeight: 40 }} onClick={() => { setOpen((o) => !o); setPick(null); }} aria-label="Who's online">
        👥 {list.length}
      </button>

      {open && (
        <div className="sheet online-sheet" role="dialog" aria-label="Who's online">
          <div className="online-title"><b>Who&apos;s online</b><button className="small secondary" onClick={() => setOpen(false)}>Close</button></div>
          {list.length === 0 && <p className="muted" style={{ margin: 0 }}>Nobody else is on right now. Check back soon!</p>}
          {list.map((o) => (
            <div key={o.id} className="online-row">
              <span className="online-dot" style={{ background: colors[o.id] || '#ffcc33' }} />
              <span className="online-name"><b>{names[o.id]}</b><small>{whereText(o.where, names)}</small></span>
              <span className="online-btns">
                <button className="small" disabled={!others.current[o.id]} onClick={() => goTo(o.id)}>Go to</button>
                <button className="small secondary" aria-label={`Wave at ${names[o.id]}`} onClick={() => setPick(pick?.id === o.id && pick.mode === 'wave' ? null : { id: o.id, mode: 'wave' })}>👋</button>
                <button className="small secondary" aria-label={`Invite ${names[o.id]} to play`} onClick={() => setPick(pick?.id === o.id && pick.mode === 'invite' ? null : { id: o.id, mode: 'invite' })}>🎮</button>
              </span>
              {pick?.id === o.id && pick.mode === 'wave' && (
                <div className="online-pick">
                  {WAVES.map((e, i) => <button key={e} className="online-emoji" onClick={() => send(o.id, { kind: 'wave', emoji: i })}>{e}</button>)}
                </div>
              )}
              {pick?.id === o.id && pick.mode === 'invite' && (
                <div className="online-pick games">
                  <button className="online-game" onClick={() => send(o.id, { kind: 'invite', game: '' })}><span style={{ fontSize: 30 }}>📍</span><small>Come find me!</small></button>
                  {games.map((g) => (
                    <button key={g.id} className="online-game" onClick={() => send(o.id, { kind: 'invite', game: g.id })}><PlaceIcon id={g.id} size={34} /><small>{g.name}{canDuel(g.id) ? ' 🆚' : ''}</small></button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="wave-stack" aria-live="polite">
        {waves.map((p) => (
          <div key={p.id} className="wave-pop"><span style={{ fontSize: 34 }}>{WAVES[p.emoji]}</span><span><b>{names[p.from] || 'A friend'}</b> waved at you!</span></div>
        ))}
      </div>
      {invite && (
        <div className="ride-ask invite-card" role="alertdialog">
          {invite.game ? <PlaceIcon id={invite.game} size={48} /> : <span style={{ fontSize: 40 }}>📍</span>}
          <div><b>{names[invite.from] || 'A friend'}</b> {invite.game ? <>wants to play <b>{GAMES.find((g) => g.id === invite.game)?.name || 'a game'}</b>{invite.room ? ' live' : ''} with you!</> : 'says come find them!'}</div>
          <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
            <button className="small" onClick={() => accept(invite)}>Let&apos;s go!</button>
            <button className="small secondary" onClick={() => clearPing(kid.id, household, invite.id)}>No thanks</button>
          </div>
        </div>
      )}
    </>
  );
}
