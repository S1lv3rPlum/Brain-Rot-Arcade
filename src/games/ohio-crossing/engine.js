// Ohio Crossing: hop across roads of flying school buses and a river of
// floating pizza. Reach the top to score; each crossing gets faster.
export const COLS = 9;
export const ROWS = 13;
export const CELL = 52;
export const W = COLS * CELL;
export const HUD = 70;
export const H = HUD + ROWS * CELL + 110; // room for the buttons

// Lanes from the top. y = row number.
const LANES = [
  { row: 1, kind: 'river', speed: 1.4, len: 3, gap: 3 },
  { row: 2, kind: 'river', speed: -1.9, len: 2, gap: 3 },
  { row: 3, kind: 'river', speed: 1.1, len: 4, gap: 3 },
  { row: 4, kind: 'river', speed: -1.6, len: 3, gap: 2 },
  { row: 5, kind: 'river', speed: 2.1, len: 2, gap: 3 },
  { row: 7, kind: 'road', speed: -2.2, len: 2, gap: 4 },
  { row: 8, kind: 'road', speed: 1.6, len: 1, gap: 3 },
  { row: 9, kind: 'road', speed: -1.3, len: 3, gap: 4 },
  { row: 10, kind: 'road', speed: 2.6, len: 1, gap: 4 },
  { row: 11, kind: 'road', speed: -1.8, len: 2, gap: 3 },
];
export const laneAt = (row) => LANES.find((l) => l.row === row);

// Stages (by crossings): new colors and a twist.
export const STAGES = [
  { at: 1, name: 'Morning Commute', road: '#2a2a2a', river: '#1e4fd0', wave: '#4f7fff', grass: '#3cbf3c', raft: 'pizza' },
  { at: 3, name: 'Rush Hour', note: 'MORE BUSES', road: '#3a2a2a', river: '#1e4fd0', wave: '#4f7fff', grass: '#ffb020', raft: 'pizza', busy: 1 },
  { at: 5, name: 'Night Drive', note: 'BUSES IN THE DARK', road: '#101020', river: '#101a50', wave: '#2a3a90', grass: '#2a5a2a', raft: 'pizza', busy: 1, night: true },
  { at: 7, name: 'Snow Day', note: 'ICY PIZZAS SINK!', road: '#5a5a6a', river: '#8fd0ff', wave: '#ffffff', grass: '#f0f4ff', raft: 'ice', busy: 1, sink: true },
  { at: 9, name: 'Lava Land', note: 'HOT HOT HOT', road: '#2a1010', river: '#e8401a', wave: '#ffcc00', grass: '#5a2a1a', raft: 'rock', busy: 2, sink: true },
];
export const stageFor = (level) => { let i = 0; STAGES.forEach((st, k) => { if (level >= st.at) i = k; }); return i; };

function setLanes(g) {
  const st = STAGES[stageFor(g.level)];
  g.lanes = LANES.map((l0) => {
    // Rush Hour and later: buses closer together
    const l = l0.kind === 'road' ? { ...l0, gap: Math.max(2, l0.gap - (st.busy || 0)) } : l0;
    const things = [];
    for (let x = g.rnd() * 2; x < COLS + l.len + l.gap; x += l.len + l.gap) things.push({ x, len: l.len, sink: st.sink && g.rnd() < 0.35 ? g.rnd() * 6 : null });
    return { ...l, speed: l.speed * (1 + (g.level - 1) * 0.15), things };
  });
}

function reset(g) {
  g.px = Math.floor(COLS / 2);
  g.py = ROWS - 1;
  g.best = ROWS - 1;
}

export function newGame(rnd = Math.random) {
  const g = { lives: 3, score: 0, level: 1, t: 0, over: false, rnd, dead: 0, hop: 0, crossT: 0, stage: 0, stageT: 0 };
  setLanes(g);
  reset(g);
  return g;
}

export function hop(g, dir) {
  if (g.over || g.dead > 0) return null;
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  const nx = Math.round(g.px) + dx;
  const ny = g.py + dy;
  if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) return null;
  g.px = nx;
  g.py = ny;
  g.hop = 0.12;
  if (ny < g.best) { g.best = ny; g.score += 10; }
  return 'hop';
}

function die(g, ev) {
  g.lives -= 1;
  g.dead = 1;
  ev.push('bonk');
  if (g.lives <= 0) g.over = true;
}

export const sunk = (g, t) => t.sink != null && Math.sin(g.t * 1.2 + t.sink) > 0.75;

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.crossT += dt;
  g.stageT = Math.max(0, g.stageT - dt);
  g.hop = Math.max(0, g.hop - dt);
  const total = (l) => COLS + l.len + l.gap * 2;
  for (const l of g.lanes) for (const t of l.things) {
    t.x += l.speed * dt;
    if (l.speed > 0 && t.x > COLS + l.gap) t.x -= total(l);
    if (l.speed < 0 && t.x + t.len < -l.gap) t.x += total(l);
  }
  if (g.dead > 0) {
    g.dead -= dt;
    if (g.dead <= 0 && !g.over) reset(g);
    return ev;
  }
  const lane = g.lanes.find((l) => l.row === g.py);
  const cx = g.px + 0.5;
  if (lane?.kind === 'road' && lane.things.some((t) => cx > t.x + 0.1 && cx < t.x + t.len - 0.1)) die(g, ev);
  if (lane?.kind === 'river') {
    // Snow Day and Lava Land: some rafts dip under for a moment
    const raft = lane.things.find((t) => cx > t.x && cx < t.x + t.len && !sunk(g, t));
    if (!raft) die(g, ev);
    else {
      g.px += lane.speed * dt; // ride the pizza
      if (g.px < -0.4 || g.px > COLS - 0.6) die(g, ev);
    }
  }
  if (g.py === 0 && g.dead <= 0) {
    g.score += 100 + Math.max(0, Math.round((30 - g.crossT) * 5));
    g.level += 1;
    g.crossT = 0;
    if (stageFor(g.level) > stageFor(g.level - 1)) { g.stage = stageFor(g.level); g.stageT = 2.6; }
    setLanes(g);
    reset(g);
    ev.push('win');
  }
  return ev;
}

