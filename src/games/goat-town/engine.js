// Goat Town: be a goat, cause chaos. Simple 3D physics: everything that
// moves is a ball (goat, stuff, people); buildings are boxes you can stand on.
// y is up. Pure rules, no drawing.

export const GRAVITY = -22;
const STEP = 1 / 60;
export const HALF = 55; // the town is -55..55 on x and z

// ---------------- the town ----------------
// Boxes: center x/z, half width w (x) and depth d (z), height h. Roofs are walkable.
export const BOXES = [
  // houses around the square
  { id: 'house1', x: -24, z: -24, w: 5, d: 5, h: 6, color: '#ff9f7a', roof: '#c0504a' },
  { id: 'house2', x: 24, z: -24, w: 5, d: 5, h: 5, color: '#9fd8ff', roof: '#3a78c0' },
  { id: 'house3', x: -24, z: 24, w: 5, d: 5, h: 5, color: '#ffe08a', roof: '#d08a2a' },
  { id: 'shop', x: 26, z: 24, w: 7, d: 5, h: 7, color: '#c9a8ff', roof: '#7a50c8', sign: 'SHOP' },
  { id: 'school', x: 0, z: -40, w: 12, d: 5, h: 8, color: '#ffb0b0', roof: '#a04040', sign: 'SCHOOL' },
  { id: 'barn', x: -42, z: 0, w: 6, d: 8, h: 7, color: '#e0503a', roof: '#7a2a20' },
  { id: 'diner', x: 42, z: 0, w: 6, d: 7, h: 5, color: '#a8f0c8', roof: '#3a9a6a', sign: 'DINER' },
  { id: 'tower', x: -40, z: -38, w: 2, d: 2, h: 14, color: '#b8c4d0', roof: '#6a7a8a', sign: 'OHIO' },
  // crate stairs up to the shop roof
  { id: 'step1', x: 18, z: 31, w: 1, d: 1, h: 1.6, color: '#c08a4a', crate: true },
  { id: 'step2', x: 18, z: 29, w: 1, d: 1, h: 3.2, color: '#c08a4a', crate: true },
  { id: 'step3', x: 18, z: 27, w: 1, d: 1, h: 4.8, color: '#c08a4a', crate: true },
  { id: 'step4', x: 18.6, z: 25, w: 1, d: 1, h: 6.4, color: '#c08a4a', crate: true },
  // the ice cream truck (lick it!)
  { id: 'truck', x: 10, z: 12, w: 1.4, d: 3, h: 2.6, color: '#fff3f8', roof: '#ff7ad8', lickable: true },
  // a wall along the town edge
  { id: 'wallN', x: 0, z: -HALF - 1, w: HALF + 2, d: 1, h: 3, color: '#a0b878', wall: true },
  { id: 'wallS', x: 0, z: HALF + 1, w: HALF + 2, d: 1, h: 3, color: '#a0b878', wall: true },
  { id: 'wallW', x: -HALF - 1, z: 0, w: 1, d: HALF + 2, h: 3, color: '#a0b878', wall: true },
  { id: 'wallE', x: HALF + 1, z: 0, w: 1, d: HALF + 2, h: 3, color: '#a0b878', wall: true },
];
export const FOUNTAIN = { x: 0, z: 0, r: 4 };
export const TRAMPOLINES = [{ id: 'tramp1', x: -34, z: -32, r: 1.6 }, { id: 'tramp2', x: 8, z: -26, r: 1.6 }, { id: 'tramp3', x: 34, z: 38, r: 1.6 }, { id: 'tramp4', x: 32, z: -4, r: 1.6 }];
export const TRAMP_KICK = 25;

// Hidden golden goats
export const GOLDEN = [
  { id: 'g-fountain', x: 0, y: 0.6, z: 0 },
  { id: 'g-tower', x: -40, y: 14.7, z: -38 },
  { id: 'g-shoproof', x: 30, y: 7.7, z: 26 },
  { id: 'g-school', x: 9, y: 8.7, z: -40 },
  { id: 'g-barnback', x: -51, y: 0.7, z: 6 },
  { id: 'g-truck', x: 10, y: 3.3, z: 14 },
  { id: 'g-house1', x: -24, y: 6.7, z: -24 },
  { id: 'g-corner', x: 52, y: 0.7, z: -52 },
  { id: 'g-diner', x: 44, y: 5.7, z: 4 },
  { id: 'g-cornfield', x: -48, y: 0.7, z: 46 },
];
export const GOLDEN_PTS = 250;

