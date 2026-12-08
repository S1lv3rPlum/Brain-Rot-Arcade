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

// Stages: new scenery and a new twist as your score climbs.
export const STAGES = [
  { at: 0, name: 'Snack City', sky: '#5ec8f0', city: '#a7e3a0', ground: '#ded895', grass: '#7ccf3a' },
  { at: 10, name: 'Sunset Fry Town', note: 'The fries start to wiggle!', sky: '#ff9a5a', city: '#e0705a', ground: '#e8c080', grass: '#c8a040', move: 30 },
  { at: 25, name: 'Nugget Night', note: 'Wigglier fries, tighter gaps', sky: '#1b1446', city: '#2c2470', ground: '#5a5080', grass: '#3a3470', stars: true, move: 45, gapCut: 10 },
  { at: 45, name: 'Ohio Storm', note: 'Watch out for wind gusts!', sky: '#4a4466', city: '#3a3450', ground: '#6a6680', grass: '#4a6a4a', move: 55, gapCut: 15, wind: true, rain: true },
  { at: 70, name: 'Galaxy Fry Belt', note: 'Floaty space gravity!', sky: '#05010f', city: '#1b0b3a', ground: '#3a2a80', grass: '#7a5cff', stars: true, move: 70, gapCut: 20, gravity: 0.8 },
];

export function newGame(rand = Math.random) {
  return { y: H / 2 - 40, vy: 0, pipes: [], score: 0, dist: 0, over: false, started: false, rand, t: 0, stage: 0, stageT: 0 };
}

export function flap(g) {
  if (g.over) return;
  g.started = true;
  g.vy = TUNING.flap;
}

const gapFor = (score) => Math.max(TUNING.minGap, TUNING.gap - score * 2);

function addPipe(g, x) {
  const st = STAGES[g.stage || 0];
  const gap = Math.max(135, gapFor(g.score) - (st.gapCut || 0));
  const move = st.move || 0;
  const base = 90 + move + g.rand() * (GROUND - 180 - gap - move * 2);
  g.pipes.push({ x, top: base, base, move, phase: g.rand() * 6, gap, scored: false });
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
  g.stageT = Math.max(0, (g.stageT || 0) - dt);
  const st = STAGES[g.stage || 0];
  g.vy += TUNING.gravity * (st.gravity || 1) * dt;
  // Ohio Storm: gusts push you up and down
  if (st.wind) g.vy += Math.sin(g.t * 0.9) * 260 * dt;
  g.y += g.vy * dt;
  g.dist += speed * dt;

  if (g.pipes.length === 0) addPipe(g, W + 60);
  const last = g.pipes[g.pipes.length - 1];
  if (last.x < W + 60 - TUNING.spacing) addPipe(g, last.x + TUNING.spacing);

  const bx = W * 0.3;
  const r = TUNING.radius;
  for (const p of g.pipes) {
    p.x -= speed * dt;
    if (p.move) p.top = p.base + Math.sin(g.t * 1.5 + p.phase) * p.move;
    if (!p.scored && p.x + 35 < bx) {
      p.scored = true;
      g.score += 1;
      ev.push('point');
      // next stage?
      let i = 0;
      for (let k = 0; k < STAGES.length; k++) if (g.score >= STAGES[k].at) i = k;
      if (i > g.stage) { g.stage = i; g.stageT = 2.6; ev.push('stage'); }
    }
    const inX = bx + r > p.x - 35 && bx - r < p.x + 35;
    const inGap = g.y - r > p.top && g.y + r < p.top + p.gap;
    if (inX && !inGap) { g.over = true; }
  }
  g.pipes = g.pipes.filter((p) => p.x > -80);
  if (g.y + r > GROUND || g.y - r < 0) g.over = true;
  if (g.over) ev.push('bonk');
  return ev;
}
