// Tower Takeover: drag from one of your towers to another tower to send half
// your team there. Beat the defenders to take it over. Take every tower to win.
// Solo against computer players, three levels.
export const W = 480;
export const H = 800;
export const ME = 1;
export const NEUTRAL = 0;
export const CAP = 60;
export const UNIT_SPEED = 90;

// Level maps: towers as [x, y, owner, units]. Owners: 1 = you, 2+ = computers.
export const LEVELS = [
  { cpu: [2], towers: [[110, 660, 1, 20], [370, 140, 2, 20], [240, 400, 0, 10], [90, 300, 0, 8], [390, 500, 0, 8], [240, 200, 0, 12], [240, 600, 0, 12]] },
  { cpu: [2], towers: [[90, 690, 1, 20], [390, 110, 2, 25], [240, 400, 0, 15], [90, 450, 0, 8], [390, 350, 0, 8], [90, 200, 0, 10], [390, 600, 0, 10], [240, 250, 0, 12], [240, 560, 0, 12]] },
  { cpu: [2, 3], towers: [[240, 700, 1, 22], [70, 110, 2, 20], [410, 110, 3, 20], [240, 420, 0, 15], [90, 330, 0, 8], [390, 330, 0, 8], [240, 230, 0, 12], [110, 560, 0, 10], [370, 560, 0, 10]] },
];

export function startLevel(g) {
  const L = LEVELS[g.level];
  g.towers = L.towers.map(([x, y, owner, units], i) => ({ id: i, x, y, owner, units, grow: 0 }));
  g.units = [];
  g.cpu = L.cpu;
  g.aiT = 2;
  g.levelT = 0;
  g.drag = null;
  g.banner = 1.4;
}

export function newGame(rnd = Math.random) {
  const g = { level: 0, score: 0, t: 0, over: false, rnd, result: null, resultT: 0 };
  startLevel(g);
  return g;
}

export const towerAt = (g, x, y) => g.towers.find((t) => Math.hypot(t.x - x, t.y - y) < 40);

export function send(g, from, to) {
  if (!from || !to || from === to || from.units < 2) return false;
  const n = Math.floor(from.units / 2);
  from.units -= n;
  for (let i = 0; i < n; i++) {
    g.units.push({ owner: from.owner, from: from.id, to: to.id, x: from.x, y: from.y, delay: i * 0.06, off: (i % 5) - 2 });
  }
  return true;
}

function arrive(g, u, tower) {
  if (tower.owner === u.owner) { tower.units += 1; return null; }
  tower.units -= 1;
  if (tower.units < 0) { tower.owner = u.owner; tower.units = 1; return u.owner === ME ? 'win' : 'bonk'; }
  return null;
}

// Simple computer player: attack a weak tower it can beat.
function think(g, owner) {
  const mine = g.towers.filter((t) => t.owner === owner);
  if (!mine.length) return;
  const from = mine.reduce((a, b) => (b.units > a.units ? b : a));
  const targets = g.towers.filter((t) => t.owner !== owner)
    .map((t) => ({ t, cost: t.units + Math.hypot(t.x - from.x, t.y - from.y) / 60 + (t.owner === ME ? -2 : 0) }))
    .sort((a, b) => a.cost - b.cost);
  const pick = targets.find(({ t }) => Math.floor(from.units / 2) > t.units + 2);
  if (pick) send(g, from, pick.t);
}

const owners = (g) => new Set([...g.towers.map((t) => t.owner), ...g.units.map((u) => u.owner)]);

export function step(g, dt) {
  const ev = [];
  g.t += dt;
  if (g.over) return ev;
  if (g.result) {
    g.resultT -= dt;
    if (g.resultT <= 0) {
      if (g.result === 'win' && g.level + 1 < LEVELS.length) { g.level += 1; g.result = null; startLevel(g); } else g.over = true;
    }
    return ev;
  }
  if (g.banner > 0) { g.banner -= dt; return ev; }
  g.levelT += dt;
  // towers grow (neutral ones don't)
  for (const t of g.towers) {
    if (t.owner === NEUTRAL || t.units >= CAP) continue;
    t.grow += dt;
    if (t.grow >= 0.9) { t.grow = 0; t.units += 1; }
  }
  // move units
  for (const u of g.units) {
    if (u.delay > 0) { u.delay -= dt; continue; }
    const to = g.towers[u.to];
    const dx = to.x - u.x;
    const dy = to.y - u.y;
    const d = Math.hypot(dx, dy);
    if (d < 20) { u.done = true; const e = arrive(g, u, to); if (e && !ev.includes(e)) ev.push(e); continue; }
    u.x += (dx / d) * UNIT_SPEED * dt;
    u.y += (dy / d) * UNIT_SPEED * dt;
  }
  g.units = g.units.filter((u) => !u.done);
  // computer turns
  g.aiT -= dt;
  if (g.aiT <= 0) {
    g.aiT = Math.max(1.2, 3 - g.level * 0.5) * (0.8 + g.rnd() * 0.4);
    for (const c of g.cpu) think(g, c);
  }
  // win or lose
  const alive = owners(g);
  if (!alive.has(ME)) { g.result = 'lose'; g.resultT = 2; ev.push('bonk'); }
  else if (!g.cpu.some((c) => alive.has(c))) {
    g.result = 'win';
    g.resultT = 2;
    g.score += 150 + Math.max(0, Math.round(120 - g.levelT));
    ev.push('win');
  }
  return ev;
}
