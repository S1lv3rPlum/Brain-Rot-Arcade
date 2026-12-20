// Mech Mayhem: the battle. A flat arena with cover; mechs on teams; robot
// waves with a giant boss every 5th wave (mega robots and silly kaiju).
// x/z is the ground, y is up (for jump jets and flying drones). Pure rules.
import { statsOf } from './parts.js';

export const HALF = 40;
const STEP = 1 / 60;
export const COVER = [
  { x: -14, z: -10, w: 3, d: 1.2, h: 3 }, { x: 14, z: -10, w: 3, d: 1.2, h: 3 },
  { x: -14, z: 12, w: 1.2, d: 3, h: 3 }, { x: 14, z: 12, w: 1.2, d: 3, h: 3 },
  { x: 0, z: -24, w: 5, d: 1.2, h: 3 }, { x: 0, z: 24, w: 5, d: 1.2, h: 3 },
  { x: -28, z: 0, w: 1.2, d: 5, h: 3 }, { x: 28, z: 0, w: 1.2, d: 5, h: 3 },
  { x: -26, z: -26, w: 2, d: 2, h: 4 }, { x: 26, z: 26, w: 2, d: 2, h: 4 }, { x: 26, z: -26, w: 2, d: 2, h: 4 }, { x: -26, z: 26, w: 2, d: 2, h: 4 },
];

// ---------------- robots and kaiju ----------------
// range: how close they like to get. shoot: what they fire.
export const BOTS = {
  drone: { name: 'Drone', hp: 22, r: 0.8, speed: 7, fly: 3, range: 14, cd: 1.2, shot: { dmg: 4, speed: 22 }, coins: 4, pts: 10 },
  walker: { name: 'Walker Bot', hp: 55, r: 1, speed: 3.8, range: 16, cd: 1.6, shot: { dmg: 8, speed: 20 }, coins: 6, pts: 15 },
  roller: { name: 'Roller Bomb', hp: 26, r: 0.8, speed: 8.5, range: 0, boom: 18, coins: 5, pts: 15 },
  tank: { name: 'Tank Bot', hp: 140, r: 1.6, speed: 2.4, range: 20, cd: 2.6, shot: { dmg: 15, speed: 16, splash: 2.5 }, coins: 12, pts: 30 },
  // bosses
  megabot: { name: 'MEGA BOT', hp: 900, r: 3.2, speed: 2.2, range: 20, cd: 1.6, shot: { dmg: 9, speed: 20, spread: 5 }, coins: 120, pts: 300, boss: true },
  duck: { name: 'GIANT RUBBER DUCK', hp: 1000, r: 3.4, speed: 2.6, range: 16, cd: 3, stomp: { dmg: 16, speed: 14 }, shot: { dmg: 6, speed: 12, spread: 3, bubble: true }, coins: 140, pts: 350, boss: true, kaiju: true },
  toast: { name: 'TOAST-ZILLA', hp: 1150, r: 3.4, speed: 2.4, range: 22, cd: 2.2, shot: { dmg: 14, speed: 15, splash: 3, toast: true, spread: 3 }, coins: 160, pts: 400, boss: true, kaiju: true },
};
const BOSSES = ['megabot', 'duck', 'toast'];
export const BOSS_EVERY = 5;

export function waveList(n, rnd) {
  if (n % BOSS_EVERY === 0) {
    const boss = BOSSES[(n / BOSS_EVERY - 1) % BOSSES.length];
    return [boss, ...Array.from({ length: Math.floor(n / 3) }, () => 'drone')];
  }
  const count = Math.min(26, 3 + Math.floor(n * 1.6));
  const pool = ['drone', 'walker', ...(n >= 2 ? ['roller'] : []), ...(n >= 3 ? ['tank'] : [])];
  return Array.from({ length: count }, () => pool[Math.floor(rnd() * pool.length)]);
}
export const scaleFor = (n) => 1 + 0.14 * (n - 1);

