// Nugget Kart: three laps against three computer drivers. Auto-gas, steer,
// hold DRIFT through turns for a boost, and grab item boxes.
export const LAPS = 3;
export const SAMPLES = 400;
export const TRACK_W = 11;
export const MAX_SPEED = 24;
export const OFF_TRACK_SPEED = 11;
export const PLACE_POINTS = [400, 250, 150, 80];

// In level order: easier tracks first.
export const TRACKS = [
  { name: 'Ohio Highway', pts: [[0, 70], [70, 60], [80, 0], [60, -60], [0, -70], [-60, -60], [-80, 0], [-60, 60]], ground: '#6cc24a', road: '#4a4a55', sky: '#9be7ff', edge: '#ffcc00' },
  { name: 'Cafeteria Chaos', pts: [[0, 60], [50, 50], [70, 0], [45, -50], [0, -60], [-35, -35], [-10, 0], [-60, 20], [-55, 55]], ground: '#f4e4c4', road: '#b0a898', sky: '#ffe8c8', edge: '#ff5c5c' },
  { name: 'Mall Rush', pts: [[0, 70], [60, 70], [80, 30], [40, 10], [80, -30], [60, -70], [0, -70], [-40, -40], [-80, -60], [-80, 30], [-40, 60]], ground: '#e8e0f0', road: '#c9c4d6', sky: '#ffd6ec', edge: '#ff5c8a' },
  { name: 'Nugget Factory', pts: [[0, 50], [60, 55], [60, 10], [20, 0], [60, -15], [55, -60], [-10, -55], [-60, -40], [-40, 0], [-65, 40]], ground: '#8a8aa0', road: '#e0a043', sky: '#c8c0e0', edge: '#3a3450' },
  { name: 'Skibidi Sewers', pts: [[0, 80], [50, 75], [65, 40], [30, 20], [65, 0], [30, -20], [65, -40], [50, -75], [0, -80], [-50, -75], [-60, -30], [-60, 30], [-50, 75]], ground: '#3a5a4a', road: '#6a7a70', sky: '#2a3a34', edge: '#5bd15b' },
  { name: 'Rainbow Rizz Road', pts: [[0, 80], [75, 40], [70, -20], [20, -30], [60, -70], [-10, -80], [-70, -50], [-50, 0], [-80, 50]], ground: '#bfe9ff', road: '#ff9ad0', sky: '#e8f4ff', edge: '#ffcc33' },
  { name: 'Galaxy Brain Speedway', pts: [[0, 75], [55, 40], [80, -10], [40, -60], [-20, -50], [-10, -10], [-60, -30], [-80, 20], [-45, 60]], ground: '#1b0b3a', road: '#7a5cff', sky: '#05010f', edge: '#3cf0ff' },
  { name: 'Ohio Volcano', pts: [[0, 60], [40, 70], [70, 40], [50, 10], [70, -30], [30, -60], [-10, -40], [-30, -70], [-70, -50], [-60, -10], [-30, 0], [-70, 30], [-40, 60]], ground: '#3a1a14', road: '#5a4a48', sky: '#ff7a3a', edge: '#ff4f1a' },
];

export const ITEMS = ['boost', 'banana', 'rocket', 'shield', 'golden'];
export const ITEM_ICON = { boost: '💨', banana: '🍌', rocket: '🚀', shield: '🛡️', golden: '⭐' };

// Closed Catmull-Rom spline through the control points.
export function sampleTrack(pts, n = SAMPLES) {
  const out = [];
  const m = pts.length;
  for (let i = 0; i < n; i++) {
    const u = (i / n) * m;
    const k = Math.floor(u);
    const t = u - k;
    const [p0, p1, p2, p3] = [pts[(k - 1 + m) % m], pts[k % m], pts[(k + 1) % m], pts[(k + 2) % m]];
    const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
    out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
  }
  return out;
}

function nearest(track, x, z, from) {
  // search a window around the last known spot (and the whole track if lost)
  let best = from;
  let bd = Infinity;
  const look = (i) => { const p = track[(i + SAMPLES) % SAMPLES]; const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = (i + SAMPLES) % SAMPLES; } };
  for (let i = from - 20; i <= from + 40; i++) look(i);
  if (bd > (TRACK_W * 2) ** 2) for (let i = 0; i < SAMPLES; i++) look(i);
  return { idx: best, dist: Math.sqrt(bd) };
}

