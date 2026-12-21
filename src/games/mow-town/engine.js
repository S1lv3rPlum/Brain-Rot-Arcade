// Mow Town: one lawn job. The lawn is a grid of grass cells; mowing a cell
// remembers which way you were going, so back-and-forth passes make stripes.
// Watch out for flower beds, gnomes, rocks, sprinklers and the hat-stealing dog.
// x/z is the ground. Pure rules.

export const CELL = 0.5;
export const BIN_R = 1.8;
const STEP = 1 / 60;

function seeded(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const hash = (str) => { let h = 7; for (const c of str) h = (h * 31 + c.charCodeAt(0)) % 100003; return h + 1; };

// ---------------- making a lawn ----------------
export function newJob(lawn, mowers, opts = {}) {
  const rnd = seeded(hash(lawn.id) * 7 + (opts.seed || 0));
  const nx = Math.round((lawn.w * 2) / CELL); const nz = Math.round((lawn.d * 2) / CELL);
  const g = {
    lawn, nx, nz, t: 0, rnd: opts.rnd || Math.random,
    h: new Uint8Array(nx * nz).fill(1), // 1 tall, 0 cut
    dir: new Uint8Array(nx * nz), // which way it was mowed: 0 +x, 1 -x, 2 +z, 3 -z
    kind: new Uint8Array(nx * nz), // 0 grass, 1 flowers, 2 flowers mowed, 3 no grass (tree/bin)
    trees: [], rocks: [], gnomes: [], sprinklers: [], beds: [], dog: null,
    bin: { x: lawn.w + 1.2, z: lawn.d - 1.2 },
    mowers: [], robots: [], pops: [], events: [],
    cut: 0, grass: 0, flowersCut: 0, gnomesKnocked: 0, clangs: 0, hatsBack: 0, compost: 0, done: false,
    bounds: { x: lawn.w + 2.6, z: lawn.d + 2.2 },
  };
  const S = lawn.stuff;
  const taken = [{ x: 0, z: lawn.d - 1.5, r: 3 }, { x: g.bin.x, z: g.bin.z, r: 2 }];
  const spot = (r) => {
    for (let i = 0; i < 60; i++) {
      const x = (rnd() * 2 - 1) * (lawn.w - 1.5); const z = (rnd() * 2 - 1) * (lawn.d - 1.5);
      if (taken.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r + 0.6)) { taken.push({ x, z, r }); return { x, z }; }
    }
    return null;
  };
  for (let i = 0; i < S.flowers; i++) { const p = spot(1.4); if (p) g.beds.push({ ...p, w: 1.1, d: 0.6 }); }
  for (let i = 0; i < S.trees; i++) { const p = spot(0.9); if (p) g.trees.push({ ...p, r: 0.7 }); }
  for (let i = 0; i < S.rocks; i++) { const p = spot(0.4); if (p) g.rocks.push({ ...p, r: 0.35, t: -9 }); }
  for (let i = 0; i < S.gnomes; i++) { const p = spot(0.3); if (p) g.gnomes.push({ ...p, r: 0.3, down: false, vx: 0, vz: 0, spin: 0 }); }
  for (let i = 0; i < S.sprinklers; i++) { const p = spot(0.3); if (p) g.sprinklers.push({ ...p, a: rnd() * 6, r: 3.6 }); }
  if (S.dog) g.dog = { x: -lawn.w + 2, z: -lawn.d + 2, tx: 0, tz: 0, hat: null, t: 0, yaw: 0 };
  // which cells are grass, flowers, or nothing
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const { x, z } = cellCenter(g, i, j);
    const k = i + j * nx;
    if (g.beds.some((b) => Math.abs(x - b.x) < b.w && Math.abs(z - b.z) < b.d)) g.kind[k] = 1;
    else if (g.trees.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 0.55)) g.kind[k] = 3; // right by the trunk: too close to mow
    if (g.kind[k]) g.h[k] = 0;
  }
  g.grass = g.kind.reduce((a, k) => a + (k === 0 ? 1 : 0), 0);
  g.mowers = mowers.map((m, i) => ({
    id: m.id || `m${i}`, st: m.st, x: (i - (mowers.length - 1) / 2) * 2.5, z: lawn.d - 1.2, yaw: Math.PI, speed: 0, bag: 0, clang: 0, wet: 0, hat: true, local: !!m.local,
  }));
  g.robots = Array.from({ length: opts.robots || 0 }, (_, i) => ({ id: `r${i}`, x: -lawn.w + 1 + i * 2, z: lawn.d - 0.8, yaw: Math.PI, tx: null, tz: null, retarget: 0, width: 0.8, speed: 2.4 }));
  return g;
}
export function cellCenter(g, i, j) { return { x: -g.lawn.w + (i + 0.5) * CELL, z: -g.lawn.d + (j + 0.5) * CELL }; }
export const progress = (g) => (g.grass ? g.cut / g.grass : 1);

