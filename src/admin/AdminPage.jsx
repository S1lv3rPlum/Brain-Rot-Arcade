import { HOLIDAYS, activeHoliday, HUNT_REWARD } from '../config/holidays.js';
import { useEffect, useState } from 'react';
import SignInPanel from '../parent/SignInPanel.jsx';
import {
  watchSession, finishParentLink, claimAdmin, authMessage, refreshClaims, watchRequests, approveParent,
  eventsNow, listHouseholds, adminSetKid, adminSetBan, watchConfig, saveConfig, listReports,
  watchSuggestions, setSuggestionStatus, replySuggestion,
} from '../lib/api.js';
import { SUGGESTION_TYPES, PRESET_REPLIES, REPLY_MAX_LEN } from '../config/suggestions.js';
import RenameKid from '../parent/RenameKid.jsx';
import { CHALLENGES, TEAM_BONUS } from '../config/events.js';

function Requests() {
  const [rows, setRows] = useState([]);
  useEffect(() => watchRequests(setRows), []);
  return (
    <div className="panel">
      <h2>New parents {rows.length > 0 && <span className="pill" style={{ background: 'var(--gum)' }}>{rows.length}</span>}</h2>
      {rows.length === 0 && <p className="muted">No requests waiting.</p>}
      {rows.map((r) => (
        <div key={r.uid} className="row" style={{ justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,.1)' }}>
          <div><b>{r.email}</b><div className="muted small">Kids: {r.kids.join(', ')}</div></div>
          <button className="small" onClick={() => approveParent(r.uid)}>Approve</button>
        </div>
      ))}
    </div>
  );
}

function Players() {
  const [hhs, setHhs] = useState(null);
  const load = () => listHouseholds().then(setHhs);
  useEffect(() => { load(); }, []);
  if (!hhs) return <div className="panel">Loading players…</div>;
  const nick = (id) => hhs.flatMap((h) => h.kids).find((k) => k.id === id)?.nickname || id;
  return (
    <div className="panel">
      <h2>Families and players</h2>
      {hhs.map((h) => (
        <div key={h.id} style={{ marginBottom: 18 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>{h.parentEmail}{h.banned ? ' (removed)' : ''}</b>
            <button className={`small ${h.banned ? 'secondary' : 'pink'}`} onClick={async () => { await adminSetBan(h.id, !h.banned); load(); }}>
              {h.banned ? 'Let back in' : 'Remove family'}
            </button>
          </div>
          <div className="scroll">
            <table>
              <thead><tr><th>Player</th><th>Tickets</th><th>Beta</th><th>Hidden by them</th><th>Test tools</th></tr></thead>
              <tbody>
                {h.kids.map((k) => (
                  <tr key={k.id}>
                    <td><div>{k.nickname}</div><RenameKid kid={k} household={h.id} onDone={load} /></td>
                    <td>{k.tickets ?? 0}</td>
                    <td><input type="checkbox" checked={!!k.beta} style={{ width: 24, height: 24 }}
                      onChange={async (e) => { await adminSetKid({ household: h.id, kidId: k.id, beta: e.target.checked }); load(); }} /></td>
                    <td className="small">{(k.hidden || []).map(nick).join(', ') || 'None'}</td>
                    <td><button className="secondary small" onClick={async () => { await adminSetKid({ household: h.id, kidId: k.id, addTickets: 500 }); load(); }}>+500 tickets</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

function ListEditor({ title, hint, items, render, onAdd, addLabel }) {
  const [text, setText] = useState('');
  return (
    <div className="panel">
      <h2>{title}</h2>
      <p className="muted small">{hint}</p>
      <div className="row">{items.map(render)}</div>
      <form className="row" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onAdd(text.trim()); setText(''); } }}>
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={addLabel} style={{ flex: '1 1 180px' }} />
        <button className="small" type="submit">Add</button>
      </form>
    </div>
  );
}

function Settings() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => watchConfig(setCfg), []);
  if (!cfg) return null;
  const update = (fields) => { setCfg({ ...cfg, ...fields }); saveConfig(fields); };
  const hours = cfg.openHours || { start: '', end: '', days: [0, 1, 2, 3, 4, 5, 6] };
  return (
    <>
      <ListEditor
        title="Slang list"
        hint="Tap to turn a phrase on or off. Off phrases are removed from quick-chat and blocked in nicknames."
        items={cfg.slang}
        addLabel="New phrase"
        render={(s) => (
          <button key={s.phrase} className={`chip ${s.on ? 'on' : ''}`} aria-pressed={s.on}
            onClick={() => update({ slang: cfg.slang.map((x) => (x.phrase === s.phrase ? { ...x, on: !x.on } : x)) })}>
            {s.phrase}
          </button>
        )}
        onAdd={(p) => update({ slang: [...cfg.slang, { phrase: p, on: true }] })}
      />
      <ListEditor
        title="Quick-chat phrases"
        hint="The only words kids can send. Tap a phrase to remove it. New phrases go at the end so old ones keep their place."
        items={cfg.quickChat}
        addLabel="New phrase"
        render={(p) => <button key={p} className="chip on" onClick={() => update({ quickChat: cfg.quickChat.map((x) => (x === p ? '' : x)) })}>{p || '(removed)'}</button>}
        onAdd={(p) => update({ quickChat: [...cfg.quickChat, p] })}
      />
      <div className="panel">
        <h2>Open hours</h2>
        <p className="muted small">New York time. Leave blank to stay open all the time.</p>
        <div className="row">
          <label>Opens <input type="text" value={hours.start} placeholder="07:00" onChange={(e) => update({ openHours: { ...hours, start: e.target.value } })} /></label>
          <label>Closes <input type="text" value={hours.end} placeholder="20:00" onChange={(e) => update({ openHours: { ...hours, end: e.target.value } })} /></label>
        </div>
        <h3 style={{ marginTop: 16 }}>Voice chat</h3>
        <label className="row" style={{ gap: 10 }}>
          <input type="checkbox" checked={!!cfg.voiceEnabled} onChange={(e) => update({ voiceEnabled: e.target.checked })} style={{ width: 24, height: 24 }} />
          Voice chat on (not built yet; stays off)
        </label>
      </div>
    </>
  );
}

// World theme: auto by date, off, or a chosen holiday. Everyone sees it right away.
function WorldTheme() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => watchConfig(setCfg), []);
  if (!cfg) return null;
  const setting = cfg.holiday || 'auto';
  const showing = activeHoliday(setting);
  const pick = (holiday) => { setCfg({ ...cfg, holiday }); saveConfig({ holiday }); };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>World theme</h2>
      <p className="muted small">Showing now: <b>{showing ? `${showing.emoji} ${showing.name}` : 'No holiday'}</b>{setting === 'auto' ? ' (auto by date)' : ''}</p>
      <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
        <button className={`chip ${setting === 'auto' ? 'on' : ''}`} onClick={() => pick('auto')}>📅 Auto by date</button>
        <button className={`chip ${setting === 'off' ? 'on' : ''}`} onClick={() => pick('off')}>Off</button>
        {HOLIDAYS.map((h) => (
          <button key={h.id} className={`chip ${setting === h.id ? 'on' : ''}`} onClick={() => pick(h.id)}>{h.emoji} {h.name}</button>
        ))}
      </div>
      <p className="muted small" style={{ marginBottom: 0 }}>While a theme is on: holiday outfits are in the Prize Booth, and kids can hunt for 5 hidden things for {HUNT_REWARD} tickets and a trophy.</p>
    </div>
  );
}

// Events: auto-rotating weekly/weekend challenges and holiday events. Renee
// can pick a challenge or switch one off. Changing one starts it fresh.
function EventsPanel() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => watchConfig(setCfg), []);
  if (!cfg) return null;
  const ev = cfg.events || {};
  const set = (kind, v) => { const events = { ...ev, [kind]: v }; setCfg({ ...cfg, events }); saveConfig({ events }); };
  const running = eventsNow(cfg);
  const Row = ({ kind, title, choices }) => {
    const val = ev[kind] || 'auto';
    return (
      <>
        <h3 style={{ marginBottom: 4 }}>{title}</h3>
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          <button className={`chip ${val === 'auto' ? 'on' : ''}`} onClick={() => set(kind, 'auto')}>🔄 Auto</button>
          <button className={`chip ${val === 'off' ? 'on' : ''}`} onClick={() => set(kind, 'off')}>Off</button>
          {choices && CHALLENGES.map((c) => <button key={c.id} className={`chip ${val === c.id ? 'on' : ''}`} onClick={() => set(kind, c.id)}>{c.emoji} {c.name}</button>)}
        </div>
      </>
    );
  };
  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>Events</h2>
      <p className="muted small">Running now: <b>{running.length ? running.map((e) => `${e.emoji} ${e.name}`).join(', ') : 'none'}</b></p>
      <Row kind="weekly" title="Weekly (Mon–Sun)" choices />
      <Row kind="weekend" title="Weekend (Sat–Sun)" choices />
      <Row kind="holiday" title="Holiday events (while a holiday theme is on)" />
      <p className="muted small" style={{ marginBottom: 0 }}>Auto picks a different challenge each week. A picked challenge stays until you set it back to Auto. Changing an event starts a fresh one (progress on the old one stays saved). Kids win an event-only prize at their own goal, and everyone who helped gets +{TEAM_BONUS} tickets when the arcade hits the team goal.</p>
    </div>
  );
}

