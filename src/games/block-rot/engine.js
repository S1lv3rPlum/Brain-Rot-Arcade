// Block Rot: stack falling meme blocks; full lines explode with a "W".
export const COLS = 10;
export const ROWS = 18;

// Seven shapes, as lists of [x, y] cells. Each has its own meme face.
export const SHAPES = [
  { id: 'I', cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  { id: 'O', cells: [[1, 0], [2, 0], [1, 1], [2, 1]] },
  { id: 'T', cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  { id: 'S', cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  { id: 'Z', cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  { id: 'J', cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  { id: 'L', cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
];
export const LINE_POINTS = [0, 100, 300, 500, 800];

const rotateCells = (cells) => {
  // rotate clockwise inside the shape's box
  const size = Math.max(...cells.flat()) + 1;
  return cells.map(([x, y]) => [size - 1 - y, x]);
};

function bag(rnd) {
  const ids = SHAPES.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids;
}

// Stages (by lines): new screen colors, then rising junk rows to deal with.
export const STAGES = [
  { at: 0, name: 'Classic', pal: ['#e0f8d0', '#88c070', '#346856', '#081820'] },
  { at: 8, name: 'Pocket', note: 'Faster drops!', pal: ['#e8e8e0', '#a8a8a0', '#585850', '#181810'] },
  { at: 18, name: 'Bubblegum', note: 'Even faster!', pal: ['#ffe0f0', '#ff9ad0', '#b04a8a', '#2a0a20'] },
  { at: 30, name: 'Rising Rot', note: 'Junk rows push up from below!', pal: ['#d8f0ff', '#7ab8e0', '#2a5a8a', '#081828'], junk: 8 },
  { at: 45, name: 'Golden Rot', note: 'Junk rises faster!', pal: ['#fff6c0', '#ffd23d', '#a07a00', '#2a1a00'], junk: 6 },
];
export const stageFor = (lines) => { let i = 0; STAGES.forEach((st, k) => { if (lines >= st.at) i = k; }); return i; };

// Push a junk row (with one gap) up from the bottom.
export function addJunk(g) {
  if (g.board[0].some(Boolean)) { g.over = true; return; }
  const gap = Math.floor(g.rnd() * COLS);
  g.board = [...g.board.slice(1), Array.from({ length: COLS }, (_, i) => (i === gap ? null : 8))];
  if (g.piece && !fits(g, g.piece.cells, g.piece.x, g.piece.y)) g.piece.y -= 1;
}

export function newGame(rnd = Math.random) {
  const g = { board: Array.from({ length: ROWS }, () => Array(COLS).fill(null)), score: 0, lines: 0, level: 1, t: 0, fall: 0, over: false, rnd, queue: [], soft: false, flash: [], wPop: 0, stage: 0, stageT: 0, pieces: 0 };
  spawn(g);
  return g;
}

function nextShape(g) {
  if (g.queue.length < 2) g.queue.push(...bag(g.rnd));
  return g.queue.shift();
}

function spawn(g) {
  const s = g.next ?? nextShape(g);
  g.next = nextShape(g);
  g.piece = { shape: s, cells: SHAPES[s].cells.map((c) => [...c]), x: 3, y: 0 };
  if (!fits(g, g.piece.cells, g.piece.x, g.piece.y)) g.over = true;
}

export function fits(g, cells, px, py) {
  return cells.every(([cx, cy]) => {
    const x = px + cx;
    const y = py + cy;
    return x >= 0 && x < COLS && y < ROWS && (y < 0 || !g.board[y][x]);
  });
}

export function move(g, dx) {
  if (g.over) return false;
  if (fits(g, g.piece.cells, g.piece.x + dx, g.piece.y)) { g.piece.x += dx; return true; }
  return false;
}

export function rotate(g) {
  if (g.over || SHAPES[g.piece.shape].id === 'O') return false;
  const cells = rotateCells(g.piece.cells);
  // try in place, then nudge left/right ("wall kick")
  for (const dx of [0, -1, 1, -2, 2]) {
    if (fits(g, cells, g.piece.x + dx, g.piece.y)) { g.piece.cells = cells; g.piece.x += dx; return true; }
  }
  return false;
}

export function ghostY(g) {
  let y = g.piece.y;
  while (fits(g, g.piece.cells, g.piece.x, y + 1)) y++;
  return y;
}

function lock(g, ev) {
  for (const [cx, cy] of g.piece.cells) {
    const y = g.piece.y + cy;
    if (y >= 0) g.board[y][g.piece.x + cx] = g.piece.shape + 1;
  }
  const full = [];
  g.board.forEach((row, y) => { if (row.every(Boolean)) full.push(y); });
  if (full.length) {
    g.board = [...Array.from({ length: full.length }, () => Array(COLS).fill(null)), ...g.board.filter((_, y) => !full.includes(y))];
    g.lines += full.length;
    g.score += LINE_POINTS[full.length] * g.level;
    g.level = 1 + Math.floor(g.lines / 10);
    const si = stageFor(g.lines);
    if (si > g.stage) { g.stage = si; g.stageT = 2.6; ev.push('win'); }
    g.flash = full;
    g.wPop = 1;
    ev.push('line');
  } else {
    ev.push('tap');
  }
  // Rising Rot: every few pieces a junk row pushes up
  g.pieces += 1;
  const junk = STAGES[g.stage].junk;
  if (junk && g.pieces % junk === 0) addJunk(g);
  if (!g.over) spawn(g);
  if (g.over) ev.push('bonk');
}

export function hardDrop(g) {
  if (g.over) return [];
  const y = ghostY(g);
  g.score += (y - g.piece.y) * 2;
  g.piece.y = y;
  const ev = [];
  lock(g, ev);
  return ev;
}

export const fallEvery = (g) => Math.max(0.08, 0.8 - (g.level - 1) * 0.07);

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.wPop = Math.max(0, g.wPop - dt * 1.5);
  g.stageT = Math.max(0, g.stageT - dt);
  g.fall += dt;
  const every = g.soft ? 0.04 : fallEvery(g);
  while (g.fall >= every && !g.over) {
    g.fall -= every;
    if (fits(g, g.piece.cells, g.piece.x, g.piece.y + 1)) {
      g.piece.y += 1;
      if (g.soft) g.score += 1;
    } else {
      lock(g, ev);
      break;
    }
  }
  return ev;
}
