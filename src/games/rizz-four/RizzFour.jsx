import { COLS, ROWS, dropRow } from './engine.js';
import { sfx } from '../../lib/sound.js';

const DISC = ['#ff5c8a', '#ffcc33'];

export default function RizzFourView({ state, me, players, send }) {
  const name = (id) => players.find((p) => p.id === id)?.name || 'Friend';
  const mySeat = state.seats.indexOf(me);
  const myTurn = state.phase === 'play' && mySeat === state.turn;
  let banner;
  if (state.phase === 'done') banner = state.winner ? `${name(state.winner)} got four in a row!` : "It's a tie!";
  else banner = myTurn ? 'Your turn! Tap a column.' : `${name(state.seats[state.turn])}'s turn`;

  const drop = (col) => {
    if (!myTurn || dropRow(state.board, col) < 0) return;
    sfx.tap();
    send({ col, move: state.moves });
  };

  return (
    <div style={{ width: 'min(520px, 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div className="row" style={{ justifyContent: 'center' }}>
        {state.seats.map((id, i) => (
          <span key={id} className="pill" style={{ outline: state.turn === i && state.phase === 'play' ? '3px solid #fff' : 'none' }}>
            <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 7, background: DISC[i], marginRight: 6 }} />{name(id)}
          </span>
        ))}
      </div>
      <p className="title" style={{ fontSize: 22 }} role="status">{banner}</p>
      <div role="grid" aria-label="Board" style={{ display: 'grid', gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, gap: 6, background: '#2f4bff', padding: 10, borderRadius: 18, width: '100%' }}>
        {Array.from({ length: ROWS * COLS }, (_, i) => {
          const v = state.board[i];
          const col = i % COLS;
          const win = state.line?.includes(i);
          return (
            <button key={i} aria-label={`Column ${col + 1}`} onClick={() => drop(col)}
              style={{ aspectRatio: '1', minHeight: 0, padding: 0, borderRadius: '50%', boxShadow: win ? '0 0 0 4px #fff' : 'inset 0 4px 0 rgba(0,0,0,.25)',
                background: v ? DISC[v - 1] : '#1b0b3a', cursor: myTurn ? 'pointer' : 'default',
                transform: state.lastMove === i ? 'scale(1.06)' : 'none' }} />
          );
        })}
      </div>
    </div>
  );
}