function DanceParty() {
  const [cfg, setCfg] = useState(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => watchConfig(setCfg), []);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, []);
  if (!cfg) return null;
  const live = cfg.party?.endsAt > now;
  const start = (minutes) => {
    const party = { id: `party-${Date.now()}`, endsAt: Date.now() + minutes * 60000 };
    setCfg({ ...cfg, party });
    saveConfig({ party });
  };
  const end = () => {
    const party = { ...cfg.party, endsAt: Date.now() };
    setCfg({ ...cfg, party });
    saveConfig({ party });
  };
  return (
    <div className="panel">
      <h2>Dance party</h2>
      {live ? (
        <>
          <p>Party on{cfg.party.by ? ` (started by ${cfg.party.by})` : ''}! {Math.ceil((cfg.party.endsAt - now) / 60000)} minutes left. Kids who dance on the stage get {cfg.party.reward ?? 25} tickets once.</p>
          <div className="row">
            <button className="secondary small" onClick={() => {
              // Same party, so nobody gets paid twice.
              const party = { ...cfg.party, endsAt: cfg.party.endsAt + 15 * 60000 };
              setCfg({ ...cfg, party });
              saveConfig({ party });
            }}>Add 15 minutes</button>
            <button className="pink small" onClick={end}>End party</button>
          </div>
        </>
      ) : (
        <>
          <p className="muted small">Everyone online sees a banner and a marker on their map.</p>
          <div className="row">
            {[10, 30, 60].map((m) => <button key={m} className="small" onClick={() => start(m)}>Start {m} min</button>)}
          </div>
        </>
      )}
      <label className="row" style={{ gap: 10, marginTop: 16 }}>
        <input type="checkbox" checked={cfg.kidParties !== false} style={{ width: 24, height: 24 }}
          onChange={(e) => { const kidParties = e.target.checked; setCfg({ ...cfg, kidParties }); saveConfig({ kidParties }); }} />
        Kids can start parties (10 min, 10 tickets, one per kid per day, 1 hour rest between parties)
      </label>
    </div>
  );
}

