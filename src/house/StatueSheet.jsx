// The yard statue panel: the owner picks a statue; anyone can put tickets in.
import { useState } from 'react';
import { STATUE_KINDS, STATUE_LEVELS, STATUE_MAX, STATUE_GIFTS, statueLevel, statueKind, statueRoom } from '../config/home.js';
import { pickStatue, giveStatue, authMessage } from '../lib/api.js';
import { sfx } from '../lib/sound.js';
import UiIcon from '../icons/UiIcon.jsx';

const LOOKS = ['Stone', 'Stone', 'Stone', 'Bronze', 'Bronze', 'Bronze', 'Silver', 'Silver', 'Gold', 'Sparkly gold', 'RAINBOW'];

export default function StatueSheet({ kid, owner, onClose }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = owner.id === kid.id;
  const st = owner.statue || null;
  const kind = statueKind(st?.kind);
  const tickets = st?.tickets || 0;
  const level = statueLevel(tickets);
  const next = STATUE_LEVELS[level + 1];
  const fans = Object.entries(owner.statueFans || {}).map(([id, f]) => ({ id, ...f })).sort((a, b) => b.t - a.t).slice(0, 3);
  const run = async (fn) => {
    setBusy(true); setMsg('');
    try { const m = await fn(); if (m) { sfx.win(); setMsg(m); } } catch (e) { setMsg(authMessage(e)); }
    setBusy(false);
  };
  const pick = (k) => run(async () => { await pickStatue(kid, k.id); return `Your ${k.name} is up! Put tickets in to make it grow.`; });
  const give = (n) => run(async () => {
    const r = await giveStatue(kid, owner.id, n);
    const up = statueLevel(r.tickets) > level;
    return up ? `LEVEL UP! It's level ${statueLevel(r.tickets)} now!` : `+${r.gave} tickets in!`;
  });

  return (
    <div className="sheet statue-sheet" style={{ top: 70, bottom: 'auto' }}>
      <div className="title" style={{ width: '100%', textAlign: 'center' }}>
        {kind ? `${kind.emoji} ${mine ? 'My' : `${owner.nickname}'s`} ${kind.name}` : `${mine ? 'My' : `${owner.nickname}'s`} yard statue`}
      </div>
      {(!kind || (mine && level === 0)) && mine && (
        <>
          <div className="small" style={{ width: '100%' }}>{kind ? 'Change your mind? Pick a different one:' : 'Pick a statue for your yard:'}</div>
          {STATUE_KINDS.map((k) => (
            <button key={k.id} className={`chip statue-pick ${st?.kind === k.id ? 'on' : ''}`} disabled={busy} onClick={() => pick(k)}>
              <b>{k.emoji} {k.name}</b><span className="small">{k.blurb}</span>
            </button>
          ))}
        </>
      )}
      {!kind && !mine && <div className="small">{owner.nickname} hasn't picked a statue yet.</div>}
      {kind && (
        <>
          <div className="st-row" style={{ width: '100%' }}><span>Level {level} / {STATUE_MAX} · {LOOKS[level]}</span><span>{tickets.toLocaleString('en-US')} tickets</span></div>
          <div className="st-bar" style={{ width: '100%' }}>
            <i style={{ width: `${level >= STATUE_MAX ? 100 : ((tickets - STATUE_LEVELS[level]) / (next - STATUE_LEVELS[level])) * 100}%`, background: '#ffd23d' }} />
          </div>
          <div className="small" style={{ width: '100%' }}>
            {level >= STATUE_MAX ? 'As big and fancy as it gets! 🌈' : `${(next - tickets).toLocaleString('en-US')} more tickets to level ${level + 1}.`}
            {' '}{mine ? 'Friends can chip in when they visit!' : 'Chip in to help it grow!'}
          </div>
          {statueRoom(tickets) > 0 && (
            <div className="row" style={{ gap: 6, width: '100%', justifyContent: 'center' }}>
              {STATUE_GIFTS.map((n) => (
                <button key={n} className="chip" disabled={busy || (kid.tickets || 0) < Math.min(n, statueRoom(tickets))} onClick={() => give(n)}>🎟️ {n.toLocaleString('en-US')}</button>
              ))}
            </div>
          )}
          <div className="small" style={{ width: '100%', textAlign: 'center' }}>You have {(kid.tickets || 0).toLocaleString('en-US')} tickets</div>
          {fans.length > 0 && (
            <ol className="st-top" style={{ width: '100%' }}>
              <li><b>Biggest helpers</b></li>
              {fans.map((f, i) => <li key={f.id} className={f.id === kid.id ? 'me' : ''}>{['🥇', '🥈', '🥉'][i]} {f.n} <span>{f.t.toLocaleString('en-US')}</span></li>)}
            </ol>
          )}
        </>
      )}
      {msg && <div className="small" role="status"><b>{msg}</b></div>}
      <button className="chip icon-label" onClick={onClose}><UiIcon name="close" size={22} />Close</button>
    </div>
  );
}
