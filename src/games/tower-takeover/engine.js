// Tower Takeover: tap one of your towers, then tap a tower next to it (joined
// by a dotted road) to draw a line. Your tower sends one guy down the line
// every second or so until you tap the line again to cut it. Everyone, the
// computer too, can only walk on the roads. Beat a tower's defenders to take
// it over. Take every tower to win. Solo against computer players, 8 levels.
export const W = 480;
export const H = 800;
export const ME = 1;
export const NEUTRAL = 0;
export const CAP = 60;
export const UNIT_SPEED = 80;
export const SEND_EVERY = 0.8; // seconds between guys on a line
export const MAX_LINES = 2; // lines out of one tower at a time
export const GROW_EVERY = 1.0; // your towers make a guy this often
export const KEEP = 5; // a tower stops sending when it gets down to this many

// Level maps: towers as [x, y, owner, units] (owners: 1 = you, 2+ = computers)
// and roads as pairs of tower numbers. cpuGrow and think slow the computer
// down on the early levels.
export const LEVELS = [
  {
    name: 'First Flags', cpu: [2], cpuGrow: 2.0, think: 6,
    towers: [[110, 660, 1, 20], [370, 140, 2, 15], [240, 400, 0, 10], [90, 300, 0, 6], [390, 500, 0, 6], [240, 200, 0, 10], [240, 600, 0, 8]],
    roads: [[0, 6], [0, 3], [6, 2], [6, 4], [3, 2], [3, 5], [2, 5], [2, 4], [4, 1], [5, 1]],
  },
  {
    name: 'Side Roads', cpu: [2], cpuGrow: 1.7, think: 5,
    towers: [[90, 690, 1, 20], [390, 110, 2, 22], [240, 400, 0, 15], [90, 450, 0, 8], [390, 350, 0, 8], [90, 200, 0, 10], [390, 600, 0, 10], [240, 250, 0, 12], [240, 560, 0, 12]],
    roads: [[0, 3], [0, 8], [3, 8], [3, 2], [8, 6], [8, 2], [6, 4], [2, 4], [2, 7], [3, 5], [5, 7], [7, 1], [4, 1]],
  },
  {
    name: 'Two Rivals', cpu: [2, 3], cpuGrow: 1.9, think: 5,
    towers: [[240, 700, 1, 22], [70, 110, 2, 20], [410, 110, 3, 20], [240, 420, 0, 15], [90, 330, 0, 8], [390, 330, 0, 8], [240, 230, 0, 12], [110, 560, 0, 10], [370, 560, 0, 10]],
    roads: [[0, 7], [0, 8], [7, 3], [8, 3], [7, 4], [8, 5], [4, 3], [5, 3], [3, 6], [4, 6], [5, 6], [4, 1], [6, 1], [6, 2], [5, 2]],
  },
  {
    name: 'Twin Bridges', cpu: [2], cpuGrow: 1.5, think: 4,
    towers: [[90, 700, 1, 22], [390, 110, 2, 22], [90, 520, 0, 8], [90, 330, 0, 10], [90, 140, 0, 12], [390, 690, 0, 12], [390, 500, 0, 10], [390, 310, 0, 8], [240, 420, 0, 20]],
    roads: [[0, 2], [2, 3], [3, 4], [1, 7], [7, 6], [6, 5], [0, 5], [4, 1], [3, 8], [8, 7]],
  },
  {
    name: 'Three Kings', cpu: [2, 3], cpuGrow: 1.8, think: 4.6,
    towers: [[240, 710, 1, 25], [70, 100, 2, 18], [410, 100, 3, 18], [240, 520, 0, 10], [90, 560, 0, 8], [390, 560, 0, 8], [240, 330, 0, 20], [90, 330, 0, 12], [390, 330, 0, 12], [240, 170, 0, 15]],
    roads: [[0, 3], [0, 4], [0, 5], [3, 6], [4, 7], [5, 8], [3, 4], [3, 5], [6, 7], [6, 8], [7, 1], [8, 2], [6, 9], [9, 1], [9, 2]],
  },
  {
    name: 'The Ring', cpu: [2], cpuGrow: 1.3, think: 3.6,
    towers: [[240, 690, 1, 22], [374, 598, 0, 10], [430, 400, 0, 14], [374, 202, 0, 10], [240, 120, 2, 22], [106, 202, 0, 10], [50, 400, 0, 14], [106, 598, 0, 10], [240, 400, 0, 30]],
    roads: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [8, 2], [8, 6]],
  },
  {
    name: 'Crossroads', cpu: [2, 3], cpuGrow: 1.6, think: 4,
    towers: [[240, 700, 1, 24], [60, 400, 2, 22], [420, 400, 3, 22], [240, 400, 0, 25], [240, 560, 0, 10], [240, 240, 0, 10], [130, 560, 0, 8], [350, 560, 0, 8], [130, 240, 0, 8], [350, 240, 0, 8], [240, 110, 0, 20]],
    roads: [[0, 4], [4, 3], [3, 5], [5, 10], [0, 6], [0, 7], [6, 1], [7, 2], [1, 8], [2, 9], [8, 5], [9, 5], [4, 6], [4, 7], [1, 3], [2, 3], [8, 10], [9, 10]],
  },
  {
    name: 'Final Fortress', cpu: [2, 3], cpuGrow: 1.45, think: 3.4,
    towers: [[80, 710, 1, 25], [240, 100, 2, 30], [420, 620, 3, 30], [240, 400, 0, 35], [80, 520, 0, 10], [80, 300, 0, 12], [240, 580, 0, 12], [400, 400, 0, 12], [240, 230, 0, 15], [420, 200, 0, 10], [80, 120, 0, 10]],
    roads: [[0, 4], [0, 6], [4, 5], [4, 6], [5, 10], [5, 3], [6, 3], [6, 2], [3, 7], [3, 8], [7, 2], [7, 9], [8, 1], [8, 5], [9, 1], [10, 1]],
  },
];