const pop = (g, text, x, z, big) => { g.pops.push({ text, x, z, y: 1.6, t: big ? 1.8 : 1.1, big }); if (g.pops.length > 10) g.pops.shift(); };

// ---------------- mowing ----------------
// Mow everything under a blade of this width at (x, z). Returns cells cut.
function mowAt(g, x, z, width, yaw, who) {
  const r = width / 2;
  const i0 = Math.max(0, Math.floor((x - r + g.lawn.w) / CELL)); const i1 = Math.min(g.nx - 1, Math.floor((x + r + g.lawn.w) / CELL));
  const j0 = Math.max(0, Math.floor((z - r + g.lawn.d) / CELL)); const j1 = Math.min(g.nz - 1, Math.floor((z + r + g.lawn.d) / CELL));
  // which way are we going (for the stripes)
  const sx = Math.sin(yaw); const sz = Math.cos(yaw);
  const d = Math.abs(sx) > Math.abs(sz) ? (sx > 0 ? 0 : 1) : (sz > 0 ? 2 : 3);
  let n = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const c = cellCenter(g, i, j);
    if (Math.hypot(c.x - x, c.z - z) > r) continue;
    const k = i + j * g.nx;
    if (g.kind[k] === 1) { g.kind[k] = 2; g.flowersCut += 1; if (g.flowersCut % 4 === 1) { pop(g, '🌷 Oops, flowers!', c.x, c.z); g.events.push({ type: 'flowers', who }); } continue; }
    if (g.h[k] && g.kind[k] === 0) { g.h[k] = 0; g.dir[k] = d; g.cut += 1; n += 1; g.dirty = true; }
  }
  return n;
}

function bumpCircle(o, c, pad) {
  const dx = o.x - c.x; const dz = o.z - c.z; const d = Math.hypot(dx, dz); const min = c.r + pad;
  if (d >= min || d < 1e-6) return false;
  o.x = c.x + (dx / d) * min; o.z = c.z + (dz / d) * min;
  return true;
}

function stepMower(g, m, inp, dt) {
  m.clang = Math.max(0, m.clang - dt); m.wet = Math.max(0, m.wet - dt);
  const mx = Number(inp.mx) || 0; const mz = Number(inp.mz) || 0;
  const len = Math.min(1, Math.hypot(mx, mz));
  let want = 0;
  if (len > 0.08) {
    const target = Math.atan2(mx, mz);
    let dy = target - m.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    const turn = m.st.turn * dt;
    m.yaw += Math.max(-turn, Math.min(turn, dy));
    // slow down for sharp turns
    want = m.st.speed * len * Math.max(0.25, Math.cos(Math.min(Math.PI / 2, Math.abs(dy))));
  }
  if (m.clang > 0) want = 0;
  if (m.wet > 0) want *= 0.55;
  m.speed += (want - m.speed) * Math.min(1, dt * 6);
  m.x += Math.sin(m.yaw) * m.speed * dt; m.z += Math.cos(m.yaw) * m.speed * dt;
  m.x = Math.max(-g.bounds.x, Math.min(g.bounds.x, m.x)); m.z = Math.max(-g.bounds.z, Math.min(g.bounds.z, m.z));
  for (const t of g.trees) bumpCircle(m, t, 0.6);
  for (const s of g.sprinklers) bumpCircle(m, { ...s, r: 0.25 }, 0.5);
  if (!m.noWork) workMower(g, m);
  bumpRocks(g, m);
}