// Things to knock around. r: size, m: weight, pts: chaos points
export const STUFF = {
  trash: { r: 0.45, m: 1, pts: 10, bounce: 0.3, color: '#7a8a8a' },
  cone: { r: 0.3, m: 0.4, pts: 5, bounce: 0.3, color: '#ff8a2a' },
  barrel: { r: 0.5, m: 2, pts: 15, bounce: 0.25, color: '#3a9a5a' },
  crate: { r: 0.5, m: 1.5, pts: 10, bounce: 0.2, color: '#c08a4a' },
  ball: { r: 0.45, m: 0.3, pts: 5, bounce: 0.8, color: '#ff5c8a' },
  melon: { r: 0.35, m: 1, pts: 20, bounce: 0.2, color: '#3cbf6a' },
  gnome: { r: 0.3, m: 0.6, pts: 25, bounce: 0.3, color: '#ff5c5c' },
  hay: { r: 0.6, m: 1.2, pts: 10, bounce: 0.15, color: '#f0d060' },
};
const PLACE = [
  ['ball', 6, 6], ['trash', -10, -6], ['trash', -10, -7.2], ['trash', 12, -6], ['cone', 4, -14], ['cone', 5, -14], ['cone', 4.5, -14.8],
  ['cone', -4, 14], ['cone', -3, 14], ['barrel', 20, -10], ['barrel', 21.2, -10], ['barrel', 20.6, -11.1], ['crate', -16, 10], ['crate', -16, 11.1],
  ['crate', -15, 10.5], ['melon', 36, 6], ['melon', 36.8, 6], ['melon', 36.4, 6.7], ['melon', 37.2, 6.7], ['gnome', -20, -18], ['gnome', 20, 18],
  ['gnome', -20, 18], ['hay', -36, 4], ['hay', -36, 5.3], ['hay', -36, -4], ['trash', 30, -16], ['trash', -30, 14], ['ball', -6, -30],
  ['cone', 0, 20], ['cone', 1, 20], ['cone', 0.5, 20.8], ['crate', 30, 32], ['barrel', -8, 36], ['trash', 48, 16], ['melon', 12, 30],
  ['gnome', 44, -30], ['hay', -44, -16], ['ball', 26, -34],
];

export const PEOPLE_COLORS = ['#3cb4ff', '#ff5c8a', '#ffb02e', '#8a6cff', '#3cbf6a', '#ff7ad8', '#e0a043', '#5ac8c8', '#c84a4a', '#7a8aff', '#f0d060'];
const SAYS = ['Hey!', 'My goat!', 'Not again!', 'Whoa!', 'Bad goat!', 'Why a goat?!', 'Ohio moment', 'Aaah!', 'Rude!', 'Bruh'];
const FLOP_TIME = 2.4;
const PEOPLE = 11;

// ---------------- missions ----------------
export const MISSIONS = [
  { id: 'knock15', text: 'Knock over 15 things', goal: 15, stat: 'knocks' },
  { id: 'flop5', text: 'Make 5 people flop', goal: 5, stat: 'flops' },
  { id: 'combo5', text: 'Get a ×5 chaos combo', goal: 5, stat: 'bestCombo' },
  { id: 'tramp', text: 'Bounce on a trampoline', goal: 1, stat: 'bounces' },
  { id: 'truck', text: 'Lick the ice cream truck', goal: 1, stat: 'truckLicks' },
  { id: 'splash', text: 'Splash in the fountain', goal: 1, stat: 'splashes' },
  { id: 'flip', text: 'Do a flip (jump twice)', goal: 1, stat: 'flips' },
  { id: 'drag', text: 'Drag a person with your tongue', goal: 1, stat: 'drags' },
  { id: 'tower', text: 'Stand on top of the Ohio water tower', goal: 1, stat: 'towerTop' },
  { id: 'mayor', text: 'Bonk the mayor', goal: 1, stat: 'mayorBonks' },
  { id: 'ballsplash', text: 'Knock the beach ball into the fountain', goal: 1, stat: 'ballInFountain' },
  { id: 'roofs', text: 'Stand on 4 different roofs', goal: 4, stat: 'roofs' },
];
export const MISSION_PTS = 300;

