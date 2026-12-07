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

export function newGame(rnd = Math.random) {
  const y = Math.floor(ROWS / 2);
  const g = {
    snake: [[6, y], [5, y], [4, y]], dir: 'right', queue: [], score: 0, eaten: 0,
    t: 0, tick: 0, every: 0.16, over: false, rnd, golden: false,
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
  while (g.tick >= g.every && !g.over) {
    g.tick -= g.every;
    if (g.queue.length) g.dir = g.queue.shift();
    const [dx, dy] = DIRS[g.dir];
    const [hx, hy] = g.snake[0];
    const head = [(hx + dx + COLS) % COLS, (hy + dy + ROWS) % ROWS];
    const eating = head[0] === g.food[0] && head[1] === g.food[1];
    const body = eating ? g.snake : g.snake.slice(0, -1);
    if (body.some(([x, y]) => x === head[0] && y === head[1])) {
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
      g.food = freeCell(g, g.rnd);
      g.every = Math.max(0.07, 0.16 - g.eaten * 0.003);
    }
  }
  return ev;
}
