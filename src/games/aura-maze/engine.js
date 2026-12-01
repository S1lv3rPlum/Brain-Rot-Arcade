// Aura Maze game logic (no drawing), so it can be tested.
// Eat every aura orb. Four goofballs chase you. A golden nugget turns on
// Sigma Mode: the goofballs turn into crying "L" blobs you can chomp.

export const MAZE = [
  '###################',
  '#........#........#',
  '#o##.###.#.###.##o#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '####.#.......#.####',
  '####.#.#####.#.####',
  '####...........####',
  '####.#.#####.#.####',
  '####.#.......#.####',
  '####.#.#####.#.####',
  '#........#........#',
  '#.##.###.#.###.##.#',
  '#o.#...........#.o#',
  '##.#.#.#####.#.#.##',
  '#....#...#...#....#',
  '#.######.#.######.#',
  '#.................#',
  '###################',
];
export const COLS = MAZE[0].length;
export const ROWS = MAZE.length;
export const PLAYER_START = { x: 9, y: 15 };
export const HOME = { x: 9, y: 9 };

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const REVERSE = { up: 'down', down: 'up', left: 'right', right: 'left' };

export const ENEMIES = [
  { id: 'homework', name: 'The Homework', color: '#f4f1e6', start: { x: 9, y: 9 }, release: 0 },
  { id: 'npc', name: 'The NPC', color: '#9aa3b5', start: { x: 8, y: 9 }, release: 3 },
  { id: 'ohio', name: 'Mr. Ohio', color: '#ffd23d', start: { x: 10, y: 9 }, release: 6 },
  { id: 'mid', name: 'The Mid', color: '#8fbf6a', start: { x: 9, y: 9 }, release: 9 },
];

export const POINTS = { orb: 10, nugget: 50, chomp: [200, 400, 800, 1600], level: 500 };
const SIGMA_SECONDS = 7;

export const isWall = (x, y) => x < 0 || y < 0 || x >= COLS || y >= ROWS || MAZE[y][x] === '#';

function freshOrbs() {
  const orbs = new Map();
  MAZE.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.' || ch === 'o') orbs.set(`${x},${y}`, ch === 'o' ? 'nugget' : 'orb');
  }));
  orbs.delete(`${PLAYER_START.x},${PLAYER_START.y}`);
  for (const e of ENEMIES) orbs.delete(`${e.start.x},${e.start.y}`);
  return orbs;
}

// Kid-friendly speeds in tiles per second; each level is a little faster.
const speeds = (level) => ({
  player: 5.2 + level * 0.15,
  enemy: Math.min(5.4, 3.4 + level * 0.3),
  scared: 2.6,
  eyes: 9,
});

function resetActors(g) {
  g.player = { x: PLAYER_START.x, y: PLAYER_START.y, dir: 'left', want: 'left', moving: true, p: 0 };
  g.enemies = ENEMIES.map((e) => ({ ...e, x: e.start.x, y: e.start.y, dir: 'up', p: 0, mode: 'wait', waited: 0 }));
  g.sigma = 0;
  g.chompIndex = 0;
  g.ready = 1.2;
}

export function newGame(rand = Math.random) {
  const g = { rand, score: 0, lives: 3, level: 1, orbs: freshOrbs(), over: false, t: 0, events: [] };
  resetActors(g);
  return g;
}

export function steer(g, dir) {
  if (DIRS[dir]) g.player.want = dir;
}

const canGo = (x, y, dir) => !isWall(x + DIRS[dir][0], y + DIRS[dir][1]);
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

function targetFor(g, e) {
  const p = g.player;
  if (e.mode === 'eyes') return HOME;
  switch (e.id) {
    case 'npc': { // aim a few tiles ahead of you
      const [dx, dy] = DIRS[p.dir];
      return { x: p.x + dx * 4, y: p.y + dy * 4 };
    }
    case 'ohio': return null; // wanders
    case 'mid': // chases from far away, gets shy up close
      return dist2(e, p) > 36 ? p : { x: 1, y: ROWS - 2 };
    default: return p;
  }
}

function chooseDir(g, e) {
  const options = Object.keys(DIRS).filter((d) => d !== REVERSE[e.dir] && canGo(e.x, e.y, d));
  if (!options.length) return REVERSE[e.dir];
  const target = e.mode === 'scared' ? null : targetFor(g, e);
  if (!target) return options[Math.floor(g.rand() * options.length)];
  let best = options[0];
  let bestD = Infinity;
  for (const d of options) {
    const n = { x: e.x + DIRS[d][0], y: e.y + DIRS[d][1] };
    const dd = dist2(n, target);
    if (dd < bestD) { bestD = dd; best = d; }
  }
  return best;
}

