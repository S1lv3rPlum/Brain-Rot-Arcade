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
export const REVIVE_TIME = 2;
export const REVIVE_RANGE = 60;
export const PICK_WAIT = 15;

function makePlayer(id, x = 0) {
  return {
    id, p: { x, y: 0, hp: 150, max: 150, speed: 150, magnet: 80, might: 1, haste: 1, regen: 0, hurt: 0, face: 1 },
    move: { x: 0, y: 0 }, weapons: [{ id: 'fry', lv: 1, cd: 0 }], passives: {}, choices: null, down: false, revive: 0,
  };
}

// players: ids of the kids (solo: one). In co-op, a kid who runs out of
// health is knocked down; a teammate standing next to them brings them back.
export function newGame(rnd = Math.random, players = ['me']) {
  const pls = players.map((id, i) => makePlayer(id, players.length > 1 ? (i ? 40 : -40) : 0));
  return {
    rnd, t: 0, over: false, won: false, score: 0, kills: 0, stage: 0, stageT: 2.6,
    pls, coop: pls.length > 1, level: 1, xp: 0, need: 5,
    enemies: [], shots: [], gems: [], puddles: [], zaps: [], pops: [], snacks: [],
    spawnAcc: 0, bossOut: false, phase: 'play', pickT: 0, nextId: 1,
    // solo shortcuts: player 1's things
    get p() { return this.pls[0].p; },
    get weapons() { return this.pls[0].weapons; },
    get passives() { return this.pls[0].passives; },
    get move() { return this.pls[0].move; },
    set move(v) { this.pls[0].move = v; },
    get choices() { return this.pls[0].choices; },
    set choices(v) { this.pls[0].choices = v; },
  };
}

export const playerOf = (g, id) => g.pls.find((pl) => pl.id === id);
const plOf = (g, pl) => pl || g.pls[0];
// weapon(g, id) for solo, weapon(player, id) for a co-op player
export const weapon = (who, id) => (who.pls ? who.pls[0] : who).weapons.find((w) => w.id === id);

