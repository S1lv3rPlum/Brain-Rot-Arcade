// Flappy Nugget game logic, separate from drawing so it can be tested.
export const W = 400;
export const H = 700;
export const GROUND = 640;

export const TUNING = {
  gravity: 1500,
  flap: -460,
  speed: 150,       // starting scroll speed (px/s)
  speedUp: 3,       // added per point
  maxSpeed: 260,
  gap: 190,         // roomy for little kids
  minGap: 150,
  spacing: 230,
  radius: 20,
};

export function newGame(rand = Math.random) {
  return { y: H / 2 - 40, vy: 0, pipes: [], score: 0, dist: 0, over: false, started: false, rand, t: 0 };
}

export function flap(g) {
  if (g.over) return;
  g.started = true;
  g.vy = TUNING.flap;
}

const gapFor = (score) => Math.max(TUNING.minGap, TUNING.gap - score * 2);

function addPipe(g, x) {
  const gap = gapFor(g.score);
  const top = 90 + g.rand() * (GROUND - 180 - gap);
  g.pipes.push({ x, top, gap, scored: false });
}

// Advance the game by dt seconds. Returns events: ['point'] or ['bonk'].
export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  if (!g.started) {
    g.y = H / 2 - 40 + Math.sin(g.t * 4) * 8;
    return ev;
  }
  const speed = Math.min(TUNING.maxSpeed, TUNING.speed + g.score * TUNING.speedUp);
  g.vy += TUNING.gravity * dt;
  g.y += g.vy * dt;
  g.dist += speed * dt;

  if (g.pipes.length === 0) addPipe(g, W + 60);
  const last = g.pipes[g.pipes.length - 1];
  if (last.x < W + 60 - TUNING.spacing) addPipe(g, last.x + TUNING.spacing);

  const bx = W * 0.3;
  const r = TUNING.radius;
  for (const p of g.pipes) {
    p.x -= speed * dt;
    if (!p.scored && p.x + 35 < bx) { p.scored = true; g.score += 1; ev.push('point'); }
    const inX = bx + r > p.x - 35 && bx - r < p.x + 35;
    const inGap = g.y - r > p.top && g.y + r < p.top + p.gap;
    if (inX && !inGap) { g.over = true; }
  }
  g.pipes = g.pipes.filter((p) => p.x > -80);
  if (g.y + r > GROUND || g.y - r < 0) g.over = true;
  if (g.over) ev.push('bonk');
  return ev;
}
