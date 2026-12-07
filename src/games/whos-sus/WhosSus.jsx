import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sound.js';
import {
  ROOMS, HALLS, STATIONS, BUTTON, CHAT, MAP_W, MAP_H, TAG_RANGE, REPORT_RANGE, USE_RANGE,
  walkable, roomAt, taskTotal, tasksDone,
} from './engine.js';

const VIEW_W = 420;
const VIEW_H = 520;
const SPEED = 170;
const TASK_MS = 2000;
const VISION = 190;
const SUS_VISION = 260;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// A round buddy with big eyes and a little sprout on top.
function drawBuddy(c, x, y, color, name, { ghost = false, me = false } = {}) {
  c.save();
  c.globalAlpha = ghost ? 0.45 : 1;
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.beginPath(); c.ellipse(x, y + 16, 14, 5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = color;
  c.strokeStyle = '#1b1430'; c.lineWidth = 3;
  c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.fill(); c.stroke();
  c.strokeStyle = '#3a8a3a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, y - 16); c.lineTo(x + 2, y - 24); c.stroke();
  c.fillStyle = '#5bd15b';
  c.beginPath(); c.ellipse(x + 6, y - 25, 6, 3, -0.4, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(x - 6, y - 3, 5, 0, Math.PI * 2); c.arc(x + 6, y - 3, 5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1b1430';
  c.beginPath(); c.arc(x - 5, y - 2, 2.4, 0, Math.PI * 2); c.arc(x + 7, y - 2, 2.4, 0, Math.PI * 2); c.fill();
  c.font = 'bold 12px system-ui'; c.textAlign = 'center';
  c.fillStyle = me ? '#ffe066' : '#fff';
  c.fillText(name, x, y - 32);
  c.restore();
}

// A "ghost spot": a sleepy puddle with the player's color and Zzz.
function drawSpot(c, x, y, color) {
  c.fillStyle = color;
  c.globalAlpha = 0.8;
  c.beginPath(); c.ellipse(x, y + 8, 20, 8, 0, 0, Math.PI * 2); c.fill();
  c.globalAlpha = 1;
  c.fillStyle = '#fff'; c.font = 'bold 14px system-ui'; c.textAlign = 'center';
  c.fillText('Zzz', x + 14, y - 8);
}

export default function WhosSusView({ state, room, me, players, send, inGame }) {
  const canvas = useRef(null);
  const local = useRef({ x: 400, y: 510, keys: {}, drag: null, using: null, useStart: 0, done: [], counters: {} });
  const [near, setNear] = useState({});
  const [progress, setProgress] = useState(0);
  const stateRef = useRef(state);
  stateRef.current = state;
  const roomRef = useRef(room);
  roomRef.current = room;

  const amSus = state.sus.includes(me);
  const alive = !!state.alive[me];
  const person = (id) => players.find((p) => p.id === id) || { id, name: 'Friend', color: '#999' };
  const myTasks = state.tasks[me] || [];
  const doneMine = state.done[me] || [];

  // Send my whole input (position, counters, finished tasks).
  const push = (extra = {}) => {
    const L = local.current;
    send({ x: Math.round(L.x), y: Math.round(L.y), tasksDone: L.done, ...L.counters, ...extra });
  };
  const bump = (key, extra = {}) => {
    const L = local.current;
    L.counters[`${key}N`] = (L.counters[`${key}N`] || 0) + 1;
    push(extra);
  };

  // New game: reset; back to work: start at the table.
  useEffect(() => {
    const L = local.current;
    L.done = []; L.counters = {};
  }, [state.game]);
  useEffect(() => {
    if (state.phase === 'play') {
      const s = state.spawn[me];
      if (s) { local.current.x = s.x; local.current.y = s.y; }
      push();
    }
    if (state.phase === 'discuss') sfx.alarm();
    if (state.phase === 'roles') sfx.win();
    // Only on phase changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase, state.round, state.game]);

  // Keyboard
  useEffect(() => {
    const down = (e) => { local.current.keys[e.key.toLowerCase()] = true; };
    const up = (e) => { local.current.keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  // Game loop: move, check what's near, draw.
  useEffect(() => {
    let raf; let last = performance.now(); let lastSend = 0; let lastNear = '';
    const loop = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const s = stateRef.current; const r = roomRef.current; const L = local.current;
      const playing = s.phase === 'play' && inGame;
      if (playing) {
        let dx = 0; let dy = 0; const k = L.keys;
        if (k.arrowleft || k.a) dx -= 1; if (k.arrowright || k.d) dx += 1;
        if (k.arrowup || k.w) dy -= 1; if (k.arrowdown || k.s) dy += 1;
        if (L.drag) { dx = L.drag.dx; dy = L.drag.dy; }
        const len = Math.hypot(dx, dy);
        if (len > 0.15 && !L.using) {
          const sp = (SPEED * dt) / Math.max(1, len);
          const nx = L.x + dx * sp; const ny = L.y + dy * sp;
          if (walkable(nx, L.y)) L.x = nx;
          if (walkable(L.x, ny)) L.y = ny;
        }
        if (t - lastSend > 150) { lastSend = t; push(); }
        // hold-to-do a task
        if (L.using) {
          const p = Math.min(1, (t - L.useStart) / TASK_MS);
          setProgress(p);
          const st = STATIONS.find((x) => x.id === L.using);
          if (!st || dist(L, st) > USE_RANGE + 10) { L.using = null; setProgress(0); }
          else if (p >= 1) {
            if (!L.done.includes(L.using)) L.done = [...L.done, L.using];
            L.using = null; setProgress(0); sfx.point(); push();
          }
        }
      }
      // what can I do right here?
      const pos = (id) => (id === me ? L : (r.inputs?.[id]?.game === s.game && Number.isFinite(r.inputs[id].x) ? r.inputs[id] : s.spawn[id]));
      const nextNear = {};
      if (playing) {
        const station = STATIONS.find((st) => (s.tasks[me] || []).includes(st.id) && !L.done.includes(st.id) && !(s.done[me] || []).includes(st.id) && dist(L, st) <= USE_RANGE);
        if (station && !s.sus.includes(me)) nextNear.task = station.id;
        if (s.alive[me]) {
          if (dist(L, BUTTON) <= USE_RANGE && !s.buttonUsed?.[me]) nextNear.button = true;
          if (s.ghosts.some((g) => !g.found && dist(L, g) <= REPORT_RANGE)) nextNear.report = true;
          if (s.sus.includes(me)) {
            const target = s.in.find((id) => id !== me && s.alive[id] && !s.sus.includes(id) && dist(L, pos(id)) <= TAG_RANGE);
            if (target) nextNear.tag = target;
            nextNear.cool = Math.max(0, Math.ceil(((s.cooldown?.[me] || 0) - Date.now()) / 1000));
          }
        }
      }
      const key = JSON.stringify(nextNear);
      if (key !== lastNear) { lastNear = key; setNear(nextNear); }
      draw(s, r, L, pos);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // The loop reads live state from refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inGame, me]);

  function draw(s, r, L, pos) {
    const cv = canvas.current; if (!cv) return;
    const c = cv.getContext('2d');
    const cx = Math.max(VIEW_W / 2, Math.min(MAP_W - VIEW_W / 2, L.x));
    const cy = Math.max(VIEW_H / 2, Math.min(MAP_H - VIEW_H / 2, L.y));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#120c22'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.translate(VIEW_W / 2 - cx, VIEW_H / 2 - cy);
    // floors
    for (const h of HALLS) { c.fillStyle = '#4b4566'; c.fillRect(h.x, h.y, h.w, h.h); }
    ROOMS.forEach((rm, i) => {
      c.fillStyle = ['#7a5040', '#8a3a3a', '#5a6a8a', '#7fb4d8', '#4a5a4a', '#8a7a3a'][i];
      c.fillRect(rm.x, rm.y, rm.w, rm.h);
      c.strokeStyle = '#1b1430'; c.lineWidth = 4; c.strokeRect(rm.x, rm.y, rm.w, rm.h);
      c.fillStyle = 'rgba(255,255,255,0.75)'; c.font = 'bold 14px system-ui'; c.textAlign = 'left';
      c.fillText(rm.name, rm.x + 8, rm.y + 20);
    });
    // cafeteria table and big button
    c.fillStyle = '#d8c8a8'; c.beginPath(); c.arc(BUTTON.x, BUTTON.y, 44, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#d7261e'; c.beginPath(); c.arc(BUTTON.x, BUTTON.y, 16, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
    // task stations (mine glow)
    for (const st of STATIONS) {
      const mine = (s.tasks[me] || []).includes(st.id) && !s.sus.includes(me);
      const finished = L.done.includes(st.id) || (s.done[me] || []).includes(st.id);
      c.fillStyle = mine && !finished ? '#ffe066' : '#9a92b8';
      c.fillRect(st.x - 14, st.y - 14, 28, 28);
      c.strokeStyle = '#1b1430'; c.lineWidth = 2; c.strokeRect(st.x - 14, st.y - 14, 28, 28);
      if (mine && !finished) { c.fillStyle = '#1b1430'; c.font = 'bold 16px system-ui'; c.textAlign = 'center'; c.fillText('!', st.x, st.y + 6); }
    }
    // ghost spots
    for (const g of s.ghosts) if (!g.found) drawSpot(c, g.x, g.y, person(g.id).color);
    // players
    const sight = s.sus.includes(me) ? SUS_VISION : VISION;
    for (const id of s.in) {
      if (id === me) continue;
      const p = pos(id); if (!p) continue;
      const isGhost = !s.alive[id];
      if (isGhost && s.alive[me]) continue; // only ghosts see ghosts
      if (dist(L, p) > sight && s.alive[me]) continue;
      drawBuddy(c, p.x, p.y, person(id).color, person(id).name, { ghost: isGhost });
    }
    drawBuddy(c, L.x, L.y, person(me).color, person(me).name, { ghost: !s.alive[me], me: true });
    // lights: dark outside your vision (ghosts see everything)
    if (s.alive[me]) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      const sx = VIEW_W / 2 - cx + L.x; const sy = VIEW_H / 2 - cy + L.y;
      const g = c.createRadialGradient(sx, sy, sight * 0.6, sx, sy, sight);
      g.addColorStop(0, 'rgba(8,4,20,0)'); g.addColorStop(1, 'rgba(8,4,20,0.82)');
      c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  // touch joystick: drag anywhere on the map
  const onDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    local.current.drag = { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
  };
  const onMove = (e) => {
    const d = local.current.drag; if (!d) return;
    const dx = e.clientX - d.x0; const dy = e.clientY - d.y0; const len = Math.hypot(dx, dy);
    d.dx = len < 8 ? 0 : dx / Math.max(len, 40); d.dy = len < 8 ? 0 : dy / Math.max(len, 40);
  };
  const onUp = () => { local.current.drag = null; };

  const startUse = () => {
    if (near.task) { local.current.using = near.task; local.current.useStart = performance.now(); sfx.tap(); }
    else if (near.button) { bump('call'); }
  };
  const stopUse = () => { if (local.current.using) { local.current.using = null; setProgress(0); } };

  const total = taskTotal(state);
  const bar = total ? tasksDone(state) / total : 0;
  const alivePlayers = state.in.filter((id) => state.alive[id]);

  // ---- screens ----
  if (state.phase === 'roles') {
    return (
      <div className="panel" style={{ textAlign: 'center', width: 'min(520px, 100%)' }}>
        {amSus ? (
          <>
            <h1 style={{ color: 'var(--gum)' }}>You are SUS!</h1>
            <p>Sneak up and TAG workers to make them ghosts. Don't get caught! {state.sus.length > 1 ? `Your Sus buddy: ${state.sus.filter((id) => id !== me).map((id) => person(id).name).join(', ')}.` : ''}</p>
          </>
        ) : (
          <>
            <h1 style={{ color: 'var(--mint)' }}>You are a Worker</h1>
            <p>Finish your tasks around the Fanum Fry Factory. There {state.sus.length > 1 ? `are ${state.sus.length} Sus` : 'is 1 Sus'} among us. Report ghosts and vote them out!</p>
          </>
        )}
      </div>
    );
  }

  if (state.phase === 'discuss' || state.phase === 'vote') {
    const myVote = state.votes[me];
    const canTalk = alive && inGame;
    return (
      <div style={{ width: 'min(620px, 100%)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="panel">
          <h2 style={{ margin: 0 }}>{state.phase === 'discuss' ? 'Meeting! Talk it out' : 'Vote!'}</h2>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            {person(state.by).name} {state.reason === 'report' ? 'found a ghost spot!' : 'pressed the big button.'}
            {' '}{Math.max(0, Math.ceil((state.until - Date.now()) / 1000))}s left
          </p>
        </div>
        <div className="panel" style={{ maxHeight: 180, overflowY: 'auto' }} aria-live="polite">
          {state.chat.length === 0 && <p className="muted small">Tap a message to say it.</p>}
          {state.chat.map((m, i) => (
            <div key={i} className="row" style={{ gap: 8, padding: '3px 0' }}>
              <span className="kid-dot" style={{ width: 18, height: 18, background: person(m.id).color }} />
              <b>{person(m.id).name}:</b> {CHAT[m.msg]}
            </div>
          ))}
        </div>
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>Players</h3>
          {state.in.map((id) => {
            const votes = Object.values(state.votes).filter((v) => v === id).length;
            return (
              <div key={id} className="row" style={{ justifyContent: 'space-between', padding: '4px 0', opacity: state.alive[id] ? 1 : 0.45 }}>
                <span className="row" style={{ gap: 8 }}>
                  <span className="kid-dot" style={{ width: 24, height: 24, background: person(id).color }} />
                  {person(id).name}{id === me ? ' (you)' : ''}{state.alive[id] ? '' : ' 👻'}
                  {state.votes[id] ? ' ✅' : ''}
                </span>
                {state.phase === 'vote' && canTalk && state.alive[id] && id !== me && !myVote && (
                  <button className="small" onClick={() => bump('vote', { vote: id })}>Vote</button>
                )}
                {state.phase === 'vote' && votes > 0 && myVote && <span className="pill small">{votes}</span>}
              </div>
            );
          })}
          {state.phase === 'vote' && canTalk && !myVote && (
            <button className="ghost" style={{ width: '100%', marginTop: 8 }} onClick={() => bump('vote', { vote: 'skip' })}>Skip vote</button>
          )}
          {myVote && <p className="muted small">You voted. Waiting for the others…</p>}
          {!alive && <p className="muted small">Ghosts can watch but can't talk or vote.</p>}
        </div>
        {canTalk && (
          <div className="sus-chat">
            {CHAT.map((msg, i) => <button key={msg} className="ghost" onClick={() => bump('chat', { chat: i })}>{msg}</button>)}
          </div>
        )}
      </div>
    );
  }

  if (state.phase === 'eject') {
    const e = state.ejected || {};
    return (
      <div className="panel" style={{ textAlign: 'center', width: 'min(520px, 100%)' }}>
        {e.id ? (
          <>
            <h2>{person(e.id).name} was voted out…</h2>
            <h1 style={{ color: e.wasSus ? 'var(--mint)' : 'var(--gum)' }}>{e.wasSus ? 'and they WERE Sus!' : 'and they were NOT Sus.'}</h1>
          </>
        ) : <h2>Nobody was voted out.</h2>}
        <p className="muted">{state.sus.filter((id) => state.alive[id]).length} Sus left.</p>
      </div>
    );
  }

  if (state.phase === 'done') {
    return (
      <div className="panel" style={{ textAlign: 'center', width: 'min(520px, 100%)' }}>
        <h1 style={{ color: state.winSide === 'sus' ? 'var(--gum)' : 'var(--mint)' }}>{state.winSide === 'sus' ? 'The Sus win!' : 'The Workers win!'}</h1>
        <p>The Sus {state.sus.length > 1 ? 'were' : 'was'}: <b>{state.sus.map((id) => person(id).name).join(' and ')}</b></p>
      </div>
    );
  }

  // play
  return (
    <div style={{ width: 'min(520px, 100%)', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <span className="pill small">{amSus ? '😈 Sus' : '🔧 Worker'}{alive ? '' : ' · 👻 ghost'}</span>
        <span className="pill small">{roomAt(local.current.x, local.current.y)}</span>
      </div>
      <div aria-label="Task progress" style={{ height: 12, borderRadius: 6, background: '#2a2240', overflow: 'hidden' }}>
        <div style={{ width: `${bar * 100}%`, height: '100%', background: 'var(--mint)' }} />
      </div>
      <canvas ref={canvas} width={VIEW_W} height={VIEW_H} className="sus-map"
        style={{ width: '100%', borderRadius: 14, touchAction: 'none', background: '#120c22' }}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        aria-label="Factory map. Drag to walk." />
      {progress > 0 && (
        <div style={{ height: 10, borderRadius: 5, background: '#2a2240', overflow: 'hidden' }}>
          <div style={{ width: `${progress * 100}%`, height: '100%', background: 'var(--sun, #ffe066)' }} />
        </div>
      )}
      <div className="row sus-buttons" style={{ gap: 8 }}>
        <button style={{ flex: 1 }} disabled={!near.task && !near.button}
          onPointerDown={startUse} onPointerUp={stopUse} onPointerLeave={stopUse}>
          {near.button && !near.task ? 'MEETING' : 'USE (hold)'}
        </button>
        {alive && <button style={{ flex: 1 }} disabled={!near.report} onClick={() => { sfx.alarm(); bump('report'); }}>REPORT</button>}
        {amSus && alive && (
          <button style={{ flex: 1, background: 'var(--gum)' }} disabled={!near.tag || near.cool > 0}
            onClick={() => { sfx.bonk(); bump('tag', { tag: near.tag }); }}>
            {near.cool > 0 ? `TAG ${near.cool}` : 'TAG'}
          </button>
        )}
      </div>
      {!amSus && (
        <div className="panel small" style={{ padding: 10 }}>
          <b>Your tasks</b>
          <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
            {myTasks.map((t) => {
              const st = STATIONS.find((x) => x.id === t);
              const finished = doneMine.includes(t) || local.current.done.includes(t);
              return <li key={t} style={{ textDecoration: finished ? 'line-through' : 'none', opacity: finished ? 0.6 : 1 }}>{st?.name} ({roomAt(st.x, st.y)})</li>;
            })}
          </ul>
        </div>
      )}
      {amSus && <p className="muted small">Pretend to do tasks, stay hidden, and tag workers when nobody's looking. {alivePlayers.length} players left.</p>}
    </div>
  );
}
