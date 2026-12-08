// Turf Rizz (paper.io style): leave your land to draw a trail, get back
// home to claim everything inside the loop. If anyone crosses your trail
// before you're home, you're out. Score = the most of the map you owned.
export const N = 44; // map is N x N cells
export const ROUND = 180; // seconds
export const SPEED = 6; // cells a second
export const ME = 1;
export const BOT_COUNT = 3;
export const COLORS = { 1: '#3d9bff', 2: '#ff5c5c', 3: '#3cbf3c', 4: '#b07cff' };
export const NAMES = { 1: 'You', 2: 'Red Rizz', 3: 'Green Goblin', 4: 'Purple Pal' };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
const TURN_RIGHT = { up: 'right', right: 'down', down: 'left', left: 'up' };
const idx = (x, y) => y * N + x;

function claimSquare(g, id, cx, cy) {
  for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (x >= 0 && y >= 0 && x < N && y < N) g.owner[idx(x, y)] = id;
}

function spawn(g, e) {
  // find an empty 3 x 3 spot
  for (let tries = 0; tries < 200; tries++) {
    const x = 3 + Math.floor(g.rnd() * (N - 6));
    const y = 3 + Math.floor(g.rnd() * (N - 6));
    let free = true;
    for (let j = -2; j <= 2 && free; j++) for (let i = -2; i <= 2; i++) if (g.owner[idx(x + i, y + j)] && g.owner[idx(x + i, y + j)] !== e.id) { free = false; break; }
    if (!free && tries < 190) continue;
    Object.assign(e, { x, y, px: x, py: y, dir: ['up', 'down', 'left', 'right'][Math.floor(g.rnd() * 4)], queue: [], trail: [], alive: true, out: 0, plan: 0 });
    claimSquare(g, e.id, x, y);
    return;
  }
}

// Solo: you plus 3 computer players. Live: opts.humans players (ids 1, 2, ...),
// no computers, a shorter round, and getting cut respawns you instead of ending it.
export function newGame(rnd = Math.random, opts = {}) {
  const humans = opts.humans || 1;
  const bots = opts.bots ?? (humans > 1 ? 0 : BOT_COUNT);
  const g = { owner: new Uint8Array(N * N), trail: new Uint8Array(N * N), ents: [], t: 0, tick: 0, over: false, score: 0, best: 0, rnd, pops: [], round: opts.round || ROUND, live: humans > 1 };
  for (let id = 1; id <= humans + bots; id++) {
    const e = { id, bot: id > humans, respawn: 0 };
    g.ents.push(e);
    spawn(g, e);
  }
  return g;
}

export const me = (g, id = ME) => g.ents.find((e) => e.id === id);

export function turn(g, dir, id = ME) {
  const e = me(g, id);
  if (!e) return;
  const last = e.queue.length ? e.queue[e.queue.length - 1] : e.dir;
  if (dir === last || dir === OPP[last] || e.queue.length >= 2) return;
  e.queue.push(dir);
}

export function percent(g, id) {
  let n = 0;
  for (let i = 0; i < g.owner.length; i++) if (g.owner[i] === id) n++;
  return (n / g.owner.length) * 100;
}

function kill(g, e, ev) {
  e.alive = false;
  e.respawn = 2;
  for (let i = 0; i < g.owner.length; i++) {
    if (g.owner[i] === e.id) g.owner[i] = 0;
    if (g.trail[i] === e.id) g.trail[i] = 0;
  }
  e.trail = [];
  g.pops.push({ x: e.x, y: e.y, t: g.t, text: e.bot ? 'CUT!' : 'OUT!', id: e.id });
  ev.push(e.bot ? 'boom' : `out${e.id}`);
}

