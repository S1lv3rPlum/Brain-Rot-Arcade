// Ohio Survivors: walk around; your weapons fire on their own. Brain Rot
// critters pour in from every side. Grab the XP gems, level up, pick an
// upgrade. Survive 5 minutes (the Ohio Final Boss shows up at 4:00).
export const W = 480;
export const H = 800;
export const WIN_TIME = 300;
export const BOSS_TIME = 240;
export const MAX_ENEMIES = 220;
export const MAX_WEAPONS = 4;
export const MAX_LV = 5;

export const WEAPONS = {
  fry: { name: 'Fry Toss', emoji: '🍟', about: 'Throws fries at the closest critter' },
  nuggets: { name: 'Nugget Orbit', emoji: '🍗', about: 'Nuggets spin around you' },
  aura: { name: 'Aura Field', emoji: '✨', about: 'Hurts critters that get close' },
  zap: { name: 'Rizz Zap', emoji: '⚡', about: 'Zaps random critters nearby' },
  sauce: { name: 'Sauce Splash', emoji: '🥫', about: 'Sticky puddles that hurt and slow' },
};
export const PASSIVES = {
  speed: { name: 'Zoomies', emoji: '👟', about: 'Walk 10% faster' },
  hp: { name: 'Big Snack', emoji: '❤️', about: '+20 max health (and heal 20)' },
  magnet: { name: 'Gem Magnet', emoji: '🧲', about: 'Grab gems from farther away' },
  might: { name: 'Sigma Power', emoji: '💪', about: '+15% damage' },
  haste: { name: 'Speedrun', emoji: '⏩', about: 'Weapons fire 10% faster' },
  regen: { name: 'Snack Break', emoji: '🧃', about: 'Heal a little every second' },
};

export const ENEMIES = {
  gnome: { name: 'Ohio Gnome', hp: 8, spd: 52, r: 13, dmg: 8, xp: 1, color: '#ff5c5c', from: 0 },
  bat: { name: 'Mewing Bat', hp: 6, spd: 95, r: 10, dmg: 6, xp: 1, color: '#b06cff', from: 50 },
  blob: { name: 'Sus Blob', hp: 30, spd: 40, r: 18, dmg: 12, xp: 3, color: '#ffb02e', from: 110 },
  golem: { name: 'Gyatt Golem', hp: 90, spd: 34, r: 24, dmg: 16, xp: 8, color: '#8a8598', from: 170 },
  boss: { name: 'Ohio Final Boss', hp: 2600, spd: 46, r: 46, dmg: 26, xp: 60, color: '#ff3ea5', from: 1e9 },
};

export const STAGES = [
  { at: 0, name: 'Gnome Garden', note: 'Walk around. Your weapons fire on their own!' },
  { at: 50, name: 'Bat Swarm', note: 'Mewing Bats are fast!' },
  { at: 110, name: 'Sus Blobs', note: 'Big and tough' },
  { at: 170, name: 'Golem Time', note: 'The Gyatt Golems are coming' },
  { at: BOSS_TIME, name: 'FINAL BOSS', note: 'Beat it, or survive to 5:00!' },
];

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function newGame(rnd = Math.random) {
  return {
    rnd, t: 0, over: false, won: false, score: 0, kills: 0, stage: 0, stageT: 2.6,
    p: { x: 0, y: 0, hp: 150, max: 150, speed: 150, magnet: 80, might: 1, haste: 1, regen: 0, hurt: 0, face: 1 },
    move: { x: 0, y: 0 }, level: 1, xp: 0, need: 5,
    weapons: [{ id: 'fry', lv: 1, cd: 0 }], passives: {},
    enemies: [], shots: [], gems: [], puddles: [], zaps: [], pops: [], snacks: [],
    spawnAcc: 0, bossOut: false, phase: 'play', choices: null, nextId: 1,
  };
}

export const weapon = (g, id) => g.weapons.find((w) => w.id === id);