// Live maps for 2 kids: built from one half and spun around the middle, so
// both sides are exactly the same. Player 1 starts at the bottom, player 2 at the top.
const mirror = (half, roads, mid) => {
  const n = half.length;
  const towers = [...half, ...half.map(([x, y, o, u]) => [W - x, H - y, o === 1 ? 2 : o, u])];
  if (mid) towers.push(mid);
  const all = [...roads, ...roads.map(([a, b]) => [a + n, b + n])];
  return { towers, roads: all, n };
};
const duelMap = (name, half, roads, links, mid) => {
  const m = mirror(half, roads, mid);
  const c = m.towers.length - 1;
  // links: [i, j] joins half-tower i to the other half's tower j; 'm' means the middle tower
  // every link gets its mirror twin too, so the map stays fair
  for (const [i, j] of links) {
    if (j === 'm') m.roads.push([i, c], [i + m.n, c]);
    else m.roads.push([i, j + m.n], [j, i + m.n]);
  }
  return { name, towers: m.towers, roads: [...new Set(m.roads.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`))].map((k) => k.split('-').map(Number)) };
};
export const DUEL_MAPS = [
  duelMap('Face Off', [[240, 700, 1, 20], [110, 560, 0, 8], [370, 560, 0, 8], [240, 520, 0, 10]], [[0, 1], [0, 2], [0, 3], [1, 3], [2, 3]], [[1, 2], [3, 'm']], [240, 400, 0, 20]),
  duelMap('Side Streets', [[90, 700, 1, 20], [90, 520, 0, 8], [260, 620, 0, 10], [420, 520, 0, 12], [90, 340, 0, 10]], [[0, 1], [0, 2], [2, 3], [1, 4], [1, 2]], [[4, 3], [2, 'm']], [240, 400, 0, 25]),
  duelMap('Big Loop', [[240, 720, 1, 22], [100, 620, 0, 8], [380, 620, 0, 8], [60, 440, 0, 12], [420, 440, 0, 12]], [[0, 1], [0, 2], [1, 3], [2, 4]], [[3, 4], [4, 3]], [240, 400, 0, 30]),
];
export const DUEL_TIME = 240;

export function newDuel(mapIndex = 0, rnd = Math.random) {
  const M = DUEL_MAPS[mapIndex % DUEL_MAPS.length];
  const g = { level: 0, duel: true, map: mapIndex % DUEL_MAPS.length, score: 0, t: 0, over: false, rnd, result: null, resultT: 0 };
  g.towers = M.towers.map(([x, y, owner, units], i) => ({ id: i, x, y, owner, units, grow: 0 }));
  g.roads = M.roads;
  g.units = [];
  g.lines = [];
  g.cpu = [];
  g.aiT = 1e9;
  g.levelT = 0;
  g.selected = null;
  g.banner = 0;
  return g;
}

// A live player draws or cuts a line. Only from their own tower, only along a road.
export function playerLine(g, owner, fromId, toId) {
  const from = g.towers[fromId]; const to = g.towers[toId];
  if (!from || !to || from.owner !== owner || g.result) return null;
  return toggleLine(g, from, to);
}

export function startLevel(g) {
  const L = LEVELS[g.level];
  g.towers = L.towers.map(([x, y, owner, units], i) => ({ id: i, x, y, owner, units, grow: 0 }));
  g.roads = L.roads;
  g.units = [];
  g.lines = [];
  g.cpu = L.cpu;
  g.aiT = 3;
  g.levelT = 0;
  g.selected = null;
  g.drag = null;
  g.banner = 2.2;
}

export function newGame(rnd = Math.random, level = 0) {
  const g = { level: Math.min(level, LEVELS.length - 1), score: 0, t: 0, over: false, rnd, result: null, resultT: 0 };
  startLevel(g);
  return g;
}

export const towerAt = (g, x, y) => g.towers.find((t) => Math.hypot(t.x - x, t.y - y) < 42);
export const linked = (g, a, b) => g.roads.some(([i, j]) => (i === a.id && j === b.id) || (i === b.id && j === a.id));
export const neighbors = (g, t) => g.towers.filter((o) => o !== t && linked(g, t, o));
export const linesFrom = (g, t) => g.lines.filter((l) => l.from === t.id);
export const lineBetween = (g, a, b) => g.lines.find((l) => l.from === a.id && l.to === b.id);

// Draw a line (or cut it if it's already there). Returns what happened.
export function toggleLine(g, from, to) {
  if (!from || !to || from === to || !linked(g, from, to)) return null;
  const have = lineBetween(g, from, to);
  if (have) { g.lines = g.lines.filter((l) => l !== have); return 'cut'; }
  // A line one way replaces the other side's line the other way.
  g.lines = g.lines.filter((l) => !(l.from === to.id && l.to === from.id && l.owner === from.owner));
  if (linesFrom(g, from).length >= MAX_LINES) {
    const oldest = linesFrom(g, from)[0];
    g.lines = g.lines.filter((l) => l !== oldest);
  }
  g.lines.push({ from: from.id, to: to.id, owner: from.owner, t: 0 });
  return 'line';
}

// distance from a point to the segment a-b
function segDist(px, py, a, b) {
  const dx = b.x - a.x; const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
}

// Your line near a tap, if any.
export function lineAt(g, x, y) {
  return g.lines.find((l) => l.owner === ME && segDist(x, y, g.towers[l.from], g.towers[l.to]) < 18
    && Math.hypot(x - g.towers[l.from].x, y - g.towers[l.from].y) > 40 && Math.hypot(x - g.towers[l.to].x, y - g.towers[l.to].y) > 40);
}

// Taps: pick one of your towers, then a neighbor to draw or cut a line.
export function tap(g, x, y) {
  if (g.result || g.banner > 0) return null;
  const t = towerAt(g, x, y);
  if (!t) {
    const l = lineAt(g, x, y);
    if (l) { g.lines = g.lines.filter((o) => o !== l); g.selected = null; return 'cut'; }
    g.selected = null;
    return null;
  }
  const sel = g.selected != null ? g.towers[g.selected] : null;
  if (sel && sel.owner === ME && t !== sel) {
    if (linked(g, sel, t)) {
      const r = toggleLine(g, sel, t);
      g.selected = null;
      return r;
    }
    g.msg = 'Only along the dotted roads!';
    g.msgT = 1.6;
    if (t.owner === ME) { g.selected = t.id; return 'tap'; }
    return 'bonk';
  }
  if (t.owner === ME) { g.selected = sel === t ? null : t.id; return 'tap'; }
  g.msg = 'Tap one of YOUR blue towers first';
  g.msgT = 1.6;
  return 'bonk';
}

function arrive(g, u, tower) {
  if (tower.owner === u.owner) { tower.units = Math.min(CAP + 20, tower.units + 1); return null; }
  tower.units -= 1;
  if (tower.units < 0) {
    tower.owner = u.owner;
    tower.units = 1;
    // a taken tower loses its old lines
    g.lines = g.lines.filter((l) => l.from !== tower.id);
    if (g.selected === tower.id) g.selected = null;
    return g.duel ? `take${u.owner}` : u.owner === ME ? 'win' : 'bonk';
  }
  return null;
}

// Computer player: from each of its towers, send a line at the weakest
// neighbor it can beat; towers with no enemy neighbors feed the front.
function think(g, owner) {
  const mine = g.towers.filter((t) => t.owner === owner);
  for (const from of mine) {
    const near = neighbors(g, from);
    const enemies = near.filter((t) => t.owner !== owner);
    const out = linesFrom(g, from);
    // stop when running low so the tower can refill
    if (from.units < 4) { g.lines = g.lines.filter((l) => l.from !== from.id); continue; }
    if (out.length) continue;
    if (enemies.length) {
      const target = enemies.reduce((a, b) => (b.units + (b.owner === ME ? 3 : 0) < a.units + (a.owner === ME ? 3 : 0) ? b : a));
      if (from.units > target.units + 4 || from.units >= CAP - 2) toggleLine(g, from, target);
    } else {
      const front = near.find((t) => neighbors(g, t).some((n) => n.owner !== owner));
      if (front && from.units > 12) toggleLine(g, from, front);
    }
  }
}

const owners = (g) => new Set([...g.towers.map((t) => t.owner), ...g.units.map((u) => u.owner)]);

export function step(g, dt) {
  const ev = [];
  g.t += dt;
  g.msgT = Math.max(0, (g.msgT || 0) - dt);
  if (g.over) return ev;
  if (g.result) {
    g.resultT -= dt;
    if (g.resultT <= 0) {
      if (g.duel) { g.over = true; return ev; }
      // one level per run: the level picker opens the next one
      g.won = g.result === 'win';
      g.over = true;
    }
    return ev;
  }
  if (g.banner > 0) { g.banner -= dt; return ev; }
  const L = g.duel ? { cpuGrow: GROW_EVERY, think: 1e9 } : LEVELS[g.level];
  g.levelT += dt;
  // towers grow (neutral ones don't; the computer grows slower early on)
  for (const t of g.towers) {
    if (t.owner === NEUTRAL || t.units >= CAP) continue;
    t.grow += dt;
    const every = t.owner === ME || g.duel ? GROW_EVERY : L.cpuGrow;
    if (t.grow >= every) { t.grow = 0; t.units += 1; }
  }
  // lines send one guy at a time
  for (const l of g.lines) {
    const from = g.towers[l.from];
    l.t += dt;
    if (l.t >= SEND_EVERY && from.units > KEEP) {
      l.t = 0;
      from.units -= 1;
      g.units.push({ owner: l.owner, from: l.from, to: l.to, p: 0 });
    }
  }
  // walk along the road
  for (const u of g.units) {
    const a = g.towers[u.from]; const b = g.towers[u.to];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    u.p += (UNIT_SPEED * dt) / len;
    const p = Math.min(1, u.p);
    // two-way traffic keeps to its own side of the road
    const side = u.from < u.to ? 1 : -1;
    const nx = -(b.y - a.y) / len; const ny = (b.x - a.x) / len;
    u.x = a.x + (b.x - a.x) * p + nx * 6 * side;
    u.y = a.y + (b.y - a.y) * p + ny * 6 * side;
    if (len * (1 - u.p) < 26) { u.done = true; const e = arrive(g, u, b); if (e && !ev.includes(e)) ev.push(e); }
  }
  // guys from different teams that meet on a road knock each other out
  for (const u of g.units) {
    if (u.done) continue;
    for (const v of g.units) {
      if (v === u || v.done || v.owner === u.owner) continue;
      const sameRoad = (u.from === v.to && u.to === v.from) || (u.from === v.from && u.to === v.to);
      if (sameRoad && Math.hypot(u.x - v.x, u.y - v.y) < 16) { u.done = true; v.done = true; if (!ev.includes('pop')) ev.push('pop'); break; }
    }
  }
  g.units = g.units.filter((u) => !u.done);
  // computer turns
  g.aiT -= dt;
  if (g.aiT <= 0) {
    g.aiT = L.think * (0.8 + g.rnd() * 0.4);
    for (const c of g.cpu) think(g, c);
  }
  // live: knock the other kid out, or have the most towers when time runs out
  if (g.duel) {
    const alive = owners(g);
    const count = (o) => g.towers.filter((t) => t.owner === o).length;
    const troops = (o) => g.towers.filter((t) => t.owner === o).reduce((n, t) => n + t.units, 0) + g.units.filter((u) => u.owner === o).length;
    let winner = null;
    if (!alive.has(1)) winner = 2;
    else if (!alive.has(2)) winner = 1;
    else if (g.levelT >= DUEL_TIME) winner = count(1) !== count(2) ? (count(1) > count(2) ? 1 : 2) : troops(1) === troops(2) ? 0 : troops(1) > troops(2) ? 1 : 2;
    if (winner != null) { g.result = winner === 0 ? 'tie' : `win${winner}`; g.winner = winner; g.resultT = 2.5; ev.push('win'); }
    return ev;
  }
  // win or lose
  const alive = owners(g);
  if (!alive.has(ME)) { g.result = 'lose'; g.resultT = 2; ev.push('bonk'); }
  else if (!g.cpu.some((c) => alive.has(c))) {
    g.result = 'win';
    g.resultT = 2;
    g.score += 150 + Math.max(0, Math.round(150 - g.levelT));
    ev.push('win');
  }
  return ev;
}