// Close the loop: the trail becomes land, and so does everything inside it.
function capture(g, e) {
  for (const i of e.trail) { g.owner[i] = e.id; g.trail[i] = 0; }
  e.trail = [];
  // flood from the map edge through cells that aren't ours; whatever we can't reach is inside
  const seen = new Uint8Array(N * N);
  const stack = [];
  for (let i = 0; i < N; i++) for (const [x, y] of [[i, 0], [i, N - 1], [0, i], [N - 1, i]]) {
    const k = idx(x, y);
    if (!seen[k] && g.owner[k] !== e.id) { seen[k] = 1; stack.push(k); }
  }
  while (stack.length) {
    const k = stack.pop();
    const x = k % N;
    const y = (k - x) / N;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
      const nk = idx(nx, ny);
      if (seen[nk] || g.owner[nk] === e.id) continue;
      seen[nk] = 1;
      stack.push(nk);
    }
  }
  for (let k = 0; k < N * N; k++) {
    if (seen[k] || g.owner[k] === e.id) continue;
    // cutting through someone's trail inside the loop knocks them out
    const victim = g.trail[k];
    if (victim && victim !== e.id) { const v = g.ents.find((x) => x.id === victim); if (v?.alive) kill(g, v, []); }
    g.owner[k] = e.id;
  }
}

function botThink(g, e) {
  const home = g.owner[idx(e.x, e.y)] === e.id;
  if (home) {
    e.out = 0;
    e.plan = 4 + Math.floor(g.rnd() * 6);
    if (g.rnd() < 0.3) e.queue = [g.rnd() < 0.5 ? TURN_RIGHT[e.dir] : OPP[TURN_RIGHT[e.dir]]];
    return;
  }
  e.out += 1;
  // a rectangle: go out, turn, go across, turn, head home
  if (e.out === e.plan || e.out === e.plan * 2) e.queue = [TURN_RIGHT[e.dir]];
  if (e.out > e.plan * 3 || e.trail.length > 26) {
    // head back toward the nearest land of ours
    let best = null;
    let bd = Infinity;
    for (let k = 0; k < N * N; k++) if (g.owner[k] === e.id) {
      const d = Math.abs((k % N) - e.x) + Math.abs(Math.floor(k / N) - e.y);
      if (d < bd) { bd = d; best = k; }
    }
    if (best != null) {
      const tx = best % N;
      const ty = Math.floor(best / N);
      const want = Math.abs(tx - e.x) > Math.abs(ty - e.y) ? (tx > e.x ? 'right' : 'left') : (ty > e.y ? 'down' : 'up');
      if (want !== OPP[e.dir]) e.queue = [want]; else e.queue = [TURN_RIGHT[e.dir]];
    }
  }
}

function move(g, e, ev) {
  if (e.queue.length) {
    const d = e.queue.shift();
    if (d !== OPP[e.dir]) e.dir = d;
  }
  let [dx, dy] = DIRS[e.dir];
  // walls just turn you (kid-friendly)
  for (let i = 0; i < 4 && (e.x + dx < 0 || e.y + dy < 0 || e.x + dx >= N || e.y + dy >= N); i++) {
    e.dir = TURN_RIGHT[e.dir];
    [dx, dy] = DIRS[e.dir];
  }
  e.px = e.x;
  e.py = e.y;
  e.x += dx;
  e.y += dy;
  const k = idx(e.x, e.y);
  const t = g.trail[k];
  if (t === e.id) { kill(g, e, ev); return; } // ran into your own trail
  if (t) { const v = g.ents.find((x) => x.id === t); if (v?.alive) kill(g, v, ev); }
  if (g.owner[k] === e.id) {
    if (e.trail.length) { capture(g, e); if (!e.bot) ev.push(`claim${e.id}`); }
  } else {
    g.trail[k] = e.id;
    e.trail.push(k);
  }
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.tick += dt;
  g.pops = g.pops.filter((p) => g.t - p.t < 1);
  while (g.tick >= 1 / SPEED && !g.over) {
    g.tick -= 1 / SPEED;
    for (const e of g.ents) {
      if (!e.alive) {
        if (e.bot || g.live) { e.respawn -= 1 / SPEED; if (e.respawn <= 0) spawn(g, e); }
        continue;
      }
      if (e.bot) botThink(g, e);
      move(g, e, ev);
    }
    if (!g.live) {
      const p = percent(g, ME);
      g.best = Math.max(g.best, p);
      g.score = Math.round(g.best);
      if (!me(g).alive) g.over = true;
    }
    if (g.t >= g.round) g.over = true;
  }
  // solo games only care about your own sounds
  return g.live ? ev : ev.map((e) => (e === `out${ME}` ? 'bonk' : e === `claim${ME}` ? 'win' : e)).filter((e) => !/^(out|claim)\d/.test(e));
}
