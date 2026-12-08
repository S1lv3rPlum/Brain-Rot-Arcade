// Block Blitz: drag pieces onto an 8x8 board. Fill a whole row or column
// and it blasts away. Clear lines back to back for a combo. When none of
// your three pieces fit anywhere, it's over.

export const N = 8;
export const W = 480;
export const H = 800;
export const CELL = 54;
export const BX = (W - CELL * N) / 2;
export const BY = 150;
export const TRAY_Y = 660;

const P = (rows) => rows.flatMap((r, y) => [...r].map((ch, x) => (ch === '#' ? [x, y] : null)).filter(Boolean));
// Pieces by tier: tier 0 from the start, bigger ones come in later stages.
export const PIECES = [
  { id: 'dot', tier: 0, cells: P(['#']) },
  { id: 'two', tier: 0, cells: P(['##']) },
  { id: 'two-v', tier: 0, cells: P(['#', '#']) },
  { id: 'three', tier: 0, cells: P(['###']) },
  { id: 'three-v', tier: 0, cells: P(['#', '#', '#']) },
  { id: 'sq', tier: 0, cells: P(['##', '##']) },
  { id: 'l1', tier: 0, cells: P(['#.', '##']) },
  { id: 'l2', tier: 0, cells: P(['.#', '##']) },
  { id: 'l3', tier: 0, cells: P(['##', '#.']) },
  { id: 'l4', tier: 0, cells: P(['##', '.#']) },
  { id: 't1', tier: 1, cells: P(['###', '.#.']) },
  { id: 't2', tier: 1, cells: P(['.#.', '###']) },
  { id: 'four', tier: 1, cells: P(['####']) },
  { id: 'four-v', tier: 1, cells: P(['#', '#', '#', '#']) },
  { id: 'big-l1', tier: 1, cells: P(['#..', '#..', '###']) },
  { id: 'big-l2', tier: 1, cells: P(['###', '..#', '..#']) },
  { id: 's1', tier: 1, cells: P(['.##', '##.']) },
  { id: 'z1', tier: 1, cells: P(['##.', '.##']) },
  { id: 'five', tier: 2, cells: P(['#####']) },
  { id: 'five-v', tier: 2, cells: P(['#', '#', '#', '#', '#']) },
  { id: 'big-sq', tier: 2, cells: P(['###', '###', '###']) },
  { id: 'rect', tier: 2, cells: P(['###', '###']) },
  { id: 'plus', tier: 2, cells: P(['.#.', '###', '.#.']) },
  { id: 'diag', tier: 2, cells: P(['#..', '.#.', '..#']) },
];
export const COLORS = ['#ff5c8a', '#ffb02e', '#ffe14d', '#4be07a', '#3cd8f0', '#5a7cff', '#b06cff', '#ff7ad8'];

export const STAGES = [
  { at: 0, name: 'Chill Grid', bg: ['#2a1a5e', '#5a2a8e'], tier: 0 },
  { at: 400, name: 'Big Blocks', note: 'T and L pieces join in!', bg: ['#0f3a5e', '#1f7a9e'], tier: 1 },
  { at: 1200, name: 'Mega Mode', note: '3x3 blocks incoming', bg: ['#5e1a3a', '#9e2a5a'], tier: 2 },
  { at: 2500, name: 'Galaxy Grid', note: 'Lines are worth double!', bg: ['#0b0b2a', '#2a1a6e'], tier: 2, double: true },
];

const size = (p) => ({ w: Math.max(...p.cells.map((c) => c[0])) + 1, h: Math.max(...p.cells.map((c) => c[1])) + 1 });
export const pieceSize = size;

export function newGame(rnd = Math.random) {
  const g = { rnd, board: Array.from({ length: N }, () => Array(N).fill(null)), hand: [], score: 0, combo: 0, lines: 0, over: false, stage: 0, stageT: 0, pops: [], drag: null, t: 0, shake: 0 };
  deal(g);
  return g;
}

