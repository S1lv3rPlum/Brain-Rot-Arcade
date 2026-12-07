// Pop Defense: place towers along the path to pop balloons before they get
// through. Each pop earns money; survive as many waves as you can.
export const W = 480;
export const H = 800;
export const MAP_BOTTOM = 620;
export const START_LIVES = 20;
export const START_MONEY = 200;
export const MAX_WAVE = 30;

// The winding path, as points.
export const PATH = [[-20, 140], [120, 140], [120, 300], [360, 300], [360, 150], [430, 150], [430, 470], [90, 470], [90, 560], [500, 560]];
const SEGS = PATH.slice(1).map((p, i) => {
  const a = PATH[i];
  return { a, b: p, len: Math.hypot(p[0] - a[0], p[1] - a[1]) };
});
export const PATH_LEN = SEGS.reduce((n, s) => n + s.len, 0);

export function pointAt(d) {
  let left = d;
  for (const s of SEGS) {
    if (left <= s.len) { const t = left / s.len; return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]; }
    left -= s.len;
  }
  return PATH[PATH.length - 1];
}

// distance from a point to the path (for placing towers)
export function distToPath(x, y) {
  let best = Infinity;
  for (const s of SEGS) {
    const [ax, ay] = s.a;
    const [bx, by] = s.b;
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (s.len * s.len)));
    best = Math.min(best, Math.hypot(x - (ax + (bx - ax) * t), y - (ay + (by - ay) * t)));
  }
  return best;
}

// Balloon layers: popping one layer reveals the next.
export const LAYERS = [
  { color: '#ff4f4f', speed: 85 },
  { color: '#3d9bff', speed: 110 },
  { color: '#3cbf3c', speed: 135 },
  { color: '#ffd23d', speed: 170 },
  { color: '#ff7ad8', speed: 195 },
];
export const BOSS = { color: '#7a5cff', speed: 40, hp: 30 }; // the Ohio Blimp

export const TOWERS = [
  { id: 'dart', name: 'Dart Nugget', cost: 100, range: 110, every: 0.7, dmg: 1, color: '#e0a043' },
  { id: 'tack', name: 'Tack Toaster', cost: 220, range: 80, every: 1.0, dmg: 1, color: '#ff5c8a', spray: 8 },
  { id: 'ice', name: 'Ice Pop', cost: 180, range: 90, every: 1.8, dmg: 0, color: '#8fe0ff', freeze: 1.4 },
  { id: 'bomb', name: 'Bomb Bean', cost: 320, range: 125, every: 1.4, dmg: 1, color: '#3a3450', splash: 48 },
];
export const towerDef = (id) => TOWERS.find((t) => t.id === id);
export const upgradeCost = (t) => Math.round(towerDef(t.kind).cost * 0.8 * t.level);
export const MAX_LEVEL = 3;

// What a wave sends: a list of [layer, delay]. Tuned so it gets tough fast:
// blue balloons from wave 2, green at 4, yellow at 6, pink at 8, and an Ohio
// Blimp every 5 waves. After that, waves keep getting bigger and faster.
export function waveList(n) {
  const list = [];
  const count = 12 + n * 6;
  const top = Math.min(LAYERS.length - 1, Math.floor(n / 2));
  for (let i = 0; i < count; i++) {
    const layer = Math.max(0, top - (i % (top + 1)));
    list.push({ layer, gap: Math.max(0.12, 0.65 - n * 0.05) });
  }
  if (n % 5 === 0) list.push({ boss: true, gap: 1.2 });
  return list;
}
export const bossHp = (wave) => BOSS.hp + wave * 4;
// past wave 4 every balloon moves a little faster each wave
export const waveSpeed = (wave) => 1 + Math.max(0, wave - 4) * 0.04;

export function newGame() {
  return {
    lives: START_LIVES, money: START_MONEY, wave: 0, score: 0, t: 0, over: false, won: false,
    balloons: [], towers: [], shots: [], booms: [], queue: [], spawnT: 0, between: 3, picked: 'dart', selected: null, msg: '', msgT: 0,
  };
}

export function sendWave(g) {
  if (g.queue.length || g.balloons.length || g.over) return false;
  g.wave += 1;
  g.queue = waveList(g.wave);
  g.spawnT = 0;
  g.between = 0;
  return true;
}

function say(g, msg) { g.msg = msg; g.msgT = 1.6; }

// Tap on the map: place the picked tower, or select an existing one.
export function tapMap(g, x, y) {
  if (g.over) return null;
  const hit = g.towers.find((t) => Math.hypot(t.x - x, t.y - y) < 22);
  if (hit) { g.selected = hit; return 'tap'; }
  g.selected = null;
  if (y > MAP_BOTTOM - 16 || y < 70) return null;
  const def = towerDef(g.picked);
  if (g.money < def.cost) { say(g, `Need $${def.cost}`); return 'bonk'; }
  if (distToPath(x, y) < 30) { say(g, 'Not on the path!'); return 'bonk'; }
  if (g.towers.some((t) => Math.hypot(t.x - x, t.y - y) < 40)) { say(g, 'Too close'); return 'bonk'; }
  g.money -= def.cost;
  g.towers.push({ kind: def.id, x, y, level: 1, cool: 0, aim: 0 });
  return 'tap';
}