// mowing, the bag and bin, gnomes, sprinklers (the host does this for a friend's mower)
export function workMower(g, m) {
  // the blade
  if (m.bag < m.st.bag && m.speed > 0.05) {
    const fx = m.x + Math.sin(m.yaw) * 0.25; const fz = m.z + Math.cos(m.yaw) * 0.25;
    const n = mowAt(g, fx, fz, m.st.width, m.yaw, m.id);
    m.bag = Math.min(m.st.bag, m.bag + n);
    if (m.bag >= m.st.bag && n) { pop(g, '🛍️ Bag full! Empty it in the bin', m.x, m.z, true); g.events.push({ type: 'full', who: m.id }); }
  }
  // empty the bag at the compost bin (it sells as compost!)
  if (m.bag > 0 && Math.hypot(m.x - g.bin.x, m.z - g.bin.z) < BIN_R) {
    const coins = Math.floor(m.bag / 40);
    g.compost += coins;
    pop(g, coins ? `Emptied! +${coins}🪙 compost` : 'Emptied!', g.bin.x, g.bin.z);
    m.bag = 0;
    g.events.push({ type: 'empty', who: m.id });
  }
  // gnomes go flying
  for (const gn of g.gnomes) {
    if (gn.down) continue;
    if (Math.hypot(gn.x - m.x, gn.z - m.z) < gn.r + 0.6) {
      gn.down = true; g.gnomesKnocked += 1;
      gn.vx = Math.sin(m.yaw) * 6 + (g.rnd() - 0.5) * 3; gn.vz = Math.cos(m.yaw) * 6 + (g.rnd() - 0.5) * 3; gn.vy = 5; gn.y = 0; gn.spin = 12;
      pop(g, 'BONK! Sorry gnome', gn.x, gn.z); g.events.push({ type: 'gnome', who: m.id });
    }
  }
  // sprinklers get you wet (and slow)
  for (const s of g.sprinklers) {
    const dx = m.x - s.x; const dz = m.z - s.z; const d = Math.hypot(dx, dz);
    if (d > s.r) continue;
    let da = Math.atan2(dx, dz) - s.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) < 0.35) { if (m.wet <= 0) { pop(g, 'SPLASH!', m.x, m.z); g.events.push({ type: 'splash', who: m.id }); } m.wet = 1.2; }
  }
}

function bumpRocks(g, m) {
  // rocks: CLANG
  for (const r of g.rocks) {
    if (Math.hypot(r.x - m.x, r.z - m.z) < r.r + 0.45 && g.t - r.t > 1.5) {
      r.t = g.t; m.clang = 0.6; g.clangs += 1;
      pop(g, 'CLANG!', r.x, r.z); g.events.push({ type: 'clang', who: m.id });
      m.x -= Math.sin(m.yaw) * 0.6; m.z -= Math.cos(m.yaw) * 0.6;
    }
  }
}

function stepDog(g, dt) {
  const dog = g.dog;
  if (!dog || g.noDog) return; // in a live game the host runs the dog
  dog.t -= dt;
  const nearest = g.mowers.reduce((a, m) => (!a || Math.hypot(m.x - dog.x, m.z - dog.z) < Math.hypot(a.x - dog.x, a.z - dog.z) ? m : a), null);
  if (dog.hat) {
    // run away with the hat, zig-zagging
    const owner = g.mowers.find((m) => m.id === dog.hat) || nearest;
    const dx = dog.x - owner.x; const dz = dog.z - owner.z; const d = Math.hypot(dx, dz) || 1;
    const wig = Math.sin(g.t * 2.5) * 0.8;
    let vx = dx / d + wig * (-dz / d); let vz = dz / d + wig * (dx / d);
    // don't get stuck in a corner
    if (Math.abs(dog.x) > g.lawn.w) vx -= Math.sign(dog.x) * 1.5;
    if (Math.abs(dog.z) > g.lawn.d) vz -= Math.sign(dog.z) * 1.5;
    const l = Math.hypot(vx, vz) || 1;
    dog.grace = Math.max(0, (dog.grace || 0) - dt);
    const sp = dog.grace > 0 ? 3.6 : d < 4 ? 2.7 : 1.2;
    dog.x += (vx / l) * sp * dt; dog.z += (vz / l) * sp * dt; dog.yaw = Math.atan2(vx, vz);
    if (d < 1.1 && dog.grace <= 0) {
      owner.hat = true; dog.hat = null; dog.t = 6; g.hatsBack += 1;
      pop(g, '🧢 Got my hat back! +15🪙', owner.x, owner.z, true); g.events.push({ type: 'hatback', who: owner.id });
    }
  } else {
    // wander; sometimes sneak up on someone
    if (dog.t <= 0 || Math.hypot(dog.tx - dog.x, dog.tz - dog.z) < 0.5) {
      if (g.rnd() < 0.35 && nearest) { dog.tx = nearest.x; dog.tz = nearest.z; } else { dog.tx = (g.rnd() * 2 - 1) * g.lawn.w; dog.tz = (g.rnd() * 2 - 1) * g.lawn.d; }
      dog.t = 4;
    }
    const dx = dog.tx - dog.x; const dz = dog.tz - dog.z; const d = Math.hypot(dx, dz) || 1;
    dog.x += (dx / d) * 2.2 * dt; dog.z += (dz / d) * 2.2 * dt; dog.yaw = Math.atan2(dx, dz);
    if (nearest && nearest.hat && dog.t < 3 && Math.hypot(nearest.x - dog.x, nearest.z - dog.z) < 0.9) {
      nearest.hat = false; dog.hat = nearest.id; dog.grace = 1.5; // a head start
      pop(g, '🐶 The dog stole your hat! Catch him!', dog.x, dog.z, true); g.events.push({ type: 'hat', who: nearest.id });
    }
  }
  dog.x = Math.max(-g.bounds.x, Math.min(g.bounds.x, dog.x)); dog.z = Math.max(-g.bounds.z, Math.min(g.bounds.z, dog.z));
  for (const t of g.trees) bumpCircle(dog, t, 0.4);
}