function SuggestionRow({ s }) {
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const type = SUGGESTION_TYPES.find((t) => t.id === s.type);
  const reply = async (text) => {
    setBusy(true);
    setErr('');
    try { await replySuggestion(s.id, text); setCustom(''); } catch (e) { setErr(authMessage(e)); } finally { setBusy(false); }
  };
  return (
    <div style={{ padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,.1)', opacity: s.status === 'done' && s.reply ? 0.75 : 1 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b>{type?.icon} {s.nickname} <span className="muted small">· {type?.name} · {new Date(s.createdAt).toLocaleString()}</span></b>
        <span className="row" style={{ gap: 6 }}>
          {['new', 'read', 'done'].map((st) => (
            <button key={st} className={`small ${s.status === st ? '' : 'secondary'}`} onClick={() => setSuggestionStatus(s.id, st)}>
              {st === 'new' ? 'New' : st === 'read' ? 'Read' : 'Done'}
            </button>
          ))}
        </span>
      </div>
      <p style={{ margin: '6px 0', whiteSpace: 'pre-wrap' }}>{s.text}</p>
      {s.reply ? <p className="muted small" style={{ margin: 0 }}>You replied: “{s.reply}”</p> : (
        <div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {PRESET_REPLIES.map((r) => <button key={r} className="small secondary" disabled={busy} onClick={() => reply(r)}>{r}</button>)}
          </div>
          <div className="row" style={{ gap: 6, marginTop: 6 }}>
            <input value={custom} maxLength={REPLY_MAX_LEN} placeholder="Or write your own reply" onChange={(e) => setCustom(e.target.value)} style={{ flex: 1 }} />
            <button className="small" disabled={busy || !custom.trim()} onClick={() => reply(custom)}>Reply</button>
          </div>
          {err && <p className="error small">{err}</p>}
        </div>
      )}
    </div>
  );
}

function Suggestions() {
  const [rows, setRows] = useState([]);
  const [type, setType] = useState('all');
  const [hideDone, setHideDone] = useState(true);
  useEffect(() => watchSuggestions(setRows), []);
  const fresh = rows.filter((s) => s.status === 'new').length;
  const shown = rows.filter((s) => (type === 'all' || s.type === type) && (!hideDone || s.status !== 'done'));
  return (
    <div className="panel">
      <h2>Suggestion Box {fresh > 0 && <span className="pill" style={{ background: 'var(--gum)' }}>{fresh} new</span>}</h2>
      <p className="muted small">Replies show up in the kid's house mailbox.</p>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <button className={`small ${type === 'all' ? '' : 'secondary'}`} onClick={() => setType('all')}>All</button>
        {SUGGESTION_TYPES.map((t) => <button key={t.id} className={`small ${type === t.id ? '' : 'secondary'}`} onClick={() => setType(t.id)}>{t.icon} {t.name}</button>)}
        <label className="row small" style={{ gap: 6, marginLeft: 8 }}><input type="checkbox" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} /> Hide done</label>
      </div>
      {shown.length === 0 && <p className="muted">Nothing here.</p>}
      {shown.map((s) => <SuggestionRow key={s.id} s={s} />)}
    </div>
  );
}

