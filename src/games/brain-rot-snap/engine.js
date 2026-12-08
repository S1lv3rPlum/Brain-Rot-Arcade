// Brain Rot Snap: ride slowly through three zones and photograph the Brain Rot
// Buddies. Drag to aim, tap SNAP. Throw a nugget to lure buddies closer and
// make them happy. Photos score for size, centering, and silly poses.
export const W = 480;
export const H = 800;
export const TOP = 60;
export const VIEW_H = 560;
export const GROUND = TOP + 430; // where buddies stand
export const RIDE_SPEED = 62;
export const FILM = 20;
export const NUGGETS = 6;
export const FRAME = { w: 190, h: 142 };

export const ZONES = [
  { name: 'Jungle Jaunt', from: 0, sky: ['#9be7ff', '#d8f6ff'], ground: '#4caf50', far: '#2e7d32' },
  { name: 'River Boat', from: 1800, sky: ['#ffd6a5', '#fff1d6'], ground: '#3d9bff', far: '#c8a26a' },
  { name: 'Candy Cave', from: 3600, sky: ['#3a1066', '#7a5cff'], ground: '#ff9fc6', far: '#b07cff' },
];
export const RIDE_LEN = 5400;

export const BUDDIES = {
  rizzard: { name: 'Rizzard', color: '#3cbf3c', size: 34, move: 'walk' },
  owl: { name: 'Mewing Owl', color: '#a5683a', size: 28, move: 'fly' },
  frog: { name: 'Chonk Frog', color: '#7ccf4a', size: 36, move: 'peek' },
  bunny: { name: 'Aura Bunny', color: '#ffffff', size: 26, move: 'peek' },
  seal: { name: 'Sigma Seal', color: '#9aa7b8', size: 38, move: 'swim' },
  fish: { name: 'Bloop Fish', color: '#ff9f43', size: 24, move: 'jump' },
  crab: { name: 'Sus Crab', color: '#ff5c5c', size: 24, move: 'walk' },
  dino: { name: 'Dino Nugget', color: '#e0a043', size: 60, move: 'sleep' },
  blob: { name: 'Jelly Blob', color: '#ff5c8a', size: 32, move: 'bounce' },
  cat: { name: 'Noodle Cat', color: '#ffcc33', size: 30, move: 'peek' },
};

// Six rides. Meet the goal to open the next one.
export const LEVELS = [
  { name: 'First Ride', goal: { type: 'score', n: 800 } },
  { name: 'Buddy Collector', goal: { type: 'kinds', n: 6 } },
  { name: 'River Rush', goal: { type: 'score', n: 1200 }, speed: 1.4 },
  { name: 'Silly Season', goal: { type: 'silly', n: 4 }, silly: 0.45 },
  { name: 'Night Safari', goal: { type: 'score', n: 1500 }, film: 15, night: true },
  { name: 'Full Album', goal: { type: 'kinds', n: 10 } },
];
export const goalText = (goal) => (goal.type === 'score' ? `Score ${goal.n}` : goal.type === 'kinds' ? `Photograph ${goal.n} different buddies` : `Snap ${goal.n} silly poses`);
export const goalProgress = (g) => (g.goal.type === 'score' ? g.score : g.goal.type === 'kinds' ? g.kindsShot.length : g.sillyShots);

// Where buddies appear along the ride: [kind, worldX, depth 0.6..1.3]
const SPAWNS = [
  ['rizzard', 520, 1], ['bunny', 760, 0.8], ['owl', 980, 0.9], ['frog', 1250, 1.2], ['cat', 1500, 0.9], ['rizzard', 1680, 0.7],
  ['seal', 2050, 1.1], ['fish', 2300, 1], ['crab', 2560, 1.2], ['owl', 2800, 0.8], ['seal', 3100, 0.8], ['fish', 3350, 1.2],
  ['blob', 3850, 1], ['cat', 4100, 1.2], ['dino', 4400, 1.1], ['blob', 4700, 0.8], ['bunny', 4950, 1], ['dino', 5200, 0.8],
];

export function newGame(rnd = Math.random, level = 0) {
  const L = LEVELS[Math.min(level, LEVELS.length - 1)];
  // each ride moves the buddies around a little so it's not the same every time
  const jitter = (i) => (level ? ((i * 37 + level * 53) % 160) - 80 : 0);
  return {
    level, def: L, goal: L.goal, speed: RIDE_SPEED * (L.speed || 1), sillyChance: L.silly || 0.25, night: !!L.night,
    x: 0, t: 0, aim: { x: W / 2, y: TOP + 300 }, film: L.film || FILM, nuggets: NUGGETS, score: 0, over: false, ended: 0, won: false,
    kindsShot: [], sillyShots: 0,
    buddies: SPAWNS.map(([kind, x, depth], i) => ({ id: i, kind, x: x + jitter(i), baseX: x + jitter(i), depth, phase: rnd() * 6, state: BUDDIES[kind].move === 'sleep' ? 'sleep' : 'idle', stateT: 0, lure: null, vis: 0 })),
    photos: [], lures: [], flash: 0, rnd, shot: null,
  };
}

export const zoneAt = (x) => [...ZONES].reverse().find((z) => x >= z.from) || ZONES[0];

