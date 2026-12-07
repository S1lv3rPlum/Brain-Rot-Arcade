// Black Hole Rizz: drive a hole around a little city and swallow anything
// smaller than you. Swallowing makes the hole bigger. Two rival holes are
// hungry too: a bigger hole can swallow a smaller one (you included). Hit the
// size goals in time for bonus points. Two minutes.
export const SIZE = 72; // the city is SIZE x SIZE, centered on 0,0
export const ROUND = 120;
export const START_R = 1.0;

export const KINDS = {
  cone: { r: 0.35, pts: 1 },
  hydrant: { r: 0.45, pts: 1 },
  trash: { r: 0.55, pts: 1 },
  bench: { r: 0.85, pts: 2 },
  tree: { r: 1.15, pts: 4 },
  car: { r: 1.5, pts: 6 },
  bus: { r: 2.4, pts: 12 },
  house: { r: 3.1, pts: 20 },
  shop: { r: 4.0, pts: 35 },
  tower: { r: 5.4, pts: 70 },
};

function place(list, kind, x, z, rot = 0) { list.push({ kind, x, z, rot, r: KINDS[kind].r, gone: false }); }

// A grid of blocks with streets between them.
export function buildCity(rnd = Math.random) {
  const things = [];
  const block = 16;
  const half = SIZE / 2;
  for (let bx = -half + 2; bx < half - 2; bx += block) {
    for (let bz = -half + 2; bz < half - 2; bz += block) {
      const cx = bx + block / 2 - 1;
      const cz = bz + block / 2 - 1;
      const dist = Math.hypot(cx, cz);
      const roll = rnd();
      if (dist < 10) {
        // a park in the middle: trees and benches
        for (let i = 0; i < 6; i++) place(things, 'tree', cx - 4 + (i % 3) * 4, cz - 3 + Math.floor(i / 3) * 6);
        place(things, 'bench', cx, cz); place(things, 'trash', cx + 2, cz + 1);
      } else if (roll < 0.45) {
        // houses
        for (const [ox, oz] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) place(things, 'house', cx + ox, cz + oz, rnd() * 4);
        place(things, 'tree', cx, cz);
      } else if (roll < 0.8) {
        place(things, 'shop', cx - 3, cz);
        place(things, 'shop', cx + 4, cz - 2);
        place(things, 'bench', cx + 4, cz + 4); place(things, 'trash', cx - 3, cz + 5);
      } else {
        place(things, 'tower', cx, cz);
      }
      // street stuff along the edges of the block
      for (let i = 0; i < 4; i++) {
        const t = rnd();
        const sx = bx - 1 + rnd() * block;
        const sz = bz - 1.5;
        if (t < 0.35) place(things, 'cone', sx, sz);
        else if (t < 0.55) place(things, 'hydrant', sx, sz);
        else if (t < 0.85) place(things, 'car', sx, sz - 0.6, Math.PI / 2);
        else place(things, 'bus', sx, sz - 0.6, Math.PI / 2);
      }
    }
  }
  // snacks near the start so the hole can get going right away
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const d = 3 + (i % 3) * 2.5;
    place(things, ['cone', 'hydrant', 'trash'][i % 3], Math.cos(a) * d, Math.sin(a) * d);
  }
  return things.filter((t) => Math.abs(t.x) < half - 1 && Math.abs(t.z) < half - 1).map((t, id) => ({ ...t, id, ft: 0 }));
}

