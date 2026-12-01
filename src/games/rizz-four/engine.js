// Rizz Four: drop discs, get four in a row. Two players take turns.
export const COLS = 7;
export const ROWS = 6;
export const meta = { min: 2, max: 2, title: 'Rizz Four' };
export const POINTS = { win: 25, draw: 15, loss: 10 };

const at = (board, c, r) => board[r * COLS + c];

// Lowest empty row in a column, or -1 if it's full.
export function dropRow(board, col) {
  for (let r = ROWS - 1; r >= 0; r--) if (!at(board, col, r)) return r;
  return -1;
}

// Returns the winning 4 cells [index...] or null.
export function findWin(board) {
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = at(board, c, r);
      if (!v) continue;
      for (const [dc, dr] of dirs) {
        const cells = [0, 1, 2, 3].map((k) => [c + dc * k, r + dr * k]);
        if (cells.every(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS && at(board, x, y) === v)) {
          return cells.map(([x, y]) => y * COLS + x);
        }
      }
    }
  }
  return null;
}

export function start(players, now = Date.now()) {
  const seats = players.slice(0, 2).map((p) => p.id);
  return { game: `rf-${now}`, phase: 'play', board: Array(COLS * ROWS).fill(0), seats, turn: 0, moves: 0, winner: null, line: null, lastMove: null };
}

// The host applies the player-to-move's newest drop.
export function hostTick(state, inputs) {
  if (state.phase !== 'play') return null;
  const mover = state.seats[state.turn];
  const input = inputs?.[mover];
  if (!input || input.game !== state.game || input.move !== state.moves || input.col == null) return null;
  const col = Number(input.col);
  const row = dropRow(state.board, col);
  if (row < 0) return null;
  const board = [...state.board];
  board[row * COLS + col] = state.turn + 1;
  const line = findWin(board);
  const full = board.every(Boolean);
  return {
    ...state,
    board,
    moves: (state.moves || 0) + 1,
    lastMove: row * COLS + col,
    line,
    winner: line ? mover : null,
    phase: line || full ? 'done' : 'play',
    turn: line || full ? state.turn : 1 - state.turn,
  };
}

export function points(state, meId) {
  if (!state.seats.includes(meId)) return 0;
  if (!state.winner) return POINTS.draw;
  return state.winner === meId ? POINTS.win : POINTS.loss;
}