const COLORS = ['#e0a043', '#3d9bff', '#ff5c8a', '#3cbf3c'];
const NAMES = ['You', 'Rizz Racer', 'Speedy Sigma', 'Turbo Bean'];

export function newGame(rnd = Math.random, trackIndex = Math.floor(rnd() * TRACKS.length)) {
  const def = TRACKS[trackIndex];
  // computer drivers get a bit better on later tracks
  const pro = trackIndex * 0.012;
  const track = sampleTrack(def.pts);
  const [sx, sz] = track[0];
  const [nx, nz] = track[3];
  const heading = Math.atan2(nx - sx, nz - sz);
  const karts = COLORS.map((color, i) => {
    const side = (i % 2 ? 1 : -1) * 2.4;
    const back = Math.floor(i / 2) * 4 + 1;
    return {
      id: i, name: NAMES[i], color, ai: i > 0,
      x: sx - Math.sin(heading) * back + Math.cos(heading) * side,
      z: sz - Math.cos(heading) * back - Math.sin(heading) * side,
      heading, speed: 0, idx: 0, lap: 0, done: false, finishT: 0,
      item: null, spin: 0, boost: 0, shield: 0, golden: 0, drift: 0, skill: 0.85 + pro + rnd() * 0.1,
    };
  });
  // karts behind the start line count as lap -1 until they cross it
  for (const k of karts) { k.idx = nearest(track, k.x, k.z, 0).idx; k.lap = k.idx > SAMPLES / 2 ? -1 : 0; }
  const boxes = [];
  for (const at of [0.22, 0.55, 0.82]) {
    const i = Math.floor(at * SAMPLES);
    const [x, z] = track[i];
    const [x2, z2] = track[(i + 1) % SAMPLES];
    const h = Math.atan2(x2 - x, z2 - z);
    for (const o of [-3.5, 0, 3.5]) boxes.push({ x: x + Math.cos(h) * o, z: z - Math.sin(h) * o, wait: 0 });
  }
  return {
    trackIndex, def, track, karts, boxes, bananas: [], rockets: [], t: 0, countdown: 3, over: false, score: 0,
    input: { steer: 0, drift: false }, rnd, msg: '', msgT: 0, place: 4,
  };
}

export const progressOf = (k) => k.lap * SAMPLES + k.idx;
export const standings = (g) => [...g.karts].sort((a, b) => (a.done && b.done ? a.finishT - b.finishT : b.done - a.done || progressOf(b) - progressOf(a)));

function hit(g, k, ev) {
  if (k.golden > 0) return;
  if (k.shield > 0) { k.shield = 0; return; }
  k.spin = 1.1;
  k.speed *= 0.2;
  if (!k.ai) ev.push('bonk');
}

function giveItem(g, k) {
  const place = standings(g).indexOf(k);
  // catch-up: the further back, the better the item
  const pool = place >= 3 ? ['golden', 'rocket', 'boost', 'boost'] : place === 2 ? ['rocket', 'boost', 'shield', 'banana'] : ['banana', 'shield', 'boost', 'banana'];
  k.item = pool[Math.floor(g.rnd() * pool.length)];
}

export function fireItem(g, k = g.karts[0]) {
  if (!k.item || g.countdown > 0 || k.done) return null;
  const it = k.item;
  k.item = null;
  if (it === 'boost') k.boost = 1.5;
  if (it === 'shield') k.shield = 8;
  if (it === 'golden') { k.golden = 3; k.boost = 3; }
  if (it === 'banana') g.bananas.push({ x: k.x - Math.sin(k.heading) * 3, z: k.z - Math.cos(k.heading) * 3, owner: k.id });
  if (it === 'rocket') {
    const order = standings(g);
    const ahead = order[order.indexOf(k) - 1];
    g.rockets.push({ x: k.x, z: k.z, target: ahead ? ahead.id : null, life: 3, owner: k.id });
  }
  return it === 'boost' || it === 'golden' ? 'win' : 'shoot';
}