export const RIVALS = [
  { name: 'Sigma Hole', color: '#ff5c8a', x: -24, z: -24 },
  { name: 'Ohio Hole', color: '#3cf0b4', x: 24, z: 24 },
  { name: 'Gyatt Hole', color: '#ffcc33', x: 24, z: -24 },
];
// Six cities. Finish as the biggest hole to open the next one.
export const LEVELS = [
  { name: 'Tiny Town', rivals: 1, pace: 0.75, grow: 0.22 },
  { name: 'Snack City', rivals: 2, pace: 0.8, grow: 0.24 },
  { name: 'Rival Rush', rivals: 2, pace: 0.85, grow: 0.26 },
  { name: 'Skyscraper Strip', rivals: 2, pace: 0.9, grow: 0.28 },
  { name: 'Ohio Metro', rivals: 3, pace: 0.9, grow: 0.27 },
  { name: 'Galaxy City', rivals: 3, pace: 0.95, grow: 0.3 },
];
// Size goals: be at least this big by this time (seconds) for a bonus.
export const GOALS = [
  { r: 2, by: 30, bonus: 25 },
  { r: 4, by: 60, bonus: 50 },
  { r: 6, by: 90, bonus: 100 },
  { r: 8, by: 120, bonus: 200 },
];
export const SWALLOW_HOLE_PTS = 50;
export const PLACE_BONUS = [150, 60, 0, 0]; // biggest hole at the end
const RESPAWN = 2.5;
const SHIELD = 6;

function newHole(x, z, extra = {}) {
  return { x, z, r: START_R, area: Math.PI * START_R * START_R, out: 0, shield: SHIELD, ...extra };
}

export function newGame(rnd = Math.random, level = 0) {
  const L = LEVELS[Math.min(level, LEVELS.length - 1)];
  return {
    level, def: L,
    ...newHole(0, 0, { shield: 0, isMe: true }), things: buildCity(rnd), score: 0, t: 0, over: false, pops: [], rnd,
    rivals: RIVALS.slice(0, L.rivals).map((r) => newHole(r.x, r.z, { name: r.name, color: r.color, tx: 0, tz: 0, think: 0 })),
    goal: 0, goalsHit: [], swallowed: 0, msg: '', msgT: 0, falling: [],
  };
}

export const canEat = (h, thing) => thing.r < h.r * 0.92;
const left = (g) => g.things.filter((t) => !t.gone);
const say = (g, msg) => { g.msg = msg; g.msgT = 2; };

// Growing slows down as a hole gets big, so nobody eats the whole city at once.
function grow(h, r, k = 0.3) {
  h.area += (Math.PI * r * r * k * 3) / (3 + h.r);
  h.r = Math.sqrt(h.area / Math.PI);
}

// A hole moves toward a spot and eats what it can.
function moveHole(g, h, dx, dz, dt, pace = 1) {
  const speed = (7 + h.r * 1.2) * pace;
  const len = Math.hypot(dx, dz);
  if (len > 0.05) {
    const k = Math.min(1, len);
    h.x += (dx / len) * k * speed * dt;
    h.z += (dz / len) * k * speed * dt;
  }
  const half = SIZE / 2;
  h.x = Math.max(-half + h.r, Math.min(half - h.r, h.x));
  h.z = Math.max(-half + h.r, Math.min(half - h.r, h.z));
}

function eatThings(g, h, isMe, ev) {
  for (const t of g.things) {
    if (t.gone || !canEat(h, t)) continue;
    if (Math.hypot(t.x - h.x, t.z - h.z) > h.r - t.r * 0.3) continue;
    t.gone = true;
    t.eater = h;
    t.ft = 0;
    grow(h, t.r, isMe ? 0.34 : g.def?.grow ?? 0.26);
    if (isMe) {
      g.score += KINDS[t.kind].pts;
      g.pops.push({ t: g.t, pts: KINDS[t.kind].pts });
      if (ev.length < 2) ev.push(KINDS[t.kind].pts >= 20 ? 'win' : 'pop');
    }
  }
}

// Can hole a swallow hole b?
export const canSwallow = (a, b) => !a.out && !b.out && b.shield <= 0 && a.r > b.r * (b.isMe ? 1.3 : 1.15) && Math.hypot(a.x - b.x, a.z - b.z) < a.r - b.r * 0.4;