// ---------------- setup ----------------
export function newGame(rnd = Math.random, save = {}) {
  let id = 1;
  const stuff = PLACE.map(([kind, x, z]) => ({
    id: id++, kind, x, y: STUFF[kind].r, z, vx: 0, vy: 0, vz: 0, r: STUFF[kind].r, m: STUFF[kind].m,
    rx: 0, rz: 0, ry: rnd() * 6, spin: 0, restT: 9, held: false,
  }));
  const people = Array.from({ length: PEOPLE }, (_, i) => {
    const a = rnd() * Math.PI * 2; const d = 8 + rnd() * 35;
    return {
      id: id++, x: Math.cos(a) * d, y: 0.45, z: Math.sin(a) * d, vx: 0, vy: 0, vz: 0, r: 0.45, m: 1.2,
      color: PEOPLE_COLORS[i % PEOPLE_COLORS.length], mayor: i === 0, state: 'walk', t: 0, tx: 0, tz: 0, face: 0,
      tilt: 0, tiltAxis: 0, say: '', sayT: 0, held: false,
    };
  });
  for (const p of people) pickTarget(p, rnd);
  const g = {
    rnd, t: 0, score: 0, combo: 0, comboT: 0, mult: 1, pops: [],
    goat: { x: 0, y: 0.6, z: 10, vx: 0, vy: 0, vz: 0, r: 0.6, m: 2, yaw: Math.PI, onGround: true, jumps: 0, flip: 0, buttT: 0, butting: 0, tongue: null, groundT: 0 },
    stuff, people,
    stats: { knocks: 0, flops: 0, bestCombo: 1, bounces: 0, truckLicks: 0, splashes: 0, flips: 0, drags: 0, towerTop: 0, mayorBonks: 0, ballInFountain: 0, roofs: 0 },
    roofsSeen: new Set(),
    found: new Set(save.found || []),
    done: new Set(save.missions || []),
    newFound: [], newDone: [],
    inFountain: false,
  };
  return g;
}

function pickTarget(p, rnd) {
  // wander somewhere in town, off the buildings
  for (let i = 0; i < 20; i++) {
    const x = (rnd() * 2 - 1) * (HALF - 6); const z = (rnd() * 2 - 1) * (HALF - 6);
    if (!BOXES.some((b) => !b.wall && Math.abs(x - b.x) < b.w + 1.5 && Math.abs(z - b.z) < b.d + 1.5)) { p.tx = x; p.tz = z; return; }
  }
  p.tx = 0; p.tz = 12;
}

// ---------------- chaos ----------------
function chaos(g, pts, label, x, y, z) {
  g.combo += 1;
  g.comboT = 3;
  g.mult = Math.min(5, 1 + Math.floor(g.combo / 3));
  g.stats.bestCombo = Math.max(g.stats.bestCombo, g.mult);
  const got = pts * g.mult;
  g.score += got;
  g.pops.push({ text: `${label} +${got}`, x, y: y + 1.2, z, t: 1.4 });
  if (g.pops.length > 12) g.pops.shift();
}
function bonus(g, pts, label) {
  g.score += pts;
  g.pops.push({ text: `${label} +${pts}`, x: g.goat.x, y: g.goat.y + 2.2, z: g.goat.z, t: 2.2, big: true });
}