// A buddy's place on screen right now.
export function screenPos(g, b) {
  const def = BUDDIES[b.kind];
  const par = 0.6 + b.depth * 0.4; // closer things slide by faster
  let sx = b.x - g.x * par + 40;
  let sy = GROUND - (1.3 - b.depth) * 160;
  const r = def.size * b.depth;
  const t = g.t + b.phase;
  if (def.move === 'fly') { sy -= 180 + Math.sin(t * 1.5) * 40; sx += Math.sin(t * 0.7) * 60; }
  if (def.move === 'peek') sy += (1 - b.vis) * r * 2;
  if (def.move === 'swim') sy += Math.sin(t * 2) * 6;
  if (def.move === 'jump') { const j = Math.max(0, Math.sin(t * 1.3)); sy -= j * 140; }
  if (def.move === 'bounce') sy -= Math.abs(Math.sin(t * 3)) * 50;
  return { x: sx, y: sy, r };
}

export function setAim(g, x, y) {
  g.aim.x = Math.max(FRAME.w / 2, Math.min(W - FRAME.w / 2, x));
  g.aim.y = Math.max(TOP + FRAME.h / 2, Math.min(TOP + VIEW_H - FRAME.h / 2, y));
}

// Score one photo. Returns { points, best, kinds } (best = the star buddy).
export function judge(g) {
  const fx0 = g.aim.x - FRAME.w / 2;
  const fy0 = g.aim.y - FRAME.h / 2;
  const inFrame = [];
  for (const b of g.buddies) {
    if (b.gone) continue;
    const p = screenPos(g, b);
    if (BUDDIES[b.kind].move === 'peek' && b.vis < 0.4) continue;
    if (p.x < fx0 || p.x > fx0 + FRAME.w || p.y < fy0 || p.y > fy0 + FRAME.h) continue;
    const off = Math.hypot(p.x - g.aim.x, p.y - g.aim.y) / Math.hypot(FRAME.w / 2, FRAME.h / 2);
    const size = Math.min(100, p.r * 2);
    const center = Math.round(100 * (1 - off));
    const pose = b.state === 'silly' ? 150 : b.state === 'happy' ? 100 : b.state === 'sleep' ? 20 : 0;
    inFrame.push({ b, pts: Math.round(size + center + pose) });
  }
  if (!inFrame.length) return { points: 0, best: null, kinds: [] };
  inFrame.sort((a, b) => b.pts - a.pts);
  const kinds = [...new Set(inFrame.map((f) => f.b.kind))];
  const points = inFrame[0].pts + (kinds.length - 1) * 50;
  return { points, best: inFrame[0].b, pose: inFrame[0].b.state, kinds };
}

export function snap(g) {
  if (g.over || g.ended || g.film <= 0) return null;
  g.film -= 1;
  g.flash = 0.25;
  const j = judge(g);
  g.score += j.points;
  if (j.points > 0) {
    for (const k of j.kinds) if (!g.kindsShot.includes(k)) g.kindsShot.push(k);
    if (j.pose === 'silly') g.sillyShots += 1;
  }
  g.shot = { ...j, aim: { ...g.aim }, t: g.t };
  return j.points > 0 ? 'win' : 'tap';
}

export function throwNugget(g) {
  if (g.over || g.ended || g.nuggets <= 0) return null;
  g.nuggets -= 1;
  g.lures.push({ x: g.aim.x, y: GROUND, t: g.t, life: 5 });
  for (const b of g.buddies) {
    const p = screenPos(g, b);
    if (Math.abs(p.x - g.aim.x) < 220) { b.lure = g.lures[g.lures.length - 1]; if (b.state === 'sleep') b.state = 'idle'; }
  }
  return 'hop';
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.flash = Math.max(0, g.flash - dt);
  if (g.ended) { g.ended += dt; if (g.ended > 4) g.over = true; return ev; }
  g.x += (g.speed || RIDE_SPEED) * dt;
  for (const l of g.lures) l.life -= dt;
  g.lures = g.lures.filter((l) => l.life > 0);
  for (const b of g.buddies) {
    const def = BUDDIES[b.kind];
    b.stateT -= dt;
    if (def.move === 'peek') b.vis = Math.max(0, Math.min(1, b.vis + (Math.sin(g.t * 0.9 + b.phase) > -0.2 || b.lure ? dt * 3 : -dt * 3)));
    if (def.move === 'walk') b.x = b.baseX + Math.sin(g.t * 0.6 + b.phase) * 50;
    if (b.lure && b.lure.life > 0) {
      // walk toward the nugget, then be happy about it
      const p = screenPos(g, b);
      const dx = b.lure.x - p.x;
      b.x += Math.sign(dx) * Math.min(Math.abs(dx), 120 * dt);
      b.baseX = b.x;
      if (Math.abs(dx) < 30) { b.state = 'happy'; b.stateT = 2; }
    } else if (b.state !== 'sleep' && b.stateT <= 0) {
      b.state = g.rnd() < (g.sillyChance || 0.25) ? 'silly' : 'idle';
      b.stateT = 1.2 + g.rnd() * 1.6;
    }
  }
  if (g.x >= RIDE_LEN || g.film <= 0) { g.ended = 0.001; g.won = goalProgress(g) >= g.goal.n; ev.push(g.won ? 'win' : 'bonk'); }
  return ev;
}