// ---------------- setup ----------------
// players: [{ id, build, levels, team }]
export function newBattle(players, rnd = Math.random, opts = {}) {
  const g = {
    rnd, t: 0, over: false, wave: 0, waveT: 2.5, toSpawn: [], spawnT: 0, kills: 0, score: 0, coins: 0, bossName: '',
    mechs: players.map((p, i) => makeMech(p, i, players.length)), bots: [], shots: [], rings: [], booms: [], beams: [], drops: [], pops: [],
    nextId: 100, waves: opts.waves !== false, events: [],
  };
  return g;
}
function makeMech(p, i, n) {
  const st = statsOf(p.build, p.levels);
  const x = n > 1 ? (i - (n - 1) / 2) * 5 : 0;
  return {
    id: p.id || `m${i}`, team: p.team || 0, build: p.build, st, x, z: p.z ?? 14, y: 0, vy: 0, yaw: Math.PI, aim: Math.PI, r: 1.3,
    hp: st.hp, max: st.hp, alive: true, cdL: 0, cdR: 0, cdG: 0, shieldT: 0, healT: 0, hurt: 0, target: null, beamL: null, beamR: null, firedL: 0, firedR: 0, jet: 0,
  };
}

// ---------------- helpers ----------------
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const inBox = (x, z, pad = 0) => COVER.some((b) => Math.abs(x - b.x) < b.w + pad && Math.abs(z - b.z) < b.d + pad);
function pushOut(o) {
  for (const b of COVER) {
    if ((o.y || 0) > b.h) continue;
    const cx = Math.max(b.x - b.w, Math.min(o.x, b.x + b.w)); const cz = Math.max(b.z - b.d, Math.min(o.z, b.z + b.d));
    let dx = o.x - cx; let dz = o.z - cz; const d = Math.hypot(dx, dz);
    if (d >= o.r) continue;
    if (d < 1e-6) { dx = o.x - b.x; dz = o.z - b.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; } else { dx /= d; dz /= d; }
    o.x = cx + dx * o.r; o.z = cz + dz * o.r;
  }
  o.x = Math.max(-HALF + o.r, Math.min(HALF - o.r, o.x)); o.z = Math.max(-HALF + o.r, Math.min(HALF - o.r, o.z));
}
const pop = (g, text, x, z, big) => { g.pops.push({ text, x, z, y: 3, t: big ? 2 : 1.2, big }); if (g.pops.length > 14) g.pops.shift(); };
// everyone on the other team, mechs and bots
function foes(g, team) {
  const out = [];
  for (const m of g.mechs) if (m.alive && m.team !== team) out.push(m);
  for (const b of g.bots) if (b.hp > 0 && b.team !== team) out.push(b);
  return out;
}
function nearestFoe(g, me, range) {
  let best = null; let bd = range;
  for (const f of foes(g, me.team)) { const d = dist2(me, f); if (d < bd) { bd = d; best = f; } }
  return best;
}

// ---------------- damage ----------------
export function hurt(g, who, dmg, from) {
  if (who.mech !== false && g.mechs.includes(who)) {
    if (!who.alive) return;
    if (who.shieldT > 0) { who.shieldHit = 0.2; return; }
    who.hp -= dmg; who.hurt = 0.25;
    if (who.hp <= 0) { who.hp = 0; who.alive = false; g.events.push({ type: 'down', id: who.id, by: from?.id }); pop(g, '💥 KO!', who.x, who.z, true); }
    return;
  }
  if (who.hp <= 0) return;
  who.hp -= dmg; who.hurt = 0.15;
  if (who.hp <= 0) {
    const B = BOTS[who.kind];
    g.kills += 1; g.coins += B.coins; g.score += B.pts;
    g.booms.push({ x: who.x, y: who.y, z: who.z, r: who.r * 2, t: 0.5 });
    pop(g, B.boss ? `💥 ${B.name} DOWN!` : `+${B.coins}🪙`, who.x, who.z, !!B.boss);
    if (!B.boss && g.rnd() < 0.15) g.drops.push({ id: g.nextId++, x: who.x, z: who.z, t: 15 });
    if (B.boss) g.bossName = '';
  }
}
function splash(g, x, z, r, dmg, team, from) {
  g.booms.push({ x, y: 0.5, z, r, t: 0.4 });
  for (const f of foes(g, team)) { const d = Math.hypot(f.x - x, f.z - z); if (d < r + f.r) hurt(g, f, dmg * (d < r * 0.5 ? 1 : 0.6), from); }
}