// ---------- level-up choices ----------
export function makeChoices(g) {
  const opts = [];
  for (const w of g.weapons) if (w.lv < MAX_LV) opts.push({ kind: 'weapon', id: w.id, lv: w.lv + 1 });
  if (g.weapons.length < MAX_WEAPONS) for (const id of Object.keys(WEAPONS)) if (!weapon(g, id)) opts.push({ kind: 'weapon', id, lv: 1 });
  for (const id of Object.keys(PASSIVES)) if ((g.passives[id] || 0) < MAX_LV) opts.push({ kind: 'passive', id, lv: (g.passives[id] || 0) + 1 });
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(g.rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  // early on, lean toward a new weapon so kids see more cool stuff
  const pick = opts.slice(0, 3);
  if (g.weapons.length < 3 && !pick.some((o) => o.kind === 'weapon' && o.lv === 1)) {
    const nw = opts.find((o) => o.kind === 'weapon' && o.lv === 1);
    if (nw) pick[2] = nw;
  }
  return pick.length ? pick : [{ kind: 'heal', id: 'heal', lv: 1 }];
}

export function choose(g, i) {
  const c = g.choices?.[i];
  if (!c || g.phase !== 'pick') return false;
  if (c.kind === 'weapon') {
    const w = weapon(g, c.id);
    if (w) w.lv = c.lv; else g.weapons.push({ id: c.id, lv: 1, cd: 0 });
  } else if (c.kind === 'passive') {
    g.passives[c.id] = c.lv;
    const p = g.p;
    if (c.id === 'speed') p.speed *= 1.1;
    if (c.id === 'hp') { p.max += 20; p.hp = Math.min(p.max, p.hp + 20); }
    if (c.id === 'magnet') p.magnet *= 1.3;
    if (c.id === 'might') p.might += 0.15;
    if (c.id === 'haste') p.haste *= 0.9;
    if (c.id === 'regen') p.regen += 0.6;
  } else g.p.hp = Math.min(g.p.max, g.p.hp + 40);
  g.choices = null;
  g.phase = 'play';
  return true;
}

// ---------- spawning ----------
function spawn(g, type) {
  const E = ENEMIES[type];
  const a = g.rnd() * Math.PI * 2;
  const d = 460 + g.rnd() * 80;
  const scale = type === 'boss' ? 1 : 1 + g.t / 140;
  g.enemies.push({ id: g.nextId++, type, x: g.p.x + Math.cos(a) * d, y: g.p.y + Math.sin(a) * d, hp: E.hp * scale, max: E.hp * scale, slow: 0, hitBy: {}, flash: 0 });
}

function pickType(g) {
  const ok = Object.entries(ENEMIES).filter(([, e]) => e.from <= g.t);
  // newer critters are rarer at first
  const weights = ok.map(([, e]) => 1 / (1 + Math.max(0, 60 - (g.t - e.from)) / 20));
  let r = g.rnd() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ok.length; i++) { r -= weights[i]; if (r <= 0) return ok[i][0]; }
  return 'gnome';
}

// ---------- damage ----------
function hit(g, e, dmg, ev) {
  e.hp -= dmg * g.p.might;
  e.flash = 0.1;
  if (e.hp <= 0 && !e.dead) {
    e.dead = true;
    g.kills += 1;
    const E = ENEMIES[e.type];
    g.gems.push({ x: e.x, y: e.y, v: E.xp });
    if (g.rnd() < 0.015) g.snacks.push({ x: e.x + 10, y: e.y });
    g.pops.push({ x: e.x, y: e.y, t: 0.35, color: E.color, r: E.r });
    if (e.type === 'boss') { g.bossDown = true; ev.push('line'); } else if (!ev.includes('pop')) ev.push('pop');
  }
}

