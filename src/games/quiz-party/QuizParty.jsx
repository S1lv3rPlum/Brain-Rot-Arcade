import { useEffect, useState } from 'react';
import { QUESTIONS } from './questions.js';
import { ANSWER_MS } from './engine.js';
import { isMuted, sfx } from '../../lib/sound.js';

const COLORS = ['#ff5c8a', '#3d6bff', '#2fbf71', '#ff9f43'];

// Read the question out loud for kids still learning to read.
function speak(text) {
  try {
    if (isMuted() || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  } catch { /* speech not available */ }
}

export default function QuizPartyView({ state, room, me, players, send }) {
  const q = QUESTIONS[state.order[state.i]];
  const [now, setNow] = useState(Date.now());
  const mine = room.inputs?.[me];
  const picked = mine && mine.game === state.game && mine.i === state.i ? mine.choice : null;

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (state.phase === 'question') speak(`${q.q} ${q.choices.join(', ')}`);
  }, [state.phase, state.i, q]);

  const name = (id) => players.find((p) => p.id === id)?.name || 'Friend';
  const ranked = Object.entries(state.scores).sort((a, b) => b[1] - a[1]);
  const left = Math.max(0, state.until - now);
  const waiting = state.phase === 'question' && now < state.askedAt;

  return (
    <div style={{ width: 'min(640px, 100%)', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="pill">Question {state.i + 1} of {state.order.length}</span>
        <button className="ghost small" onClick={() => speak(`${q.q} ${q.choices.join(', ')}`)}>Read it again</button>
      </div>
      {state.phase !== 'done' && (
        <>
          <h2 style={{ fontSize: 28 }}>{waiting ? 'Get ready…' : q.q}</h2>
          {state.phase === 'question' && !waiting && (
            <div style={{ height: 8, borderRadius: 4, background: 'rgba(255,255,255,.15)' }}>
              <div style={{ height: '100%', width: `${(left / ANSWER_MS) * 100}%`, background: 'var(--nugget)', borderRadius: 4 }} />
            </div>
          )}
          <div className="grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
            {q.choices.map((c, i) => {
              const reveal = state.phase === 'reveal';
              const right = reveal && i === q.answer;
              const who = reveal ? Object.entries(state.picks || {}).filter(([, v]) => v === i).map(([id]) => name(id)) : [];
              return (
                <button key={c} disabled={waiting || state.phase !== 'question' || picked != null}
                  onClick={() => { sfx.tap(); send({ i: state.i, choice: i }); }}
                  style={{ minHeight: 84, background: COLORS[i], color: '#fff', boxShadow: '0 6px 0 rgba(0,0,0,.3)', fontSize: 22,
                    opacity: reveal && !right ? 0.45 : picked != null && picked !== i ? 0.6 : 1, outline: right ? '4px solid #fff' : picked === i ? '4px solid #1b0b3a' : 'none' }}>
                  {c}
                  {who.length > 0 && <div className="small" style={{ fontFamily: 'Nunito' }}>{who.join(', ')}</div>}
                </button>
              );
            })}
          </div>
          {picked != null && state.phase === 'question' && <p className="muted">Locked in! Waiting for everyone…</p>}
        </>
      )}
      <div className="panel" style={{ width: '100%' }}>
        <h3>{state.phase === 'done' ? 'Final scores' : 'Scores'}</h3>
        <ol>{ranked.map(([id, s]) => <li key={id}>{name(id)}{id === me ? ' (you)' : ''}: {s}{state.winners?.includes(id) ? ' 👑' : ''}</li>)}</ol>
      </div>
    </div>
  );
}
