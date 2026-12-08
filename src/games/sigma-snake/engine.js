// Sigma Snake: steer a growing snake to eat nuggets. Kid mode: walls wrap.
export const COLS = 18;
export const ROWS = 26;
export const CELL = 24;
export const W = COLS * CELL;
export const H = ROWS * CELL + 80; // room for the score bar
export const POINTS_PER_NUGGET = 5;

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

function freeCell(g, rnd) {
  for (let i = 0; i < 500; i++) {
    const c = [Math.floor(rnd() * COLS), Math.floor(rnd() * ROWS)];
    if (!g.snake.some(([x, y]) => x === c[0] && y === c[1])) return c;
  }
  return [0, 0];
}

// Stages (by nuggets eaten): a new LCD color and a new twist each time.
export const STAGES = [
  { at: 0, name: 'Classic', lcd: '#9bbc0f', ink: '#0f380f', mid: '#6b8c0a' },
  { at: 8, name: 'Rock Garden', note: 'Rocks! Steer around them', lcd: '#e0c060', ink: '#3a2a00', mid: '#b09030', rocks: 5 },
  { at: 16, name: 'Bug Hunt', note: 'Catch the bug for +15', lcd: '#8fd0e0', ink: '#0a2a3a', mid: '#5aa0b0', rocks: 7, bug: true },
  { at: 25, name: 'Night Mode', note: 'More rocks, faster snake', lcd: '#2a2a5a', ink: '#c0f0ff', mid: '#4a4a8a', rocks: 10, bug: true, faster: 0.01 },
  { at: 35, name: 'Sigma Mode', note: 'Two bugs. Stay sigma.', lcd: '#3a0a3a', ink: '#ffd23d', mid: '#6a2a6a', rocks: 12, bug: 2, faster: 0.02 },
];
export const BUG_PTS = 15;
const DIRS4 = [[0, -1], [0, 1], [-1, 0], [1, 0]];

const blocked = (g, c) => g.snake.some(([x, y]) => x === c[0] && y === c[1]) || (g.rocks || []).some(([x, y]) => x === c[0] && y === c[1]);
function freeCell2(g, rnd, awayFromHead = 0) {
  for (let i = 0; i < 500; i++) {
    const c = [Math.floor(rnd() * COLS), Math.floor(rnd() * ROWS)];
    if (blocked(g, c) || (g.food && c[0] === g.food[0] && c[1] === g.food[1])) continue;
    if (awayFromHead && Math.abs(c[0] - g.snake[0][0]) + Math.abs(c[1] - g.snake[0][1]) < awayFromHead) continue;
    return c;
  }
  return [0, 0];
}

function enterStage(g, i) {
  g.stage = i;
  g.stageT = 2.6;
  const st = STAGES[i];
  // add rocks up to the stage's count, never right in front of the snake
  while ((g.rocks || []).length < (st.rocks || 0)) g.rocks = [...(g.rocks || []), freeCell2(g, g.rnd, 6)];
  const bugs = st.bug === true ? 1 : st.bug || 0;
  while (g.bugs.length < bugs) g.bugs.push({ c: freeCell2(g, g.rnd, 6), t: 0 });
}

export function newGame(rnd = Math.random) {
  const y = Math.floor(ROWS / 2);
  const g = {
    snake: [[6, y], [5, y], [4, y]], dir: 'right', queue: [], score: 0, eaten: 0,
    t: 0, tick: 0, every: 0.16, over: false, rnd, golden: false, stage: 0, stageT: 0, rocks: [], bugs: [],
  };
  g.food = freeCell(g, rnd);
  return g;
}

// Remember up to two turns so quick swipes at corners aren't lost.
export function turn(g, dir) {
  const last = g.queue.length ? g.queue[g.queue.length - 1] : g.dir;
  if (dir === last || dir === OPPOSITE[last] || g.queue.length >= 2) return;
  g.queue.push(dir);
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.tick += dt;
  g.stageT = Math.max(0, (g.stageT || 0) - dt);
  // bugs wander one cell every half second
  for (const b of g.bugs) {
    b.t += dt;
    if (b.t > 0.5) {
      b.t = 0;
      const [dx, dy] = DIRS4[Math.floor(g.rnd() * 4)];
      const n = [(b.c[0] + dx + COLS) % COLS, (b.c[1] + dy + ROWS) % ROWS];
      if (!blocked(g, n)) b.c = n;
    }
  }
  while (g.tick >= g.every && !g.over) {
    g.tick -= g.every;
    if (g.queue.length) g.dir = g.queue.shift();
    const [dx, dy] = DIRS[g.dir];
    const [hx, hy] = g.snake[0];
    const head = [(hx + dx + COLS) % COLS, (hy + dy + ROWS) % ROWS];
    const eating = head[0] === g.food[0] && head[1] === g.food[1];
    const body = eating ? g.snake : g.snake.slice(0, -1);
    const bug = g.bugs.find((b) => b.c[0] === head[0] && b.c[1] === head[1]);
    if (bug) { g.score += BUG_PTS; bug.c = freeCell2(g, g.rnd, 6); ev.push('win'); }
    if (body.some(([x, y]) => x === head[0] && y === head[1]) || g.rocks.some(([x, y]) => x === head[0] && y === head[1])) {
      g.over = true;
      ev.push('bonk');
      break;
    }
    g.snake = [head, ...body];
    if (eating) {
      g.eaten += 1;
      g.score += POINTS_PER_NUGGET * (g.golden ? 3 : 1);
      ev.push(g.golden ? 'win' : 'point');
      g.golden = g.eaten % 7 === 6; // every 7th nugget is golden (x3)
      let si = 0;
      for (let k = 0; k < STAGES.length; k++) if (g.eaten >= STAGES[k].at) si = k;
      if (si > g.stage) { enterStage(g, si); ev.push('stage'); }
      g.food = freeCell2(g, g.rnd);
      g.every = Math.max(0.065, 0.16 - g.eaten * 0.003 - (STAGES[g.stage].faster || 0));
    }
  }
  return ev;
}