// A swallowed hole comes back a few seconds later at a bit over half its size.
function knockOut(g, h) {
  h.out = RESPAWN;
  h.back = Math.max(START_R, h.r * (h.isMe ? 0.8 : 0.6));
}
function respawn(g, h) {
  const half = SIZE / 2 - 4;
  const r = h.back || START_R;
  Object.assign(h, { x: (g.rnd() * 2 - 1) * half, z: (g.rnd() * 2 - 1) * half, r, area: Math.PI * r * r, out: 0, shield: SHIELD });
}

// Computer holes: chase the best snack nearby, flee bigger holes, hunt smaller ones.
function thinkRival(g, h) {
  const holes = [g, ...g.rivals].filter((o) => o !== h && !o.out);
  const danger = holes.find((o) => o.r > h.r * 1.15 && Math.hypot(o.x - h.x, o.z - h.z) < o.r + 6);
  if (danger) { h.tx = h.x + (h.x - danger.x); h.tz = h.z + (h.z - danger.z); return; }
  const prey = holes.find((o) => h.r > o.r * 1.6 && o.shield <= 0 && Math.hypot(o.x - h.x, o.z - h.z) < 9);
  if (prey) { h.tx = prey.x; h.tz = prey.z; return; }
  let best = null; let bestV = -Infinity;
  for (const t of g.things) {
    if (t.gone || !canEat(h, t)) continue;
    const d = Math.hypot(t.x - h.x, t.z - h.z);
    const v = KINDS[t.kind].pts / (d + 3);
    if (v > bestV) { bestV = v; best = t; }
  }
  if (best) { h.tx = best.x; h.tz = best.z; } else { h.tx = (g.rnd() * 2 - 1) * 30; h.tz = (g.rnd() * 2 - 1) * 30; }
}

export function step(g, dt, input = { x: 0, y: 0 }) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.msgT = Math.max(0, g.msgT - dt);
  const all = [g, ...g.rivals];
  for (const h of all) {
    h.shield = Math.max(0, h.shield - dt);
    if (h.out) { h.out = Math.max(0, h.out - dt); if (!h.out) respawn(g, h); }
  }
  if (!g.out) { moveHole(g, g, input.x, input.y, dt); eatThings(g, g, true, ev); }
  for (const h of g.rivals) {
    if (h.out) continue;
    h.think -= dt;
    if (h.think <= 0) { h.think = 0.8; thinkRival(g, h); }
    moveHole(g, h, h.tx - h.x, h.tz - h.z, dt, g.def?.pace ?? 0.85); // rivals are a bit slower than you
    eatThings(g, h, false, ev);
  }
  // holes swallowing holes
  for (const a of all) for (const b of all) {
    if (a === b || !canSwallow(a, b)) continue;
    grow(a, b.r, 0.6);
    knockOut(g, b);
    if (a === g) { g.score += SWALLOW_HOLE_PTS; g.swallowed += 1; say(g, `You swallowed ${b.name}! +${SWALLOW_HOLE_PTS}`); ev.push('win'); }
    if (b === g) { say(g, `${a.name} swallowed you! You'll be back a bit smaller.`); ev.push('bonk'); }
  }
  // size goals
  const goal = GOALS[g.goal];
  if (goal) {
    if (g.r >= goal.r) { g.score += goal.bonus; g.goalsHit.push(g.goal); say(g, `Goal! Size ${goal.r} +${goal.bonus}`); g.goal += 1; ev.push('win'); }
    else if (g.t > goal.by) { say(g, `Missed size ${goal.r}. Keep going!`); g.goal += 1; }
  }
  for (const t of g.things) if (t.gone) t.ft += dt;
  g.pops = g.pops.filter((p) => g.t - p.t < 0.9);
  if (g.t >= ROUND || !left(g).length) {
    g.over = true;
    g.place = all.filter((h) => h !== g && h.r > g.r).length;
    g.score += PLACE_BONUS[g.place] || 0;
    g.won = g.place === 0; // the biggest hole opens the next city
    ev.push('win');
  }
  return ev;
}