export function fits(g, piece, col, row) {
  return piece.cells.every(([x, y]) => {
    const c = col + x; const r = row + y;
    return c >= 0 && r >= 0 && c < N && r < N && !g.board[r][c];
  });
}
export const anyFit = (g, piece) => {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (fits(g, piece, c, r)) return true;
  return false;
};

export function deal(g) {
  const tier = STAGES[g.stage].tier;
  const pool = PIECES.filter((p) => p.tier <= tier);
  g.hand = [0, 1, 2].map(() => {
    // lean a little toward pieces that fit, so a fresh hand is rarely a dead end
    let p = pool[Math.floor(g.rnd() * pool.length)];
    for (let tries = 0; tries < 3 && !anyFit(g, p); tries++) p = pool[Math.floor(g.rnd() * pool.length)];
    return { ...p, color: COLORS[Math.floor(g.rnd() * COLORS.length)] };
  });
}

export function place(g, i, col, row) {
  const piece = g.hand[i];
  if (!piece || g.over || !fits(g, piece, col, row)) return [];
  const ev = ['tap'];
  for (const [x, y] of piece.cells) g.board[row + y][col + x] = piece.color;
  g.score += piece.cells.length;
  g.hand[i] = null;
  // clear full rows and columns together
  const rows = []; const cols = [];
  for (let k = 0; k < N; k++) {
    if (g.board[k].every(Boolean)) rows.push(k);
    if (g.board.every((r) => r[k])) cols.push(k);
  }
  const n = rows.length + cols.length;
  if (n) {
    for (const r of rows) for (let c = 0; c < N; c++) { g.pops.push({ r, c, color: g.board[r][c], t: 0 }); }
    for (const c of cols) for (let r = 0; r < N; r++) { if (!rows.includes(r)) g.pops.push({ r, c, color: g.board[r][c], t: 0 }); }
    for (const r of rows) for (let c = 0; c < N; c++) g.board[r][c] = null;
    for (const c of cols) for (let r = 0; r < N; r++) g.board[r][c] = null;
    g.combo += 1;
    const pts = n * 10 * n * g.combo * (STAGES[g.stage].double ? 2 : 1);
    g.score += pts;
    g.lines += n;
    g.callout = { text: n >= 3 ? 'BLITZ!!' : g.combo >= 3 ? `COMBO x${g.combo}` : n === 2 ? 'DOUBLE!' : 'NICE', pts, t: 1.2 };
    g.shake = 0.25;
    ev.push('line');
    if (g.board.every((r) => r.every((c) => !c))) { g.score += 300; g.callout = { text: 'CLEAN BOARD!', pts: pts + 300, t: 1.6 }; }
  } else {
    g.combo = 0;
  }
  let si = 0;
  for (let k = 0; k < STAGES.length; k++) if (g.score >= STAGES[k].at) si = k;
  if (si > g.stage) { g.stage = si; g.stageT = 2.6; ev.push('win'); }
  if (g.hand.every((p) => !p)) deal(g);
  if (!g.hand.some((p) => p && anyFit(g, p))) { g.over = true; ev.push('bonk'); }
  return ev;
}

export function step(g, dt) {
  g.t += dt;
  g.stageT = Math.max(0, (g.stageT || 0) - dt);
  g.shake = Math.max(0, g.shake - dt);
  if (g.callout) { g.callout.t -= dt; if (g.callout.t <= 0) g.callout = null; }
  for (const p of g.pops) p.t += dt;
  g.pops = g.pops.filter((p) => p.t < 0.5);
  return [];
}

// Where on the board a dragged piece would land (top-left cell), from the
// piece's top-left screen position.
export function dropCell(px, py) {
  return { col: Math.round((px - BX) / CELL), row: Math.round((py - BY) / CELL) };
}

// The tray: three slots, pieces drawn at half size.
export const TRAY_CELL = 26;
export const slotCenter = (i) => ({ x: W / 6 + (i * W) / 3, y: TRAY_Y + 60 });
export function slotAt(x, y) {
  if (y < TRAY_Y - 20) return -1;
  return Math.max(0, Math.min(2, Math.floor(x / (W / 3))));
}
