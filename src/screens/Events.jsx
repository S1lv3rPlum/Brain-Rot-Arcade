// Arcade events: the Events sheet in the world, and the "+1 for the event"
// line on game results.
import { useEffect, useState } from 'react';
import { eventsNow, eventStatus, claimEventTeam, authMessage } from '../lib/api.js';
import { eventUnit, TEAM_BONUS, PRIZE_TICKETS, OWNED_PRIZE_TICKETS } from '../config/events.js';
import { itemById } from '../config/items.js';
import { gameById } from '../config/games.js';
import { sfx } from '../lib/sound.js';
import UiIcon from '../icons/UiIcon.jsx';

const Bar = ({ value, max, color }) => (
  <div className="ev-bar"><i style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} /></div>
);

// Events running now, plus last week's/weekend's if their team bonus is waiting.
export function eventList(config) {
  const now = eventsNow(config);
  const keys = new Set(now.map((e) => e.key));
  const past = [...eventsNow(config, 7), ...eventsNow(config, 2)].filter((e) => e.kind !== 'holiday' && !keys.has(e.key) && keys.add(e.key));
  return { now, past };
}

function EventCard({ ev, kid, ended, onTickets }) {
  const [st, setSt] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => eventStatus(ev.key, kid.id).then(setSt).catch(() => setSt({ total: 0, top: [], mine: null }));
  useEffect(() => { load(); }, [ev.key, kid.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!st) return <div className="ev-card"><b>{ev.emoji} {ev.name}</b><div className="small">Loading…</div></div>;
  const mine = st.mine?.score || 0;
  const prize = itemById(ev.prize);
  const owned = (kid.inventory || []).includes(ev.prize);
  const teamDone = st.total >= ev.team;
  const canClaim = teamDone && mine > 0 && !st.mine?.teamClaimed;
  if (ended && !canClaim) return null;
  const games = ev.games === 'any' ? 'Any game counts!' : ev.games.map((g) => gameById(g)?.name).filter(Boolean).join(', ');
  const claim = async () => {
    setBusy(true);
    try {
      const r = await claimEventTeam(kid, ev.key);
      if (r.tickets) { sfx.win(); setMsg(`+${r.tickets} tickets! Go team!`); onTickets?.(); }
      load();
    } catch (e) { setMsg(authMessage(e)); }
    setBusy(false);
  };
  return (
    <div className="ev-card">
      <div className="ev-head"><span className="ev-emoji">{ev.emoji}</span><span><b>{ev.name}</b><span className="small">{ended ? 'Ended' : ev.label} · {ev.blurb}</span></span></div>
      {!ended && <div className="small ev-games">{games}</div>}
      <div className="ev-row"><span>You: {eventUnit(ev, Math.min(mine, ev.me))} / {eventUnit(ev, ev.me)}</span>{mine >= ev.me && <span className="ev-done">✓ Done!</span>}</div>
      <Bar value={mine} max={ev.me} color="#ffd23d" />
      <div className="small">🎁 Prize: <b>{prize?.name}</b> + {PRIZE_TICKETS} tickets{owned && mine < ev.me ? ` (you have it, so ${OWNED_PRIZE_TICKETS} tickets instead)` : ''}. Event only!</div>
      <div className="ev-row"><span>Everyone: {eventUnit(ev, Math.min(st.total, ev.team))} / {eventUnit(ev, ev.team)}</span>{teamDone && <span className="ev-done">✓ Team goal!</span>}</div>
      <Bar value={st.total} max={ev.team} color="#3cf0b4" />
      <div className="small">👥 Team bonus: +{TEAM_BONUS} tickets for everyone who helped.</div>
      {canClaim && <button className="chip on" disabled={busy} onClick={claim}>🎉 Claim team bonus</button>}
      {msg && <div className="small"><b>{msg}</b></div>}
      {st.top.length > 0 && (
        <ol className="ev-top">
          {st.top.map((r, i) => <li key={r.id} className={r.id === kid.id ? 'me' : ''}>{['🥇', '🥈', '🥉'][i] || `${i + 1}.`} {r.nickname} <span>{ev.metric === 'tickets' ? r.score.toLocaleString('en-US') : r.score}</span></li>)}
        </ol>
      )}
      {st.top.length === 0 && !ended && <div className="small">No one has played yet. Be first!</div>}
    </div>
  );
}

export function EventsSheet({ kid, config, onClose, onTickets }) {
  const { now, past } = eventList(config);
  return (
    <div className="sheet ev-sheet" style={{ top: 70, bottom: 'auto' }}>
      <div className="title" style={{ width: '100%', textAlign: 'center' }}>🏆 Events</div>
      {now.length === 0 && <div className="small" style={{ width: '100%', textAlign: 'center' }}>No events right now. Check back soon!</div>}
      {now.map((ev) => <EventCard key={ev.key} ev={ev} kid={kid} onTickets={onTickets} />)}
      {past.map((ev) => <EventCard key={ev.key} ev={ev} kid={kid} ended onTickets={onTickets} />)}
      <button className="chip icon-label" onClick={onClose}><UiIcon name="close" size={22} />Close</button>
    </div>
  );
}

// On the results screen: what this game added to each event.
export function EventGains({ events }) {
  if (!events?.length) return null;
  return (
    <div className="ev-gains">
      {events.map((e) => (
        <div key={e.key} className={`pill ${e.done ? 'ev-win' : ''}`}>
          {e.emoji} {e.name}: {e.done ? (e.prize ? `Goal done! You won the ${itemById(e.prize)?.name}!` : 'Goal done! Bonus tickets!') : `+${e.gain} (${Math.min(e.score, e.me)}/${e.me})`}
        </div>
      ))}
    </div>
  );
}