// ---------------- firing ----------------
function fire(g, m, w, side) {
  const t = m.target;
  const a = t ? Math.atan2(t.x - m.x, t.z - m.z) : m.aim;
  const sx = m.x + Math.cos(a) * (side === 'L' ? 1 : -1) * 0.9; const sz = m.z - Math.sin(a) * (side === 'L' ? 1 : -1) * 0.9;
  const sy = (m.y || 0) + 2.4;
  const add = (ang, extra = {}) => g.shots.push({
    id: g.nextId++, x: sx, y: sy, z: sz, vx: Math.sin(ang) * w.speed, vz: Math.cos(ang) * w.speed, vy: 0, dmg: w.dmg, splash: w.splash || 0, team: m.team, kind: w.kind, life: (w.range / w.speed) * 1.25, from: m.id, ...extra,
  });
  if (w.kind === 'bolt' || w.kind === 'plasma') add(a);
  if (w.kind === 'rocket') for (let i = 0; i < w.shots; i++) add(a + (i - (w.shots - 1) / 2) * 0.12, { delay: i * 0.08 });
  if (w.kind === 'homing') for (let i = 0; i < w.shots; i++) add(a + (i ? 0.6 : -0.6), { target: t?.id || null, life: 3 });
  if (side === 'L') m.firedL += 1; else m.firedR += 1;
}

function stepMech(g, m, inp, dt) {
  m.hurt = Math.max(0, m.hurt - dt); m.shieldT = Math.max(0, m.shieldT - dt);
  m.cdL = Math.max(0, m.cdL - dt); m.cdR = Math.max(0, m.cdR - dt); m.cdG = Math.max(0, m.cdG - dt);
  m.beamL = null; m.beamR = null;
  if (!m.alive) return;
  if (m.healT > 0) { const h = (m.max * m.st.gadget.heal * dt) / 3; m.hp = Math.min(m.max, m.hp + h); m.healT -= dt; }
  if (!m.remote) moveMech(g, m, inp, dt);
  aimAndFire(g, m, inp, dt);
}

// walking, jump jets and walls (on the kid's own device in live games)
function moveMech(g, m, inp, dt) {
  const mx = Number(inp.mx) || 0; const mz = Number(inp.mz) || 0;
  const len = Math.min(1, Math.hypot(mx, mz));
  if (len > 0.05) {
    const s = m.st.speed * len / Math.hypot(mx, mz);
    m.x += mx * s * dt; m.z += mz * s * dt;
    const want = Math.atan2(mx, mz);
    let d = want - m.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    m.yaw += d * Math.min(1, 10 * dt);
  }
  // jump jets
  if (m.y > 0 || m.vy > 0) {
    m.vy -= 30 * dt; m.y += m.vy * dt;
    if (m.y <= 0) {
      m.y = 0; m.vy = 0;
      if (m.jet) { m.jet = 0; splash(g, m.x, m.z, 4, 25, m.team, m); pop(g, 'SLAM!', m.x, m.z); }
    }
  }
  pushOut(m);
  // jets carry you forward while in the air
  if (m.jet && m.y > 0) { m.x += Math.sin(m.yaw) * 9 * dt; m.z += Math.cos(m.yaw) * 9 * dt; }
}

function aimAndFire(g, m, inp, dt) {
  // aim at the closest foe in range of the longer weapon
  const range = Math.max(m.st.left.range, m.st.right.range);
  m.target = nearestFoe(g, m, range + 4);
  m.aim = m.target ? Math.atan2(m.target.x - m.x, m.target.z - m.z) : m.yaw;
  for (const [side, w, key] of [['L', m.st.left, 'fireL'], ['R', m.st.right, 'fireR']]) {
    if (!inp[key]) continue;
    const t = m.target && dist2(m, m.target) <= w.range + m.target.r ? m.target : null;
    if (w.kind === 'beam') {
      if (t) { hurt(g, t, w.dmg * dt, m); m[`beam${side}`] = t.id; }
      continue;
    }
    const cdKey = `cd${side}`;
    if (m[cdKey] <= 0) { fire(g, m, w, side); m[cdKey] = w.cd; }
  }
  // gadget
  if (inp.gadget && m.cdG <= 0) {
    const G = m.st.gadget;
    if (G.id === 'shield') m.shieldT = G.time;
    if (G.id === 'jets' && m.y === 0 && !m.remote) { m.vy = 14; m.jet = 1; const a = m.yaw; m.x += Math.sin(a) * 0.5; m.z += Math.cos(a) * 0.5; }
    if (G.id === 'repair') m.healT = 3;
    m.cdG = G.cd;
    g.events.push({ type: 'gadget', id: m.id, gadget: G.id });
  }
  // health pickups
  for (const dp of g.drops) if (!dp.got && Math.hypot(dp.x - m.x, dp.z - m.z) < 1.8) { dp.got = true; m.hp = Math.min(m.max, m.hp + 30); pop(g, '+30 ❤️', m.x, m.z); }
}