// robot helpers: drive to the nearest tall grass and mow it
function stepRobot(g, r, dt) {
  r.retarget -= dt;
  if (r.retarget <= 0 || r.tx == null) {
    r.retarget = 0.8;
    let best = null; let bd = Infinity;
    for (let k = 0; k < g.h.length; k += 3) {
      if (!g.h[k]) continue;
      const i = k % g.nx; const j = Math.floor(k / g.nx);
      const c = cellCenter(g, i, j);
      const d = Math.hypot(c.x - r.x, c.z - r.z) + (r.id.endsWith('1') ? c.x * 0.3 : 0);
      if (d < bd) { bd = d; best = c; }
    }
    if (best) { r.tx = best.x; r.tz = best.z; } else r.tx = null;
  }
  if (r.tx == null) return;
  const dx = r.tx - r.x; const dz = r.tz - r.z; const d = Math.hypot(dx, dz);
  if (d < 0.2) return;
  r.yaw = Math.atan2(dx, dz);
  r.x += (dx / d) * r.speed * dt; r.z += (dz / d) * r.speed * dt;
  for (const t of g.trees) bumpCircle(r, t, 0.4);
  mowAt(g, r.x, r.z, r.width, r.yaw, r.id);
}

// inputs: { [mowerId]: { mx, mz } }. Mowers marked remote are moved from outside.
export function step(g, inputs, dt) {
  const n = Math.max(1, Math.ceil(dt / STEP));
  for (let s = 0; s < n; s++) {
    const d = dt / n;
    g.t += d;
    for (const m of g.mowers) {
      if (!m.remote) stepMower(g, m, inputs[m.id] || {}, d);
      else { m.wet = Math.max(0, m.wet - d); workMower(g, m); }
    }
    for (const r of g.robots) stepRobot(g, r, d);
    stepDog(g, d);
    for (const sp of g.sprinklers) sp.a += d * 1.3;
    for (const gn of g.gnomes) {
      if (!gn.down || gn.vy == null) continue;
      gn.x += gn.vx * d; gn.z += gn.vz * d; gn.y += gn.vy * d; gn.vy -= 18 * d;
      if (gn.y <= 0) { gn.y = 0; gn.vx *= 0.5; gn.vz *= 0.5; gn.vy = gn.vy < -2 ? -gn.vy * 0.3 : null; }
    }
  }
  for (const p of g.pops) { p.t -= dt; p.y += dt; }
  g.pops = g.pops.filter((p) => p.t > 0);
}

// ---------------- the grade ----------------
// Neat stripes: most of the lawn mowed in the same direction (back and forth).
export function neatness(g) {
  let a = 0; let b = 0;
  for (let k = 0; k < g.h.length; k++) if (g.kind[k] === 0 && !g.h[k]) { if (g.dir[k] < 2) a += 1; else b += 1; }
  return a + b ? Math.max(a, b) / (a + b) : 0;
}
export const FINISH_AT = 0.9;
export function grade(g) {
  const p = progress(g);
  const neat = neatness(g);
  const stars = (p >= 0.96 ? 1 : 0) + (p >= 0.96 && neat >= 0.75 ? 1 : 0) + (p >= 0.96 && g.flowersCut === 0 ? 1 : 0);
  const pay = Math.round(g.lawn.pay * Math.min(1, p));
  const bonus = stars * Math.round(g.lawn.pay * 0.25) + g.hatsBack * 15 + g.compost;
  const oops = Math.min(pay, Math.ceil(g.flowersCut / 4) * 3 + g.gnomesKnocked * 2);
  return { progress: p, neat, stars, pay, bonus, oops, coins: Math.max(0, pay + bonus - oops), flowers: g.flowersCut, gnomes: g.gnomesKnocked };
}
