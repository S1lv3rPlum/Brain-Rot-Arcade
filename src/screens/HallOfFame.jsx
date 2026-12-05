import { useEffect, useState } from 'react';
import { GAMES, buildingState } from '../config/games.js';
import { TROPHIES } from '../config/catalog.js';
import { boardTop, boardRank, claimQuest } from '../lib/api.js';
import { sfx } from '../lib/sound.js';
import PlaceIcon from '../icons/PlaceIcon.jsx';

const PERIODS = [['week', 'This week'], ['month', 'This month'], ['all', 'All time']];

// Leaderboards, last week's champions, and your trophies.
export default function HallOfFame({ kid, onExit }) {
  const games = GAMES.filter((g) => g.boards !== false && ['open', 'test'].includes(buildingState(g, { isBeta: kid.beta })));
  const tabs = [{ id: 'aura', name: 'Most Aura' }, ...games.map((g) => ({ id: g.id, name: g.name }))];
  const [tab, setTab] = useState('aura');
  const [period, setPeriod] = useState('week');
  const [rows, setRows] = useState(null);
  const [mine, setMine] = useState(null);
  const [champs, setChamps] = useState([]);

  useEffect(() => {
    let live = true;
    setRows(null);
    Promise.all([boardTop(tab, period), boardRank(tab, period, kid.id)])
      .then(([top, rank]) => { if (live) { setRows(top); setMine(rank); } })
      .catch(() => { if (live) { setRows([]); setMine(null); } });
    return () => { live = false; };
  }, [tab, period, kid.id]);

  // Visiting finishes the "Check the champs" starter quest.
  useEffect(() => {
    claimQuest(kid, 'champs').catch(() => {});
    // Once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kid.id]);

  useEffect(() => {
    Promise.all(tabs.map((t) => boardTop(t.id, 'lastWeek', 1).then((r) => ({ ...t, champ: r[0] })).catch(() => ({ ...t }))))
      .then(setChamps);
    // Champions only need loading once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const game = GAMES.find((g) => g.id === tab);
  const unit = tab === 'aura' ? 'tickets' : 'pts';
  const inTop = rows?.some((r) => r.id === kid.id);
  const owned = new Set(kid.trophies || []);

  return (
    <div className="parent-screen" style={{ background: 'radial-gradient(circle at 50% 0%, #4a2a00, var(--grape) 60%)' }}>
      <div className="panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 className="icon-label" style={{ fontSize: 40, color: 'var(--nugget)' }}><PlaceIcon id="hall-of-fame" size={48} />Hall of Fame</h1>
        <button className="secondary small" onClick={onExit}>Leave</button>
      </div>

      <div className="panel">
        <div className="row scroll" role="tablist" style={{ flexWrap: 'nowrap', paddingBottom: 6 }}>
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={`chip icon-label ${tab === t.id ? 'on' : ''}`} style={{ flex: 'none' }}
              onClick={() => { sfx.tap(); setTab(t.id); }}><PlaceIcon id={t.id === 'aura' ? 'hall-of-fame' : t.id} size={26} />{t.name}</button>
          ))}
        </div>
        <div className="row" role="tablist" style={{ margin: '10px 0' }}>
          {PERIODS.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={period === id} className={`chip ${period === id ? 'on' : ''}`} onClick={() => setPeriod(id)}>{label}</button>
          ))}
        </div>
        {game?.status === 'in-test' && <p className="small muted">Test leaderboard. It resets when the game is released.</p>}
        {rows === null && <p className="muted">Loading…</p>}
        {rows?.length === 0 && <p className="muted">No scores yet. Be the first!</p>}
        {rows?.length > 0 && (
          <table>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} style={r.id === kid.id ? { background: 'rgba(255,204,51,.18)' } : undefined}>
                  <td style={{ width: 44, fontFamily: 'Lilita One', fontSize: 20, color: i < 3 ? ['#ffcc33', '#d8dce6', '#e0a070'][i] : 'var(--muted)' }}>{i + 1}</td>
                  <td>{r.nickname}{r.id === kid.id ? ' (you)' : ''}</td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{r.score} {unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {rows && !inTop && mine && (
          <p style={{ marginTop: 10 }}>You: <b>#{mine.rank}</b> with {mine.score} {unit}</p>
        )}
        {rows && !mine && <p className="small muted" style={{ marginTop: 10 }}>You haven't scored here yet.</p>}
      </div>

      <div className="panel">
        <h2>Last week's champions</h2>
        <p className="small muted">The Most Aura champion wears the sparkly crown until the next reset.</p>
        <table>
          <tbody>
            {champs.map((c) => (
              <tr key={c.id}>
                <td><span className="icon-label"><PlaceIcon id={c.id === 'aura' ? 'hall-of-fame' : c.id} size={24} />{c.name}</span></td>
                <td style={{ textAlign: 'right' }}>{c.champ ? `${c.champ.nickname} · ${c.champ.score}` : 'No champion yet'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <h2>Your trophies</h2>
        <div className="grid" style={{ marginTop: 10 }}>
          {TROPHIES.map((t) => (
            <div key={t.id} className="chip" style={{ minHeight: 70, opacity: owned.has(t.id) ? 1 : 0.55, background: owned.has(t.id) ? 'rgba(255,204,51,.25)' : undefined }}>
              <b>{owned.has(t.id) ? '🏆 ' : '🔒 '}{t.name}</b>
              <div className="small">{t.how}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