function flop(g, p, vx, vy, vz) {
  if (p.state === 'flop') { p.vx += vx * 0.5; p.vy = Math.max(p.vy, vy * 0.5); p.vz += vz * 0.5; return; }
  p.state = 'flop'; p.t = FLOP_TIME;
  p.vx = vx; p.vy = vy; p.vz = vz;
  p.tiltAxis = Math.atan2(vz, vx);
  p.say = SAYS[Math.floor(g.rnd() * SAYS.length)]; p.sayT = 2;
  g.stats.flops += 1;
  if (p.mayor) g.stats.mayorBonks += 1;
  chaos(g, p.mayor ? 80 : 40, p.mayor ? 'MAYOR BONK' : 'FLOP', p.x, p.y, p.z);
}
function knock(g, s) {
  if (s.restT < 1.5) return; // already moving: no double points
  s.restT = 0;
  g.stats.knocks += 1;
  chaos(g, STUFF[s.kind].pts, s.kind.toUpperCase(), s.x, s.y, s.z);
}

// ---------------- physics ----------------
// Push a ball out of the boxes and the ground. Returns the box it's standing on, or 'ground'.
function collideWorld(o, bounce = 0) {
  let stand = null;
  for (const b of BOXES) {
    const cx = Math.max(b.x - b.w, Math.min(o.x, b.x + b.w));
    const cy = Math.max(0, Math.min(o.y, b.h));
    const cz = Math.max(b.z - b.d, Math.min(o.z, b.z + b.d));
    let nx = o.x - cx; let ny = o.y - cy; let nz = o.z - cz;
    let d = Math.hypot(nx, ny, nz);
    if (d >= o.r) continue;
    if (d < 1e-6) {
      // center inside the box: go out the nearest side (up counts)
      const opts = [[b.x + b.w - o.x, 1, 0, 0], [o.x - (b.x - b.w), -1, 0, 0], [b.z + b.d - o.z, 0, 0, 1], [o.z - (b.z - b.d), 0, 0, -1], [b.h - o.y, 0, 1, 0]];
      opts.sort((a, c) => a[0] - c[0]);
      [, nx, ny, nz] = opts[0]; d = 0;
    } else { nx /= d; ny /= d; nz /= d; }
    const push = o.r - d;
    o.x += nx * push; o.y += ny * push; o.z += nz * push;
    const vn = o.vx * nx + o.vy * ny + o.vz * nz;
    if (vn < 0) { o.vx -= (1 + bounce) * vn * nx; o.vy -= (1 + bounce) * vn * ny; o.vz -= (1 + bounce) * vn * nz; }
    if (ny > 0.7) stand = b;
  }
  if (o.y <= o.r) {
    o.y = o.r;
    if (o.vy < 0) o.vy = -o.vy * bounce;
    if (Math.abs(o.vy) < 1) o.vy = 0;
    stand = stand || 'ground';
  }
  return stand;
}

// Two balls bump. Heavier ones move less.
function bump(a, b) {
  const dx = b.x - a.x; const dy = b.y - a.y; const dz = b.z - a.z;
  const d = Math.hypot(dx, dy, dz);
  const min = a.r + b.r;
  if (d >= min || d < 1e-6) return 0;
  const nx = dx / d; const ny = dy / d; const nz = dz / d;
  const ia = a.fixed ? 0 : 1 / a.m; const ib = b.fixed ? 0 : 1 / b.m;
  if (ia + ib === 0) return 0;
  const push = (min - d) / (ia + ib);
  a.x -= nx * push * ia; a.y -= ny * push * ia; a.z -= nz * push * ia;
  b.x += nx * push * ib; b.y += ny * push * ib; b.z += nz * push * ib;
  const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz;
  if (rv > 0) return 0;
  const j = (-1.4 * rv) / (ia + ib);
  a.vx -= j * nx * ia; a.vy -= j * ny * ia; a.vz -= j * nz * ia;
  b.vx += j * nx * ib; b.vy += j * ny * ib; b.vz += j * nz * ib;
  return -rv;
}

const inFountain = (o) => Math.hypot(o.x - FOUNTAIN.x, o.z - FOUNTAIN.z) < FOUNTAIN.r - 0.3;

// ---------------- the goat's moves ----------------
// input: { mx, mz (-1..1 in world directions), jump, butt, lick, sprint }
export const BUTT_RANGE = 2.1;
export const LICK_RANGE = 2.6;

