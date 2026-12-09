// Daily Rot (2021 daily word puzzle style): clean tiles that flip to green
// and yellow, a big on-screen keyboard, a category clue for little kids.
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sound.js';
import { load, save } from '../../lib/storage.js';
import {
  LEN, TRIES, HINT_COST, CATEGORIES, newGame, current, type, submit, hint, next, keyColors, dayNumber,
} from './engine.js';
import { seeded } from '../duel/seed.js';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

// seed + onProgress: race mode (the same 3 bonus words for both kids; today's word is left alone)
export default function DailyRot({ onEnd, kidId = 'me', seed, onProgress }) {
  const race = seed != null;
  const day = dayNumber();
  const key = `bra.dailyRot.${kidId}`;
  const game = useRef(null);
  if (!game.current) game.current = newGame(race ? { day, playedDaily: true, rnd: seeded(seed) } : { day, playedDaily: load(key, 0) === day });
  const g = game.current;
  const [, force] = useState(0);
  const [shake, setShake] = useState(false);
  const ended = useRef(false);
  const redraw = () => force((n) => n + 1);

  const press = (ch) => {
    if (ch === 'ENTER') {
      const r = submit(g);
      if (race && r !== 'short') onProgress?.(g.score, { done: g.results.length, of: g.picks.length, guesses: g.rows.length });
      if (r === 'short') { setShake(true); setTimeout(() => setShake(false), 400); sfx.bonk(); } else if (r === 'solved') { sfx.win(); if (g.results.at(-1).daily) save(key, day); } else if (r === 'missed') { sfx.bonk(); if (g.results.at(-1).daily) save(key, day); } else sfx.tap();
    } else { type(g, ch); sfx.tap(); }
    redraw();
  };
  const live = useRef(press);
  live.current = press;
  useEffect(() => {
    const k = (e) => {
      if (e.metaKey || e.ctrlKey) return;
      if (e.key === 'Enter') { e.preventDefault(); live.current('ENTER'); } else if (e.key === 'Backspace') live.current('BACK');
      else if (/^[a-z]$/i.test(e.key)) live.current(e.key.toUpperCase());
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  if (g.phase === 'done' && race) { if (!ended.current) { ended.current = true; setTimeout(() => onEnd(g.score), 0); } return <div className="screen drot"><h2>Done! 🧠</h2></div>; }
  if (g.phase === 'done') {
    return (
      <div className="screen drot">
        <h1 style={{ margin: 0 }}>Daily Rot done! 🧠</h1>
        <div className="drot-sum">
          {g.results.map((r) => (
            <div key={r.word} className="drot-sumrow">
              <b>{r.word}</b>
              <span>{r.daily ? '📅 Today\'s word' : '⭐ Bonus'}</span>
              <span>{r.solved ? `${r.tries}/${TRIES} · +${r.pts}` : 'Missed'}</span>
            </div>
          ))}
        </div>
        <p>{g.results[0]?.daily ? 'Come back tomorrow for a new daily word!' : 'You already did today\'s word, so these were all bonus words.'}</p>
        <button onClick={() => { if (!ended.current) { ended.current = true; onEnd(g.score); } }}>See your score</button>
      </div>
    );
  }

  const word = current(g);
  const colors = keyColors(g.rows);
  const isDaily = g.dailyFirst && g.n === 0;
  const rows = [];
  for (let r = 0; r < TRIES; r++) {
    const done = g.rows[r];
    const typing = r === g.rows.length && g.phase === 'guess';
    rows.push(
      <div key={r} className={`drot-row ${typing && shake ? 'shake' : ''}`}>
        {Array.from({ length: LEN }, (_, i) => {
          const ch = done ? done.guess[i] : typing ? g.typing[i] || '' : '';
          const hinted = typing && !ch && g.hints.includes(i);
          return (
            <div key={i} className={`drot-tile ${done ? `flip ${done.marks[i]}` : ch ? 'filled' : ''} ${hinted ? 'hinted' : ''}`} style={done ? { animationDelay: `${i * 0.12}s` } : undefined}>
              {ch || (hinted ? word.w[i] : '')}
            </div>
          );
        })}
      </div>,
    );
  }

  return (
    <div className="screen top drot">
      <div className="drot-head">
        <span className="pill">{isDaily ? '📅 Today\'s word' : '⭐ Bonus word'} · {g.n + 1}/{g.picks.length}</span>
        <span className="pill">Score {g.score}</span>
      </div>
      <div className="drot-clue">Clue: <b>{CATEGORIES[word.cat]}</b></div>
      <div className="drot-board" aria-label="Guesses">{rows}</div>
      {g.msg && <div className="drot-msg">{g.msg}</div>}
      {g.phase === 'guess' && (
        <button className="ghost small" disabled={g.hints.length >= 2} onClick={() => { if (hint(g) >= 0) { sfx.point(); redraw(); } }}>
          💡 Hint ({g.hints.length >= 2 ? 'all used' : `-${HINT_COST} points`})
        </button>
      )}
      {(g.phase === 'solved' || g.phase === 'missed') && (
        <div className="panel drot-result">
          <b>{g.phase === 'solved' ? ['GENIUS! 🤯', 'Big brain! 🧠', 'W! 🔥', 'Nice! 😎', 'Got it! 👍', 'Phew! 😅'][g.rows.length - 1] : 'So close!'}</b>
          <span>The word was <b>{word.w}</b>{g.phase === 'solved' ? ` · +${g.results.at(-1).pts}` : ''}</span>
          <button onClick={() => { next(g); sfx.tap(); redraw(); }}>{g.n + 1 >= g.picks.length ? 'Finish' : 'Next word ▶'}</button>
        </div>
      )}
      <div className="drot-keys">
        {ROWS.map((row, ri) => (
          <div key={row} className="drot-krow">
            {ri === 2 && <button className="drot-key wide" onClick={() => press('ENTER')}>ENTER</button>}
            {row.split('').map((ch) => (
              <button key={ch} className={`drot-key ${colors[ch] || ''}`} onClick={() => press(ch)}>{ch}</button>
            ))}
            {ri === 2 && <button className="drot-key wide" aria-label="Delete" onClick={() => press('BACK')}>⌫</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
