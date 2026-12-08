// Pick who to play live: everyone online right now (except kids you've hidden).
import { useEffect, useMemo, useState } from 'react';
import { watchPlayers } from '../../lib/api.js';
import { watchOnline, sendPing, whereText, ONLINE_STALE } from '../../lib/online.js';
import { newRoomId } from '../../lib/rooms.js';
import { sfx } from '../../lib/sound.js';

export default function FriendPicker({ gameId, kid, household, onPick, onBack }) {
  const [online, setOnline] = useState({});
  const [players, setPlayers] = useState([]);
  const [err, setErr] = useState('');
  useEffect(() => watchOnline(kid.id, setOnline), [kid.id]);
  useEffect(() => watchPlayers(setPlayers), []);
  const names = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p.nickname])), [players]);
  const colors = useMemo(() => Object.fromEntries(players.map((p) => [p.id, p.character?.color])), [players]);
  const hidden = new Set(kid.hidden || []);
  const now = Date.now();
  const list = Object.entries(online).filter(([id, o]) => id !== kid.id && !hidden.has(id) && names[id] && now - (o.t || 0) < ONLINE_STALE);

  const invite = async (id) => {
    const room = newRoomId();
    try {
      await sendPing(id, online[id].household, kid.id, household, { kind: 'invite', game: gameId, room });
      sfx.win();
      onPick(room, names[id]);
    } catch { setErr("Couldn't send the invite. Try again!"); }
  };

  return (
    <div className="screen">
      <h2 style={{ margin: 0 }}>Who do you want to play?</h2>
      <p className="muted" style={{ margin: 0 }}>They&apos;ll get an invite to play live with you.</p>
      <div className="panel duel-friends">
        {list.length === 0 && <p style={{ margin: 0 }}>Nobody else is online right now. Try again in a bit, or play the computer!</p>}
        {list.map(([id, o]) => (
          <button key={id} className="duel-friend" onClick={() => invite(id)}>
            <span className="online-dot" style={{ background: colors[id] || '#ffcc33' }} />
            <span className="online-name"><b>{names[id]}</b><small>{whereText(o.where, names)}</small></span>
            <span>🆚</span>
          </button>
        ))}
      </div>
      {err && <p className="pill">{err}</p>}
      <button className="secondary" onClick={onBack}>Back</button>
    </div>
  );
}