// ---------------- bots ----------------
function spawnBot(g, kind, wave) {
  const B = BOTS[kind];
  const side = Math.floor(g.rnd() * 4); const t = (g.rnd() * 2 - 1) * (HALF - 4);
  const p = [[t, -HALF + 3], [t, HALF - 3], [-HALF + 3, t], [HALF - 3, t]][side];
  const hp = B.hp * scaleFor(wave) * (B.boss ? Math.max(1, g.mechs.length * 0.75) : 1);
  g.bots.push({ id: g.nextId++, kind, team: 1, x: p[0], z: p[1], y: B.fly || 0, r: B.r, hp, max: hp, cd: 1 + g.rnd(), stompCd: 4, yaw: 0, hurt: 0, wob: g.rnd() * 6 });
  if (B.boss) g.bossName = B.name;
}
function stepBot(g, b, dt) {
  const B = BOTS[b.kind];
  b.hurt = Math.max(0, b.hurt - dt);
  const tgt = nearestFoe(g, b, 999);
  if (!tgt) return;
  const d = dist2(b, tgt);
  const ax = (tgt.x - b.x) / (d || 1); const az = (tgt.z - b.z) / (d || 1);
  b.yaw = Math.atan2(ax, az);
  // walk in to their favorite distance, then strafe a little
  let vx = 0; let vz = 0;
  if (d > B.range * 0.8) { vx = ax; vz = az; } else if (d < B.range * 0.5 && B.range) { vx = -ax * 0.5; vz = -az * 0.5; } else { vx = -az * 0.6 * Math.sin(g.t + b.wob); vz = ax * 0.6 * Math.sin(g.t + b.wob); }
  // stuck on a wall? go around it for a bit
  b.checkT = (b.checkT ?? 1.2) - dt;
  if (b.checkT <= 0) {
    if (Math.hypot(b.x - (b.lx ?? 1e9), b.z - (b.lz ?? 1e9)) < 0.6 && d > B.range * 0.8) b.detour = { t: 1.6, s: g.rnd() < 0.5 ? 1 : -1 };
    b.lx = b.x; b.lz = b.z; b.checkT = 1.2;
  }
  if (b.detour?.t > 0) { b.detour.t -= dt; vx = -az * b.detour.s; vz = ax * b.detour.s; }
  b.x += vx * B.speed * dt; b.z += vz * B.speed * dt;
  if (B.fly) b.y = B.fly + Math.sin(g.t * 3 + b.wob) * 0.4; else pushOut(b);
  b.x = Math.max(-HALF, Math.min(HALF, b.x)); b.z = Math.max(-HALF, Math.min(HALF, b.z));
  // roller bombs go boom on contact
  if (B.boom && d < b.r + tgt.r + 0.3) { b.hp = 0; g.booms.push({ x: b.x, y: 0.5, z: b.z, r: 3, t: 0.5 }); hurt(g, tgt, B.boom, b); return; }
  // shoot
  b.cd -= dt;
  if (B.shot && b.cd <= 0 && d < B.range * 1.3) {
    b.cd = B.cd * (0.8 + g.rnd() * 0.4);
    const n = B.shot.spread || 1;
    for (let i = 0; i < n; i++) {
      const a = b.yaw + (i - (n - 1) / 2) * 0.18;
      g.shots.push({ id: g.nextId++, x: b.x, y: (b.y || 0) + (B.boss ? 4 : 1.6), z: b.z, vx: Math.sin(a) * B.shot.speed, vz: Math.cos(a) * B.shot.speed, vy: B.shot.toast ? 9 : 0, dmg: B.shot.dmg * scaleFor(g.wave) ** 0.5, splash: B.shot.splash || 0, team: b.team, kind: B.shot.toast ? 'toast' : B.shot.bubble ? 'bubble' : 'enemy', life: 2.5, from: b.id });
    }
  }
  // the rubber duck stomps: a ring you have to jump over (or run from)
  if (B.stomp) {
    b.stompCd -= dt;
    if (b.stompCd <= 0) { b.stompCd = 5; g.rings.push({ x: b.x, z: b.z, r: b.r, speed: B.stomp.speed, dmg: B.stomp.dmg, team: b.team, hit: [] }); pop(g, 'SQUEAK!', b.x, b.z, true); }
  }
}

// ---------------- the step ----------------
// inputs: { [mechId]: { mx, mz, fireL, fireR, gadget } }
export function step(g, inputs, dt) {
  const n = Math.max(1, Math.ceil(dt / STEP));
  for (let i = 0; i < n && !g.over; i++) sub(g, inputs, dt / n);
  for (const p of g.pops) { p.t -= dt; p.y += dt * 1.5; }
  g.pops = g.pops.filter((p) => p.t > 0);
}