// Move an actor along its direction; at each tile center call onTile.
function advance(a, tilesPerSec, dt, onTile) {
  a.p += tilesPerSec * dt;
  while (a.p >= 1) {
    a.p -= 1;
    a.x += DIRS[a.dir][0];
    a.y += DIRS[a.dir][1];
    if (!onTile(a)) { a.p = 0; break; }
  }
}

// Advance by dt seconds. Pushes events into g.events: 'orb', 'nugget', 'chomp', 'caught', 'clear', 'over'.
export function step(g, dt) {
  g.events = [];
  if (g.over) return g.events;
  g.t += dt;
  if (g.ready > 0) { g.ready -= dt; return g.events; }
  const sp = speeds(g.level);
  if (g.sigma > 0) g.sigma = Math.max(0, g.sigma - dt);

  // Player: turn when the wanted way is open; stop at walls.
  const pl = g.player;
  if (pl.p === 0 || !pl.moving) {
    if (canGo(pl.x, pl.y, pl.want)) { pl.dir = pl.want; pl.moving = true; } else if (!canGo(pl.x, pl.y, pl.dir)) pl.moving = false;
  } else if (pl.want === REVERSE[pl.dir]) {
    turnAround(pl); // turning around mid-tile is always allowed
  }
  if (pl.moving) {
    advance(pl, sp.player, dt, (a) => {
      eat(g, a.x, a.y);
      if (canGo(a.x, a.y, a.want)) a.dir = a.want;
      if (!canGo(a.x, a.y, a.dir)) { a.moving = false; return false; }
      return true;
    });
  }

  // Enemies.
  for (const e of g.enemies) {
    if (e.mode === 'wait') {
      e.waited += dt;
      if (e.waited >= e.release) { e.mode = 'chase'; e.dir = chooseDir(g, e); }
      continue;
    }
    if (e.mode === 'scared' && g.sigma === 0) e.mode = 'chase';
    const speed = e.mode === 'eyes' ? sp.eyes : e.mode === 'scared' ? sp.scared : sp.enemy;
    if (e.p === 0 && !canGo(e.x, e.y, e.dir)) e.dir = chooseDir(g, e);
    advance(e, speed, dt, (a) => {
      if (a.mode === 'eyes' && a.x === HOME.x && a.y === HOME.y) a.mode = 'chase';
      a.dir = chooseDir(g, a);
      return true;
    });
  }

  // Collisions (same tile or passing through each other).
  const pp = { x: pl.x + DIRS[pl.dir][0] * pl.p, y: pl.y + DIRS[pl.dir][1] * pl.p };
  for (const e of g.enemies) {
    if (e.mode === 'wait' || e.mode === 'eyes') continue;
    const ep = { x: e.x + DIRS[e.dir][0] * e.p, y: e.y + DIRS[e.dir][1] * e.p };
    if (dist2(pp, ep) < 0.5) {
      if (e.mode === 'scared') {
        e.mode = 'eyes';
        g.score += POINTS.chomp[Math.min(g.chompIndex, 3)];
        g.chompIndex += 1;
        g.events.push('chomp');
      } else {
        g.lives -= 1;
        g.events.push('caught');
        if (g.lives <= 0) { g.over = true; g.events.push('over'); } else resetActors(g);
        return g.events;
      }
    }
  }

  if (g.orbs.size === 0) {
    g.score += POINTS.level;
    g.level += 1;
    g.orbs = freshOrbs();
    resetActors(g);
    g.events.push('clear');
  }
  return g.events;
}

// Reverse in place, keeping the same spot on screen.
function turnAround(a) {
  if (a.p > 0) {
    a.x += DIRS[a.dir][0];
    a.y += DIRS[a.dir][1];
    a.p = 1 - a.p;
  }
  a.dir = REVERSE[a.dir];
}

function eat(g, x, y) {
  const key = `${x},${y}`;
  const kind = g.orbs.get(key);
  if (!kind) return;
  g.orbs.delete(key);
  if (kind === 'nugget') {
    g.score += POINTS.nugget;
    g.sigma = SIGMA_SECONDS;
    g.chompIndex = 0;
    for (const e of g.enemies) {
      if (e.mode !== 'chase') continue;
      e.mode = 'scared';
      turnAround(e);
    }
    g.events.push('nugget');
  } else {
    g.score += POINTS.orb;
    g.events.push('orb');
  }
}