function driveAI(g, k, dt, leaderGap) {
  const look = g.track[(k.idx + 14) % SAMPLES];
  const want = Math.atan2(look[0] - k.x, look[1] - k.z);
  let d = want - k.heading;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  k.heading += Math.max(-2.2 * dt, Math.min(2.2 * dt, d));
  // rubber band: slow down a bit when far ahead of you, speed up when behind
  const band = Math.max(-0.12, Math.min(0.12, -leaderGap / (SAMPLES * 2)));
  return MAX_SPEED * (k.skill + band);
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.msgT = Math.max(0, g.msgT - dt);
  if (g.countdown > 0) {
    const before = Math.ceil(g.countdown);
    g.countdown -= dt;
    if (Math.ceil(g.countdown) !== before) ev.push(g.countdown <= 0 ? 'win' : 'tap');
    return ev;
  }
  const me = g.karts[0];
  for (const k of g.karts) {
    k.spin = Math.max(0, k.spin - dt);
    k.boost = Math.max(0, k.boost - dt);
    k.shield = Math.max(0, k.shield - dt);
    k.golden = Math.max(0, k.golden - dt);
    let top = MAX_SPEED;
    if (k.done) top = MAX_SPEED * 0.5;
    if (k.ai && !k.done) top = driveAI(g, k, dt, progressOf(k) - progressOf(me));
    if (!k.ai && !k.done) {
      const turn = g.input.steer * (g.input.drift ? 2.6 : 1.9) * dt * Math.min(1, k.speed / 10);
      k.heading -= turn;
      if (g.input.drift && Math.abs(g.input.steer) > 0.3) k.drift += dt;
      else if (k.drift > 0) { if (k.drift > 0.8) { k.boost = Math.min(1.6, k.drift * 0.8); ev.push('win'); } k.drift = 0; }
    }
    const near = nearest(g.track, k.x, k.z, k.idx);
    const off = near.dist > TRACK_W / 2 + 0.5;
    if (off && k.golden <= 0) top = Math.min(top, OFF_TRACK_SPEED);
    if (k.boost > 0) top = MAX_SPEED * 1.45;
    if (k.spin > 0) { top = 0; k.heading += dt * 12; }
    k.speed += (top - k.speed) * Math.min(1, dt * (k.speed < top ? 1.6 : 3));
    k.x += Math.sin(k.heading) * k.speed * dt;
    k.z += Math.cos(k.heading) * k.speed * dt;
    // laps: crossing from the end of the track back to the start
    if (k.idx > SAMPLES * 0.85 && near.idx < SAMPLES * 0.15) {
      k.lap += 1;
      if (k.lap >= LAPS && !k.done) {
        k.done = true;
        k.finishT = g.t;
        if (!k.ai) { ev.push('win'); }
      } else if (!k.ai) { g.msg = k.lap === LAPS - 1 ? 'FINAL LAP!' : `LAP ${k.lap + 1}`; g.msgT = 1.5; ev.push('coin'); }
    } else if (k.idx < SAMPLES * 0.15 && near.idx > SAMPLES * 0.85) k.lap -= 1; // backwards over the line
    k.idx = near.idx;
    // item boxes
    for (const b of g.boxes) {
      if (b.wait > 0 || k.item || Math.hypot(b.x - k.x, b.z - k.z) > 2.2) continue;
      b.wait = 3;
      giveItem(g, k);
      if (!k.ai) ev.push('coin');
    }
    // AI use items after a moment
    if (k.ai && k.item && g.rnd() < dt * 0.6) fireItem(g, k);
  }
  for (const b of g.boxes) b.wait = Math.max(0, b.wait - dt);
  // bananas
  for (const bn of g.bananas) for (const k of g.karts) {
    if (bn.dead || Math.hypot(bn.x - k.x, bn.z - k.z) > 1.8) continue;
    bn.dead = true;
    hit(g, k, ev);
  }
  g.bananas = g.bananas.filter((b) => !b.dead);
  // rockets fly at their target
  for (const r of g.rockets) {
    r.life -= dt;
    const t = g.karts.find((k) => k.id === r.target);
    if (!t) { r.life = 0; continue; }
    const dx = t.x - r.x;
    const dz = t.z - r.z;
    const d = Math.hypot(dx, dz);
    if (d < 2) { hit(g, t, ev); r.life = 0; if (r.owner === 0) ev.push('boom'); continue; }
    const sp = 55 * dt;
    r.x += (dx / d) * Math.min(sp, d);
    r.z += (dz / d) * Math.min(sp, d);
  }
  g.rockets = g.rockets.filter((r) => r.life > 0);
  g.place = standings(g).indexOf(me) + 1;
  if (me.done) {
    g.over = true;
    g.won = g.place <= 3; // top 3 opens the next track
    g.score = PLACE_POINTS[g.place - 1] + Math.max(0, Math.round((150 - g.t) * 2));
  }
  return ev;
}