function Reports() {
  const [rows, setRows] = useState([]);
  useEffect(() => { listReports().then(setRows); }, []);
  return (
    <div className="panel">
      <h2>Reports</h2>
      {rows.length === 0 ? <p className="muted">No reports.</p> : (
        <ul>{rows.map((r) => <li key={r.id}>{r.fromKid} reported {r.aboutKid}: {r.reason}</li>)}</ul>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [session, setSession] = useState(undefined);
  const [msg, setMsg] = useState('');
  useEffect(() => { finishParentLink().catch((e) => setMsg(authMessage(e))); }, []);
  useEffect(() => watchSession(setSession), []);

  if (session === undefined) return <div className="admin-screen"><div className="panel">Loading…</div></div>;
  if (!session?.email) {
    return (
      <div className="admin-screen">
        <SignInPanel title="Admin sign-in" returnPath="/admin" />
        {msg && <div className="panel error">{msg}</div>}
      </div>
    );
  }
  if (!session.isAdmin) {
    return (
      <div className="admin-screen">
        <div className="panel">
          <h2>Finish admin setup</h2>
          <p>Signed in as {session.email}. If this is the admin email, tap below.</p>
          <button onClick={async () => { try { await claimAdmin(); await refreshClaims(); } catch (e) { setMsg(authMessage(e)); } }}>Make me admin</button>
          {msg && <p className="error">{msg}</p>}
        </div>
      </div>
    );
  }
  return (
    <div className="admin-screen">
      <div className="panel"><h1 style={{ fontSize: 40 }}>Admin dashboard</h1></div>
      <Requests />
      <Suggestions />
      <WorldTheme />
      <EventsPanel />
      <DanceParty />
      <Players />
      <Reports />
      <Settings />
    </div>
  );
}