export function upgrade(g) {
  const t = g.selected;
  if (!t || t.level >= MAX_LEVEL) return null;
  const cost = upgradeCost(t);
  if (g.money < cost) { say(g, `Need $${cost}`); return 'bonk'; }
  g.money -= cost;
  t.level += 1;
  return 'win';
}

export function sell(g) {
  const t = g.selected;
  if (!t) return null;
  g.money += Math.round(towerDef(t.kind).cost * 0.6 * t.level);
  g.towers = g.towers.filter((x) => x !== t);
  g.selected = null;
  return 'coin';
}

export const statsOf = (t) => {
  const d = towerDef(t.kind);
  const up = t.level - 1;
  return { range: d.range * (1 + up * 0.2), every: d.every * (1 - up * 0.2), dmg: d.dmg + (t.level >= 3 && d.dmg ? 1 : 0) };
};

function popLayer(g, b, dmg, ev) {
  if (b.boss) {
    b.hp -= dmg;
    g.score += dmg;
    g.money += dmg;
    if (b.hp <= 0) { b.dead = true; g.score += 50; g.money += 100; ev.push('win'); }
    return;
  }
  for (let i = 0; i < dmg && !b.dead; i++) {
    g.score += 1;
    // money only for popping a whole balloon, so towers stay precious
    if (b.layer === 0) { b.dead = true; g.money += 2; } else b.layer -= 1;
  }
  g.booms.push({ x: b.x, y: b.y, t: g.t });
  if (ev.length < 4) ev.push('pop');
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.msgT = Math.max(0, g.msgT - dt);
  // spawn
  if (g.queue.length) {
    g.spawnT -= dt;
    if (g.spawnT <= 0) {
      const next = g.queue.shift();
      g.spawnT = next.gap;
      g.balloons.push(next.boss ? { boss: true, hp: bossHp(g.wave), max: bossHp(g.wave), d: 0, slow: 0 } : { layer: next.layer, d: 0, slow: 0 });
    }
  } else if (!g.balloons.length && g.wave > 0) {
    // wave cleared
    if (g.between === 0) {
      g.money += 30 + g.wave * 5;
      g.score += 50;
      ev.push('win');
      if (g.wave >= MAX_WAVE) { g.won = true; g.over = true; return ev; }
    }
    g.between += dt;
    if (g.between > 4) sendWave(g);
  } else if (g.wave === 0) {
    g.between += dt;
  }
  // move
  for (const b of g.balloons) {
    const speed = b.boss ? BOSS.speed : LAYERS[b.layer].speed;
    b.slow = Math.max(0, b.slow - dt);
    b.d += speed * waveSpeed(g.wave) * (b.slow > 0 ? 0.45 : 1) * dt;
    [b.x, b.y] = pointAt(b.d);
    if (b.d >= PATH_LEN) {
      b.dead = true;
      g.lives -= b.boss ? 10 : b.layer + 1;
      ev.push('bonk');
      if (g.lives <= 0) { g.lives = 0; g.over = true; }
    }
  }
  // towers
  for (const t of g.towers) {
    const s = statsOf(t);
    const d = towerDef(t.kind);
    t.cool -= dt;
    if (t.cool > 0) continue;
    const inRange = g.balloons.filter((b) => !b.dead && Math.hypot(b.x - t.x, b.y - t.y) <= s.range);
    if (!inRange.length) continue;
    t.cool = s.every;
    if (d.freeze) {
      for (const b of inRange) if (!b.boss) b.slow = d.freeze;
      g.booms.push({ x: t.x, y: t.y, t: g.t, ring: s.range, color: d.color });
      continue;
    }
    const target = inRange.reduce((a, b) => (b.d > a.d ? b : a)); // the one furthest along
    t.aim = Math.atan2(target.y - t.y, target.x - t.x);
    if (d.spray) {
      for (let i = 0; i < d.spray; i++) {
        const a = (i / d.spray) * Math.PI * 2;
        g.shots.push({ x: t.x, y: t.y, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, life: s.range / 420, dmg: s.dmg, color: d.color });
      }
    } else {
      const a = t.aim;
      g.shots.push({ x: t.x, y: t.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: (s.range + 30) / 520, dmg: s.dmg, splash: d.splash, color: d.color });
    }
  }
  // shots
  for (const s of g.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    const b = g.balloons.find((x) => !x.dead && Math.hypot(x.x - s.x, x.y - s.y) < (x.boss ? 26 : 14));
    if (!b) continue;
    s.life = 0;
    if (s.splash) {
      for (const o of g.balloons) if (!o.dead && Math.hypot(o.x - s.x, o.y - s.y) < s.splash) popLayer(g, o, s.dmg, ev);
      g.booms.push({ x: s.x, y: s.y, t: g.t, ring: s.splash, color: '#ff9f43' });
      if (!ev.includes('boom')) ev.push('boom');
    } else popLayer(g, b, s.dmg, ev);
  }
  g.shots = g.shots.filter((s) => s.life > 0);
  g.balloons = g.balloons.filter((b) => !b.dead);
  g.booms = g.booms.filter((b) => g.t - b.t < 0.35);
  return ev;
}