function headbutt(g) {
  const gt = g.goat;
  gt.buttT = 0.55; gt.butting = 0.25;
  const fx = Math.sin(gt.yaw); const fz = Math.cos(gt.yaw);
  gt.vx += fx * 9; gt.vz += fz * 9; gt.vy = Math.max(gt.vy, 2.5);
  const hit = (o) => {
    const dx = o.x - gt.x; const dz = o.z - gt.z; const dy = o.y - gt.y;
    const d = Math.hypot(dx, dz);
    if (d > BUTT_RANGE + o.r || Math.abs(dy) > 2) return false;
    return d < 0.8 || (dx * fx + dz * fz) / (d || 1) > 0.35;
  };
  for (const s of g.stuff) {
    if (s.held || !hit(s)) continue;
    const k = 13 / Math.sqrt(s.m);
    s.vx += fx * k; s.vz += fz * k; s.vy += 6 / Math.sqrt(s.m); s.spin = 14;
    knock(g, s);
  }
  for (const p of g.people) if (!p.held && hit(p)) flop(g, p, fx * 11, 8, fz * 11);
}

function grab(g) {
  const gt = g.goat;
  const fx = Math.sin(gt.yaw); const fz = Math.cos(gt.yaw);
  const mx = gt.x + fx * 1; const mz = gt.z + fz * 1;
  // the ice cream truck tastes great
  const truck = BOXES.find((b) => b.lickable);
  if (Math.abs(mx - truck.x) < truck.w + 0.9 && Math.abs(mz - truck.z) < truck.d + 0.9 && gt.y < truck.h + 1) {
    if (!gt.lickedTruck) { gt.lickedTruck = true; g.stats.truckLicks += 1; chaos(g, 30, 'YUM', truck.x, truck.h, truck.z); }
  }
  let best = null; let bd = LICK_RANGE;
  for (const o of [...g.stuff, ...g.people]) {
    const d = Math.hypot(o.x - mx, o.y - (gt.y + 0.3), o.z - mz);
    if (d < bd) { bd = d; best = o; }
  }
  if (!best) return;
  best.held = true;
  gt.tongue = best.id;
  if (g.people.includes(best)) {
    g.stats.drags += 1;
    if (best.state !== 'flop') flop(g, best, 0, 3, 0);
    best.t = 99; // stays floppy while held
  } else knock(g, best);
}

function release(g) {
  const gt = g.goat;
  const o = [...g.stuff, ...g.people].find((x) => x.id === gt.tongue);
  gt.tongue = null;
  if (!o) return;
  o.held = false;
  // a little toss
  o.vx += Math.sin(gt.yaw) * 5 + gt.vx * 0.6; o.vz += Math.cos(gt.yaw) * 5 + gt.vz * 0.6; o.vy += 4;
  if (o.state === 'flop') o.t = FLOP_TIME;
}

function stepGoat(g, inp, dt) {
  const gt = g.goat;
  gt.buttT = Math.max(0, gt.buttT - dt); gt.butting = Math.max(0, gt.butting - dt);
  const mx = Number(inp.mx) || 0; const mz = Number(inp.mz) || 0;
  const raw = Math.hypot(mx, mz);
  const len = Math.min(1, raw);
  const speed = inp.sprint ? 10 : 6.5;
  const tx = len > 0.05 ? (mx / raw) * len * speed : 0;
  const tz = len > 0.05 ? (mz / raw) * len * speed : 0;
  const ctl = gt.onGround ? (gt.butting > 0 ? 2 : 12) : 3;
  gt.vx += (tx - gt.vx) * Math.min(1, ctl * dt);
  gt.vz += (tz - gt.vz) * Math.min(1, ctl * dt);
  if (len > 0.05) {
    const want = Math.atan2(mx, mz);
    let dy = want - gt.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    gt.yaw += dy * Math.min(1, 12 * dt);
  }
  // jump, and a flip on the second jump
  if (inp.jump && !gt.jumpHeld) {
    if (gt.onGround) { gt.vy = 9; gt.jumps = 1; gt.onGround = false; } else if (gt.jumps === 1) {
      gt.vy = 9; gt.jumps = 2; gt.flip = 1; g.stats.flips += 1; chaos(g, 25, 'FLIP', gt.x, gt.y, gt.z);
    }
  }
  gt.jumpHeld = !!inp.jump;
  if (inp.butt && !gt.buttHeld && gt.buttT <= 0) headbutt(g);
  gt.buttHeld = !!inp.butt;
  if (inp.lick && !gt.tongue && !gt.lickHeld) grab(g);
  if (!inp.lick && gt.tongue) release(g);
  if (!inp.lick) gt.lickedTruck = false;
  gt.lickHeld = !!inp.lick;
  gt.flip = Math.max(0, gt.flip - dt * 1.6);
}

