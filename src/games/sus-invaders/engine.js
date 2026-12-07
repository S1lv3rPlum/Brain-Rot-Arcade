// Sus Invaders: blast rows of marching sus aliens before they reach you.
// Hold a finger down to slide and auto-fire. Three lives; waves get faster.
export const W = 480;
export const H = 760;
export const COLS = 8;
export const ROWS = 5;
export const PLAYER_Y = 680;
export const ROW_POINTS = [30, 20, 20, 10, 10];

function wave(g) {
  g.aliens = [];
  const top = 120 + Math.min(4, g.wave - 1) * 16;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) g.aliens.push({ r, c, x: 50 + c * 48, y: top + r * 44, alive: true });
  g.dir = 1;
  g.marchT = 0;
  g.frame = 0;
}

export function newGame(rnd = Math.random) {
  const g = { x: W / 2, target: W / 2, keys: 0, firing: false, shots: [], bombs: [], t: 0, cool: 0, lives: 3, score: 0, wave: 1, over: false, rnd, hurt: 0, ufo: null, ufoT: 12, booms: [] };
  wave(g);
  return g;
}

const alive = (g) => g.aliens.filter((a) => a.alive);
// Fewer aliens = faster march (like the original).
const marchEvery = (g) => Math.max(0.05, (0.55 - (g.wave - 1) * 0.05) * (alive(g).length / (COLS * ROWS)) + 0.04);

export function fire(g) {
  if (g.over || g.cool > 0 || g.shots.length >= 2) return false;
  g.shots.push({ x: g.x, y: PLAYER_Y - 20 });
  g.cool = 0.32;
  return true;
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.cool = Math.max(0, g.cool - dt);
  g.hurt = Math.max(0, g.hurt - dt);
  if (g.keys) g.target = Math.max(24, Math.min(W - 24, g.target + g.keys * 360 * dt));
  g.x += (g.target - g.x) * Math.min(1, dt * 12);
  if (g.firing && fire(g)) ev.push('shoot');

  // march
  g.marchT += dt;
  if (g.marchT >= marchEvery(g)) {
    g.marchT = 0;
    g.frame ^= 1;
    const live = alive(g);
    const edge = live.some((a) => (g.dir > 0 ? a.x > W - 34 : a.x < 34));
    if (edge) { g.dir *= -1; for (const a of live) a.y += 18; } else for (const a of live) a.x += g.dir * 10;
    ev.push('tap');
  }
  // alien bombs, from the bottom alien of a random column
  if (g.rnd() < dt * (0.9 + g.wave * 0.2)) {
    const live = alive(g);
    if (live.length) {
      const a = live[Math.floor(g.rnd() * live.length)];
      const lowest = live.filter((b) => b.c === a.c).sort((p, q) => q.y - p.y)[0];
      g.bombs.push({ x: lowest.x, y: lowest.y + 16 });
    }
  }
  // mystery Ohio saucer
  g.ufoT -= dt;
  if (!g.ufo && g.ufoT <= 0) { g.ufo = { x: -40, y: 80 }; g.ufoT = 15 + g.rnd() * 10; }
  if (g.ufo) { g.ufo.x += 120 * dt; if (g.ufo.x > W + 40) g.ufo = null; }

  for (const s of g.shots) s.y -= 620 * dt;
  for (const b of g.bombs) b.y += 260 * dt;
  // hits
  for (const s of g.shots) {
    if (g.ufo && Math.abs(s.x - g.ufo.x) < 26 && Math.abs(s.y - g.ufo.y) < 14) {
      s.dead = true; g.score += 100; g.booms.push({ x: g.ufo.x, y: g.ufo.y, t: g.t, text: '100' }); g.ufo = null; ev.push('win');
      continue;
    }
    for (const a of g.aliens) {
      if (!a.alive || Math.abs(s.x - a.x) > 18 || Math.abs(s.y - a.y) > 14) continue;
      a.alive = false; s.dead = true; g.score += ROW_POINTS[a.r];
      g.booms.push({ x: a.x, y: a.y, t: g.t });
      ev.push('pop');
      break;
    }
  }
  for (const b of g.bombs) {
    if (g.hurt > 0 || Math.abs(b.x - g.x) > 20 || Math.abs(b.y - PLAYER_Y) > 14) continue;
    b.dead = true;
    g.lives -= 1;
    g.hurt = 1.5;
    g.bombs = [];
    ev.push('boom');
    if (g.lives <= 0) g.over = true;
    break;
  }
  g.shots = g.shots.filter((s) => !s.dead && s.y > 0);
  g.bombs = g.bombs.filter((b) => !b.dead && b.y < H);
  g.booms = g.booms.filter((b) => g.t - b.t < 0.5);
  // invaded!
  if (alive(g).some((a) => a.y > PLAYER_Y - 40)) { g.over = true; ev.push('boom'); }
  if (!alive(g).length) { g.wave += 1; g.score += 100; wave(g); ev.push('win'); }
  return ev;
}