// ---------- level-up choices ----------
export function makeChoices(g, pl) {
  pl = plOf(g, pl);
  const opts = [];
  for (const w of pl.weapons) if (w.lv < MAX_LV) opts.push({ kind: 'weapon', id: w.id, lv: w.lv + 1 });
  if (pl.weapons.length < MAX_WEAPONS) for (const id of Object.keys(WEAPONS)) if (!weapon(pl, id)) opts.push({ kind: 'weapon', id, lv: 1 });
  for (const id of Object.keys(PASSIVES)) if ((pl.passives[id] || 0) < MAX_LV) opts.push({ kind: 'passive', id, lv: (pl.passives[id] || 0) + 1 });
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(g.rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  // early on, lean toward a new weapon so kids see more cool stuff
  const pick = opts.slice(0, 3);
  if (pl.weapons.length < 3 && !pick.some((o) => o.kind === 'weapon' && o.lv === 1)) {
    const nw = opts.find((o) => o.kind === 'weapon' && o.lv === 1);
    if (nw) pick[2] = nw;
  }
  return pick.length ? pick : [{ kind: 'heal', id: 'heal', lv: 1 }];
}

// Pick card i. The game carries on once every kid has picked.
export function choose(g, i, pl) {
  pl = plOf(g, pl);
  const c = pl.choices?.[i];
  if (!c || g.phase !== 'pick') return false;
  const p = pl.p;
  if (c.kind === 'weapon') {
    const w = weapon(pl, c.id);
    if (w) w.lv = c.lv; else pl.weapons.push({ id: c.id, lv: 1, cd: 0 });
  } else if (c.kind === 'passive') {
    pl.passives[c.id] = c.lv;
    if (c.id === 'speed') p.speed *= 1.1;
    if (c.id === 'hp') { p.max += 20; p.hp = Math.min(p.max, p.hp + 20); }
    if (c.id === 'magnet') p.magnet *= 1.3;
    if (c.id === 'might') p.might += 0.15;
    if (c.id === 'haste') p.haste *= 0.9;
    if (c.id === 'regen') p.regen += 0.6;
  } else p.hp = Math.min(p.max, p.hp + 40);
  pl.choices = null;
  if (g.pls.every((x) => !x.choices)) g.phase = 'play';
  return true;
}

const alive = (g) => g.pls.filter((pl) => !pl.down);
function nearestPlayer(g, x, y) {
  let best = null; let bd = Infinity;
  for (const pl of alive(g)) { const d = Math.hypot(pl.p.x - x, pl.p.y - y); if (d < bd) { bd = d; best = pl; } }
  return best || g.pls[0];
}

// ---------- spawning ----------
function spawn(g, type) {
  const E = ENEMIES[type];
  const up = alive(g);
  const c = (up[Math.floor(g.rnd() * up.length)] || g.pls[0]).p;
  const a = g.rnd() * Math.PI * 2;
  const d = 460 + g.rnd() * 80;
  const scale = type === 'boss' ? (g.coop ? 1.6 : 1) : 1 + g.t / 140;
  g.enemies.push({ id: g.nextId++, type, x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, hp: E.hp * scale, max: E.hp * scale, slow: 0, hitBy: {}, flash: 0 });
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
// pl: whose weapon it is (their Sigma Power counts). Fries and sauce already
// carry their thrower's power, so they come in without a player.
function hit(g, e, dmg, ev, pl) {
  e.hp -= dmg * (pl ? pl.p.might : 1);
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

function fireWeapons(g, pl, dt, ev) {
  const p = pl.p;
  for (const w of pl.weapons) {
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
        g.shots.push({ x: p.x, y: p.y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, dmg: (9 + 3 * w.lv) * p.might, life: 1.3, pierce: w.lv >= 4 ? 2 : 1, hitIds: [] });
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
        hit(g, t, 18 + 6 * w.lv, ev, pl);
      }
    }
    if (w.id === 'sauce' && w.cd <= 0) {
      w.cd = 2.6 * p.haste;
      for (let i = 0; i < (w.lv >= 4 ? 2 : 1); i++) {
        const t = nearest(g, p.x + (g.rnd() - 0.5) * 200, p.y + (g.rnd() - 0.5) * 200, 350);
        g.puddles.push({ x: t ? t.x : p.x, y: t ? t.y : p.y, r: 46 + w.lv * 6, life: 3.2, tick: 0, dmg: (4 + 2 * w.lv) * p.might });
      }
    }
    if (w.id === 'aura') {
      w.cd -= 0;
      w.tick = (w.tick || 0) - dt;
      if (w.tick <= 0) {
        w.tick = 0.45;
        const R = 54 + 10 * w.lv;
        for (const e of g.enemies) if (!e.dead && dist(e, p) < R + ENEMIES[e.type].r) hit(g, e, 3 + 2 * w.lv, ev, pl);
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
          const key = `nug${pl.id}`;
          if ((e.hitBy[key] || 0) > g.t) continue;
          e.hitBy[key] = g.t + 0.45;
          hit(g, e, 6 + 2 * w.lv, ev, pl);
        }
      }
    }
  }
}

export const orbitSpots = (g, pl) => {
  pl = plOf(g, pl);
  const w = weapon(pl, 'nuggets');
  if (!w) return [];
  const n = w.lv + 1; const R = 68 + 6 * w.lv;
  return Array.from({ length: n }, (_, i) => { const a = (w.ang || 0) + (i / n) * Math.PI * 2; return { x: pl.p.x + Math.cos(a) * R, y: pl.p.y + Math.sin(a) * R }; });
};
export const auraRadius = (g, pl) => { const w = weapon(plOf(g, pl), 'aura'); return w ? 54 + 10 * w.lv : 0; };