// ---------------- one step ----------------
export function step(g, inp, dt) {
  const n = Math.max(1, Math.ceil(dt / STEP));
  for (let i = 0; i < n; i++) sub(g, inp, dt / n);
  g.t += dt;
  // missions and golden goats
  for (const m of MISSIONS) {
    if (!g.done.has(m.id) && g.stats[m.stat] >= m.goal) { g.done.add(m.id); g.newDone.push(m.id); bonus(g, MISSION_PTS, `✅ ${m.text}`); }
  }
  for (const gg of GOLDEN) {
    if (g.found.has(gg.id)) continue;
    if (Math.hypot(g.goat.x - gg.x, g.goat.y - gg.y, g.goat.z - gg.z) < 1.4) { g.found.add(gg.id); g.newFound.push(gg.id); bonus(g, GOLDEN_PTS, '🐐 GOLDEN GOAT'); }
  }
  for (const p of g.pops) { p.t -= dt; p.y += dt * 1.2; }
  g.pops = g.pops.filter((p) => p.t > 0);
}

function sub(g, inp, dt) {
  const gt = g.goat;
  stepGoat(g, inp, dt);
  // the goat
  gt.vy += GRAVITY * dt;
  gt.x += gt.vx * dt; gt.y += gt.vy * dt; gt.z += gt.vz * dt;
  const stand = collideWorld(gt);
  const was = gt.onGround;
  gt.onGround = !!stand;
  if (gt.onGround) { gt.jumps = 0; if (!was) gt.flip = 0; }
  if (stand && stand !== 'ground' && !stand.wall && !stand.crate && !stand.lickable) {
    if (!g.roofsSeen.has(stand.id)) { g.roofsSeen.add(stand.id); g.stats.roofs = g.roofsSeen.size; }
    if (stand.id === 'tower') g.stats.towerTop = 1;
  }
  for (const tr of TRAMPOLINES) {
    if (gt.y < 1 && gt.vy <= 0 && Math.hypot(gt.x - tr.x, gt.z - tr.z) < tr.r) { gt.vy = TRAMP_KICK; gt.onGround = false; gt.jumps = 1; g.stats.bounces += 1; chaos(g, 10, 'BOING', gt.x, gt.y, gt.z); }
  }
  const nowIn = inFountain(gt) && gt.y < 1.2;
  if (nowIn && !g.inFountain) { g.stats.splashes += 1; chaos(g, 15, 'SPLASH', gt.x, gt.y, gt.z); }
  g.inFountain = nowIn;
  if (nowIn) { gt.vx *= 1 - 2 * dt; gt.vz *= 1 - 2 * dt; }

  // the tongue holds something
  const held = gt.tongue && [...g.stuff, ...g.people].find((o) => o.id === gt.tongue);
  if (held) {
    const hx = gt.x + Math.sin(gt.yaw) * 1.6; const hz = gt.z + Math.cos(gt.yaw) * 1.6; const hy = gt.y + 0.6;
    held.vx += ((hx - held.x) * 60 - held.vx * 10) * dt;
    held.vy += ((hy - held.y) * 60 - held.vy * 10) * dt - GRAVITY * dt;
    held.vz += ((hz - held.z) * 60 - held.vz * 10) * dt;
    if (Math.hypot(hx - held.x, hy - held.y, hz - held.z) > 6) release(g);
  }

  // stuff
  for (const s of g.stuff) {
    s.vy += GRAVITY * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    const on = collideWorld(s, STUFF[s.kind].bounce);
    if (on) { const f = Math.max(0, 1 - 3 * dt); s.vx *= f; s.vz *= f; }
    s.spin *= Math.max(0, 1 - 1.5 * dt);
    s.rx += s.spin * dt * Math.cos(s.ry); s.rz += s.spin * dt * Math.sin(s.ry);
    if (on && Math.hypot(s.vx, s.vz) < 0.3 && Math.abs(s.vy) < 0.5) s.restT += dt; else if (s.restT < 1.5) s.restT = Math.min(s.restT, 1.4);
    if (s.kind === 'ball' && inFountain(s) && s.y < 1.5 && !s.splashed) { s.splashed = true; g.stats.ballInFountain += 1; chaos(g, 50, 'SPLASH', s.x, s.y, s.z); }
    if (!inFountain(s)) s.splashed = false;
    // stay in town
    s.x = Math.max(-HALF, Math.min(HALF, s.x)); s.z = Math.max(-HALF, Math.min(HALF, s.z));
  }

  // people
  for (const p of g.people) {
    p.sayT = Math.max(0, p.sayT - dt);
    if (p.state === 'walk') {
      const dx = p.tx - p.x; const dz = p.tz - p.z; const d = Math.hypot(dx, dz);
      if (d < 1) pickTarget(p, g.rnd);
      else { p.vx = (dx / d) * 1.6; p.vz = (dz / d) * 1.6; p.face = Math.atan2(dx, dz); }
      p.tilt = Math.max(0, p.tilt - dt * 3);
    } else if (p.state === 'flop') {
      p.tilt = Math.min(Math.PI / 2, p.tilt + dt * 6);
      if (!p.held) p.t -= dt;
      if (p.t <= 0) { p.state = 'up'; p.t = 0.7; }
    } else if (p.state === 'up') {
      p.vx = 0; p.vz = 0; p.tilt = Math.max(0, p.tilt - dt * 3);
      p.t -= dt;
      if (p.t <= 0) { p.state = 'walk'; p.say = p.say || 'Hey!'; }
    }
    p.vy += GRAVITY * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    const on = collideWorld(p, 0.2);
    if (on && p.state === 'flop') { const f = Math.max(0, 1 - 4 * dt); p.vx *= f; p.vz *= f; }
    p.x = Math.max(-HALF, Math.min(HALF, p.x)); p.z = Math.max(-HALF, Math.min(HALF, p.z));
  }

  // bumping into each other: fast stuff flops people
  for (const s of g.stuff) {
    const sp = bump(gt, s);
    if (sp > 6 && !s.held) knock(g, s);
  }
  for (let i = 0; i < g.stuff.length; i++) for (let j = i + 1; j < g.stuff.length; j++) {
    const a = g.stuff[i]; const b = g.stuff[j];
    if (Math.abs(a.x - b.x) > 1.4 || Math.abs(a.z - b.z) > 1.4) continue;
    const sp = bump(a, b);
    if (sp > 5) { if (!a.held) knock(g, a); if (!b.held) knock(g, b); }
  }
  for (const p of g.people) {
    const r = bump(gt, p);
    if (r > 8 && p.state === 'walk') flop(g, p, gt.vx * 0.8, 6, gt.vz * 0.8);
    for (const s of g.stuff) {
      if (Math.abs(p.x - s.x) > 1.5 || Math.abs(p.z - s.z) > 1.5 || s.held) continue;
      const hit = bump(p, s);
      if (hit > 6 && p.state === 'walk') flop(g, p, s.vx * 0.6, 5, s.vz * 0.6);
    }
  }

  // combo runs out
  g.comboT -= dt;
  if (g.comboT <= 0) { g.combo = 0; g.mult = 1; }
}

// What gets saved for the kid
export const toSave = (g, old = {}) => ({
  found: [...g.found], missions: [...g.done], best: Math.max(old.best || 0, Math.round(g.score)),
});
export const MAX_POINTS = 6000;
export const points = (g) => Math.min(MAX_POINTS, Math.round(g.score));
