// Black Hole Rizz: drive a hole around a little city and swallow anything
// smaller than you. Swallowing makes the hole bigger. Two minutes.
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
  return things.filter((t) => Math.abs(t.x) < half - 1 && Math.abs(t.z) < half - 1);
}

export function newGame(rnd = Math.random) {
  return { x: 0, z: 0, r: START_R, area: Math.PI * START_R * START_R, things: buildCity(rnd), falling: [], score: 0, t: 0, over: false, pops: [] };
}

export const canEat = (g, thing) => thing.r < g.r * 0.92;

export function step(g, dt, input = { x: 0, y: 0 }) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  const speed = 7 + g.r * 1.2;
  const len = Math.hypot(input.x, input.y);
  if (len > 0.05) {
    const k = Math.min(1, len);
    g.x += (input.x / len) * k * speed * dt;
    g.z += (input.y / len) * k * speed * dt;
  }
  const half = SIZE / 2;
  g.x = Math.max(-half + g.r, Math.min(half - g.r, g.x));
  g.z = Math.max(-half + g.r, Math.min(half - g.r, g.z));
  for (const t of g.things) {
    if (t.gone || !canEat(g, t)) continue;
    if (Math.hypot(t.x - g.x, t.z - g.z) > g.r - t.r * 0.3) continue;
    t.gone = true;
    g.falling.push({ ...t, ft: 0 });
    g.score += KINDS[t.kind].pts;
    g.area += Math.PI * t.r * t.r * 0.42;
    g.r = Math.sqrt(g.area / Math.PI);
    g.pops.push({ t: g.t, pts: KINDS[t.kind].pts });
    if (ev.length < 2) ev.push(KINDS[t.kind].pts >= 20 ? 'win' : 'pop');
  }
  g.things = g.things.filter((t) => !t.gone);
  for (const f of g.falling) f.ft += dt;
  g.falling = g.falling.filter((f) => f.ft < 0.8);
  g.pops = g.pops.filter((p) => g.t - p.t < 0.9);
  if (g.t >= ROUND || !g.things.length) { g.over = true; ev.push('win'); }
  return ev;
}