function nearest(g, x, y, maxD = Infinity, skip) {
  let best = null; let bd = maxD;
  for (const e of g.enemies) {
    if (e.dead || skip?.has(e.id)) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function fireWeapons(g, dt, ev) {
  const p = g.p;
  for (const w of g.weapons) {
    w.cd -= dt;
    if (w.id === 'fry' && w.cd <= 0) {
      w.cd = 0.85 * p.haste;
      const n = w.lv >= 5 ? 3 : w.lv >= 3 ? 2 : 1;
      const used = new Set();
      for (let i = 0; i < n; i++) {
        const t = nearest(g, p.x, p.y, 520, used) || nearest(g, p.x, p.y, 520);
        if (!t) break;
        used.add(t.id);
        const a = Math.atan2(t.y - p.y, t.x - p.x);
        g.shots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, dmg: 9 + 3 * w.lv, life: 1.3, pierce: w.lv >= 4 ? 2 : 1, hitIds: [] });
      }
      if (g.shots.length && !ev.includes('shoot')) ev.push('shoot');
    }
    if (w.id === 'zap' && w.cd <= 0) {
      w.cd = 1.6 * p.haste;
      const used = new Set();
      for (let i = 0; i < w.lv; i++) {
        const near = g.enemies.filter((e) => !e.dead && !used.has(e.id) && dist(e, p) < 300);
        if (!near.length) break;
        const t = near[Math.floor(g.rnd() * near.length)];
        used.add(t.id);
        g.zaps.push({ x1: p.x, y1: p.y, x2: t.x, y2: t.y, t: 0.15 });
        hit(g, t, 18 + 6 * w.lv, ev);
      }
    }
    if (w.id === 'sauce' && w.cd <= 0) {
      w.cd = 2.6 * p.haste;
      for (let i = 0; i < (w.lv >= 4 ? 2 : 1); i++) {
        const t = nearest(g, p.x + (g.rnd() - 0.5) * 200, p.y + (g.rnd() - 0.5) * 200, 350);
        g.puddles.push({ x: t ? t.x : p.x, y: t ? t.y : p.y, r: 46 + w.lv * 6, life: 3.2, tick: 0, dmg: 4 + 2 * w.lv });
      }
    }
    if (w.id === 'aura') {
      w.cd -= 0;
      w.tick = (w.tick || 0) - dt;
      if (w.tick <= 0) {
        w.tick = 0.45;
        const R = 54 + 10 * w.lv;
        for (const e of g.enemies) if (!e.dead && dist(e, p) < R + ENEMIES[e.type].r) hit(g, e, 3 + 2 * w.lv, ev);
      }
    }
    if (w.id === 'nuggets') {
      const n = w.lv + 1;
      const R = 68 + 6 * w.lv;
      w.ang = (w.ang || 0) + dt * 3.2;
      for (let i = 0; i < n; i++) {
        const a = w.ang + (i / n) * Math.PI * 2;
        const ox = p.x + Math.cos(a) * R; const oy = p.y + Math.sin(a) * R;
        for (const e of g.enemies) {
          if (e.dead || Math.hypot(e.x - ox, e.y - oy) > ENEMIES[e.type].r + 12) continue;
          if ((e.hitBy.nug || 0) > g.t) continue;
          e.hitBy.nug = g.t + 0.45;
          hit(g, e, 6 + 2 * w.lv, ev);
        }
      }
    }
  }
}

export const orbitSpots = (g) => {
  const w = weapon(g, 'nuggets');
  if (!w) return [];
  const n = w.lv + 1; const R = 68 + 6 * w.lv;
  return Array.from({ length: n }, (_, i) => { const a = (w.ang || 0) + (i / n) * Math.PI * 2; return { x: g.p.x + Math.cos(a) * R, y: g.p.y + Math.sin(a) * R }; });
};
export const auraRadius = (g) => { const w = weapon(g, 'aura'); return w ? 54 + 10 * w.lv : 0; };