function sub(g, inputs, dt) {
  g.t += dt;
  for (const m of g.mechs) stepMech(g, m, inputs[m.id] || {}, dt);
  for (const b of g.bots) if (b.hp > 0) stepBot(g, b, dt);
  // shots fly
  for (const s of g.shots) {
    if (s.delay > 0) { s.delay -= dt; continue; }
    if (s.kind === 'homing' && s.target) {
      const t = [...g.bots, ...g.mechs].find((o) => o.id === s.target && (o.hp > 0));
      if (t) {
        const want = Math.atan2(t.x - s.x, t.z - s.z); const sp = Math.hypot(s.vx, s.vz);
        let cur = Math.atan2(s.vx, s.vz); let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        cur += Math.max(-4 * dt, Math.min(4 * dt, d)); s.vx = Math.sin(cur) * sp; s.vz = Math.cos(cur) * sp;
        s.y += ((t.y || 0) + 1.5 - s.y) * Math.min(1, 3 * dt);
      }
    }
    if (s.kind === 'toast') s.vy -= 18 * dt;
    s.x += s.vx * dt; s.z += s.vz * dt; s.y += s.vy * dt; s.life -= dt;
    let hit = s.y <= 0.2 || Math.abs(s.x) > HALF || Math.abs(s.z) > HALF || (s.y < 3 && inBox(s.x, s.z));
    if (!hit) for (const f of foes(g, s.team)) if (Math.hypot(f.x - s.x, f.z - s.z) < f.r + 0.4 && Math.abs((f.y || 0) + 1.2 - s.y) < f.r + 2.2) { hit = true; if (!s.splash) hurt(g, f, s.dmg, { id: s.from }); break; }
    if (hit || s.life <= 0) {
      s.dead = true;
      if (s.splash && hit) splash(g, s.x, s.z, s.splash, s.dmg, s.team, { id: s.from });
    }
  }
  g.shots = g.shots.filter((s) => !s.dead);
  // stomp rings spread out
  for (const r of g.rings) {
    r.r += r.speed * dt;
    for (const f of foes(g, r.team)) {
      if (r.hit.includes(f.id) || (f.y || 0) > 0.6) continue;
      if (Math.abs(Math.hypot(f.x - r.x, f.z - r.z) - r.r) < 0.9) { r.hit.push(f.id); hurt(g, f, r.dmg, null); }
    }
  }
  g.rings = g.rings.filter((r) => r.r < 30);
  for (const b of g.booms) b.t -= dt;
  g.booms = g.booms.filter((b) => b.t > 0);
  for (const d of g.drops) d.t -= dt;
  g.drops = g.drops.filter((d) => d.t > 0 && !d.got);
  g.bots = g.bots.filter((b) => b.hp > 0);

  // waves
  if (g.waves) {
    if (g.toSpawn.length) {
      g.spawnT -= dt;
      if (g.spawnT <= 0) { spawnBot(g, g.toSpawn.shift(), g.wave); g.spawnT = 0.7; }
    } else if (!g.bots.length) {
      g.waveT -= dt;
      if (g.waveT <= 0) {
        if (g.wave > 0) { const bonus = 20 * g.wave; g.coins += bonus; g.score += 50 * g.wave; pop(g, `Wave ${g.wave} cleared! +${bonus}🪙`, 0, 0, true); }
        g.wave += 1; g.toSpawn = waveList(g.wave, g.rnd); g.waveT = 3.5; g.spawnT = 0.5;
        g.events.push({ type: 'wave', wave: g.wave, boss: g.wave % BOSS_EVERY === 0 });
        // a little patch-up between waves
        for (const m of g.mechs) if (m.alive) m.hp = Math.min(m.max, m.hp + m.max * 0.15);
      }
    }
    if (!g.mechs.some((m) => m.alive)) g.over = true;
  }
}

// a jump-jet landing reported by a kid's device
export const slam = (g, m) => { splash(g, m.x, m.z, 4, 25, m.team, m); pop(g, 'SLAM!', m.x, m.z); };
export const remakeMech = (g, i, p, n) => { const old = g.mechs[i]; g.mechs[i] = { ...makeMech(p, i, n), remote: old?.remote }; return g.mechs[i]; };

export const MAX_POINTS = 3000;
export const points = (g) => Math.min(MAX_POINTS, Math.round(g.score));