// ---------- main step ----------
// local: in co-op, the ids of kids whose movement comes from their own device
// (their position is set from outside); everyone else moves by g.pls[i].move.
export function step(g, dt, local = null) {
  const ev = [];
  if (g.over) return ev;
  if (g.phase === 'pick') {
    // co-op: don't wait forever for a kid who wandered off
    if (g.coop) { g.pickT += dt; if (g.pickT >= PICK_WAIT) for (const pl of g.pls) if (pl.choices) choose(g, 0, pl); }
    return ev;
  }
  g.t += dt;
  g.stageT = Math.max(0, g.stageT - dt);
  let si = 0;
  for (let k = 0; k < STAGES.length; k++) if (g.t >= STAGES[k].at) si = k;
  if (si > g.stage) { g.stage = si; g.stageT = 2.6; ev.push('win'); }
  for (const pl of g.pls) {
    const p = pl.p;
    p.hurt = Math.max(0, p.hurt - dt);
    if (pl.down) continue;
    if (!local?.includes(pl.id)) {
      const m = pl.move;
      const len = Math.hypot(m.x, m.y);
      if (len > 0.05) {
        const k = Math.min(1, len);
        p.x += (m.x / len) * p.speed * k * dt;
        p.y += (m.y / len) * p.speed * k * dt;
        if (Math.abs(m.x) > 0.1) p.face = Math.sign(m.x);
      }
    }
    p.hp = Math.min(p.max, p.hp + p.regen * dt);
  }
  // spawn
  if (!g.bossOut && g.t >= BOSS_TIME) { g.bossOut = true; spawn(g, 'boss'); ev.push('boom'); }
  g.spawnAcc += dt * (1 + g.t * 0.027);
  while (g.spawnAcc >= 1) {
    g.spawnAcc -= 1;
    if (g.enemies.length < MAX_ENEMIES) spawn(g, pickType(g));
  }
  for (const pl of alive(g)) fireWeapons(g, pl, dt, ev);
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
  // enemies walk at the closest kid; a light shove keeps them from stacking
  const touching = new Map();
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
    const target = nearestPlayer(g, e.x, e.y);
    const p = target.p;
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
    if (d < E.r + 14 && !target.down) touching.set(target, (touching.get(target) || 0) + E.dmg);
    // way off screen? bring it back around
    if (d > 900 && e.type !== 'boss') { const b = g.rnd() * Math.PI * 2; e.x = p.x + Math.cos(b) * 480; e.y = p.y + Math.sin(b) * 480; }
  }
  for (const [pl, dmg] of touching) {
    // a crowd hurts, but never all at once
    pl.p.hp -= Math.min(dmg, 30) * 0.8 * dt;
    if (pl.p.hurt <= 0) { pl.p.hurt = 0.4; ev.push(g.coop ? `bonk:${pl.id}` : 'bonk'); }
  }
  g.enemies = g.enemies.filter((e) => !e.dead);
  // gems fly to whoever is closest (the team shares the XP)
  for (const gm of g.gems) {
    const pl = nearestPlayer(g, gm.x, gm.y);
    const p = pl.p;
    const d = dist(gm, p);
    if (d < p.magnet || gm.pull) {
      gm.pull = true;
      const a = Math.atan2(p.y - gm.y, p.x - gm.x);
      gm.x += Math.cos(a) * 420 * dt; gm.y += Math.sin(a) * 420 * dt;
    }
    if (d < 18 && !pl.down) { gm.got = true; g.xp += gm.v; }
  }
  g.gems = g.gems.filter((gm) => !gm.got);
  if (g.gems.length > 300) { const extra = g.gems.splice(0, g.gems.length - 300); g.gems[0].v += extra.reduce((n, x) => n + x.v, 0); }
  for (const sn of g.snacks) for (const pl of alive(g)) if (!sn.got && dist(sn, pl.p) < 24) { sn.got = true; pl.p.hp = Math.min(pl.p.max, pl.p.hp + 30); ev.push('coin'); }
  g.snacks = g.snacks.filter((sn) => !sn.got);
  // level up?
  if (g.xp >= g.need) {
    g.xp -= g.need;
    g.level += 1;
    g.need = Math.round(5 + g.level * 4 + g.level * g.level * 0.35);
    // everyone picks a card (a kid who's down gets back up a little)
    for (const pl of g.pls) pl.choices = makeChoices(g, pl);
    g.phase = 'pick';
    g.pickT = 0;
    ev.push('win');
  }
  g.score = Math.round(g.kills * 2 + g.t * 2 + (g.won ? 500 : 0));
  // knocked down, and getting back up
  for (const pl of g.pls) {
    if (!pl.down && pl.p.hp <= 0) {
      pl.p.hp = 0;
      if (!g.coop) { g.over = true; ev.push('boom'); return ev; }
      pl.down = true; pl.revive = 0; ev.push('boom');
    }
    if (pl.down) {
      const helper = alive(g).some((o) => o !== pl && dist(o.p, pl.p) < REVIVE_RANGE);
      pl.revive = helper ? pl.revive + dt : Math.max(0, pl.revive - dt);
      if (pl.revive >= REVIVE_TIME) { pl.down = false; pl.revive = 0; pl.p.hp = pl.p.max * 0.5; ev.push('win'); }
    }
  }
  // end
  if (g.bossDown || g.t >= WIN_TIME) { g.won = true; g.over = true; g.score += 500; ev.push('line'); }
  else if (!alive(g).length) { g.over = true; ev.push('boom'); }
  return ev;
}