// ---------- main step ----------
export function step(g, dt) {
  const ev = [];
  if (g.over || g.phase !== 'play') return ev;
  g.t += dt;
  g.stageT = Math.max(0, g.stageT - dt);
  let si = 0;
  for (let k = 0; k < STAGES.length; k++) if (g.t >= STAGES[k].at) si = k;
  if (si > g.stage) { g.stage = si; g.stageT = 2.6; ev.push('win'); }
  const p = g.p;
  // move
  const m = g.move;
  const len = Math.hypot(m.x, m.y);
  if (len > 0.05) {
    const k = Math.min(1, len);
    p.x += (m.x / len) * p.speed * k * dt;
    p.y += (m.y / len) * p.speed * k * dt;
    if (Math.abs(m.x) > 0.1) p.face = Math.sign(m.x);
  }
  p.hp = Math.min(p.max, p.hp + p.regen * dt);
  p.hurt = Math.max(0, p.hurt - dt);
  // spawn
  if (!g.bossOut && g.t >= BOSS_TIME) { g.bossOut = true; spawn(g, 'boss'); ev.push('boom'); }
  g.spawnAcc += dt * (1 + g.t * 0.027);
  while (g.spawnAcc >= 1) {
    g.spawnAcc -= 1;
    if (g.enemies.length < MAX_ENEMIES) spawn(g, pickType(g));
  }
  fireWeapons(g, dt, ev);
  // shots
  for (const s of g.shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    for (const e of g.enemies) {
      if (e.dead || s.life <= 0 || s.hitIds.includes(e.id)) continue;
      if (Math.hypot(e.x - s.x, e.y - s.y) < ENEMIES[e.type].r + 6) {
        hit(g, e, s.dmg, ev);
        s.hitIds.push(e.id);
        s.pierce -= 1;
        if (s.pierce <= 0) s.life = 0;
      }
    }
  }
  g.shots = g.shots.filter((s) => s.life > 0);
  // puddles
  for (const pd of g.puddles) {
    pd.life -= dt; pd.tick -= dt;
    const tickNow = pd.tick <= 0;
    if (tickNow) pd.tick = 0.4;
    for (const e of g.enemies) {
      if (e.dead || dist(e, pd) > pd.r) continue;
      e.slow = 0.3;
      if (tickNow) hit(g, e, pd.dmg, ev);
    }
  }
  g.puddles = g.puddles.filter((pd) => pd.life > 0);
  g.zaps = g.zaps.filter((z) => (z.t -= dt) > 0);
  g.pops = g.pops.filter((q) => (q.t -= dt) > 0);
  // enemies walk at you; a light shove keeps them from stacking
  let touching = 0;
  const cell = 40; const grid = new Map();
  for (const e of g.enemies) {
    if (e.dead) continue;
    const key = `${Math.floor(e.x / cell)},${Math.floor(e.y / cell)}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(e);
  }
  for (const e of g.enemies) {
    if (e.dead) continue;
    const E = ENEMIES[e.type];
    const a = Math.atan2(p.y - e.y, p.x - e.x);
    const sp = E.spd * (e.slow > 0 ? 0.5 : 1);
    e.slow = Math.max(0, e.slow - dt);
    e.flash = Math.max(0, e.flash - dt);
    e.x += Math.cos(a) * sp * dt; e.y += Math.sin(a) * sp * dt;
    const cx = Math.floor(e.x / cell); const cy = Math.floor(e.y / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const o of grid.get(`${cx + i},${cy + j}`) || []) {
        if (o === e || o.dead) continue;
        const dx = e.x - o.x; const dy = e.y - o.y; const d = Math.hypot(dx, dy);
        const min = E.r + ENEMIES[o.type].r;
        if (d > 0 && d < min) { const push = ((min - d) / d) * 0.25; e.x += dx * push; e.y += dy * push; }
      }
    }
    const d = dist(e, p);
    if (d < E.r + 14) touching += E.dmg;
    // way off screen? bring it back around
    if (d > 900 && e.type !== 'boss') { const b = g.rnd() * Math.PI * 2; e.x = p.x + Math.cos(b) * 480; e.y = p.y + Math.sin(b) * 480; }
  }
  if (touching > 0) {
    // a crowd hurts, but never all at once
    p.hp -= Math.min(touching, 30) * 0.8 * dt;
    if (p.hurt <= 0) { p.hurt = 0.4; ev.push('bonk'); }
  }
  g.enemies = g.enemies.filter((e) => !e.dead);
  // gems fly to you
  for (const gm of g.gems) {
    const d = dist(gm, p);
    if (d < p.magnet || gm.pull) {
      gm.pull = true;
      const a = Math.atan2(p.y - gm.y, p.x - gm.x);
      gm.x += Math.cos(a) * 420 * dt; gm.y += Math.sin(a) * 420 * dt;
    }
    if (d < 18) { gm.got = true; g.xp += gm.v; }
  }
  g.gems = g.gems.filter((gm) => !gm.got);
  if (g.gems.length > 300) { const extra = g.gems.splice(0, g.gems.length - 300); g.gems[0].v += extra.reduce((n, x) => n + x.v, 0); }
  for (const sn of g.snacks) if (dist(sn, p) < 24) { sn.got = true; p.hp = Math.min(p.max, p.hp + 30); ev.push('coin'); }
  g.snacks = g.snacks.filter((sn) => !sn.got);
  // level up?
  if (g.xp >= g.need) {
    g.xp -= g.need;
    g.level += 1;
    g.need = Math.round(5 + g.level * 4 + g.level * g.level * 0.35);
    g.choices = makeChoices(g);
    g.phase = 'pick';
    ev.push('win');
  }
  g.score = Math.round(g.kills * 2 + g.t * 2 + (g.won ? 500 : 0));
  // end
  if (g.bossDown || g.t >= WIN_TIME) { g.won = true; g.over = true; g.score += 500; ev.push('line'); }
  else if (p.hp <= 0) { p.hp = 0; g.over = true; ev.push('boom'); }
  return ev;
}
