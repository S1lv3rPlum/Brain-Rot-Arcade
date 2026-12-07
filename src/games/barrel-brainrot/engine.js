// Barrel Brainrot: climb ladders to the top while the Big Chef rolls
// meatballs down at you. Jump over meatballs for points. Three lives.
export const W = 480;
export const H = 800;
export const TIER_Y = [690, 570, 450, 330, 210]; // walkways, bottom to top
export const GOAL_Y = 110;
export const LEFT = 30;
export const RIGHT = W - 30;
// Ladders between tier t and t+1 (x positions). The last one goes up to the goal.
export const LADDERS = [[410, 190], [70, 290], [410, 170], [70, 300], [240]];
export const WALK = 150;
export const CLIMB = 110;
export const JUMP_T = 0.55;
export const JUMP_H = 44;

// Meatballs roll right on the top walkway, then switch each tier down.
export const rollDir = (t) => ((TIER_Y.length - 1 - t) % 2 === 0 ? 1 : -1);

function startLevel(g) {
  g.x = LEFT + 20;
  g.tier = 0;
  g.climb = null; // { from, to, p, x }
  g.jump = 0;
  g.balls = [];
  g.spawn = 1.5;
  g.bestTier = 0;
  g.levelT = 0;
}

export function newGame(rnd = Math.random) {
  const g = { lives: 3, score: 0, level: 1, t: 0, over: false, rnd, hold: 0, wantUp: 0, hurt: 0, won: 0, pops: [] };
  startLevel(g);
  return g;
}

const ladderAt = (tier, x) => (LADDERS[tier] || []).find((lx) => Math.abs(lx - x) < 18);

export function jump(g) {
  if (g.over || g.climb || g.jump > 0 || g.won > 0 || g.hurt > 0) return null;
  g.jump = JUMP_T;
  return 'hop';
}

const ballSpeed = (g) => 120 + g.level * 18;

function hit(g, ev) {
  g.lives -= 1;
  g.hurt = 1.4;
  ev.push('bonk');
  if (g.lives <= 0) g.over = true;
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.levelT += dt;
  g.pops = g.pops.filter((p) => g.t - p.t < 0.8);
  if (g.won > 0) {
    g.won -= dt;
    if (g.won <= 0) { g.level += 1; startLevel(g); }
    return ev;
  }
  if (g.hurt > 0) {
    g.hurt -= dt;
    if (g.hurt <= 0 && !g.over) startLevel(g);
    return ev;
  }

  // climbing
  if (g.climb) {
    const dir = g.wantUp;
    if (dir) {
      g.climb.p = Math.max(0, Math.min(1, g.climb.p + (dir * CLIMB * dt) / (TIER_Y[0] - TIER_Y[1])));
      if (g.climb.p >= 1) {
        g.tier = g.climb.to;
        g.climb = null;
        if (g.tier >= TIER_Y.length) { g.won = 2; g.score += 500 + Math.max(0, Math.round((60 - g.levelT) * 5)); ev.push('win'); return ev; }
        if (g.tier > g.bestTier) { g.bestTier = g.tier; g.score += 10; }
      } else if (g.climb.p <= 0) {
        g.climb = null;
      }
    }
  } else {
    if (g.hold) g.x = Math.max(LEFT, Math.min(RIGHT, g.x + g.hold * WALK * dt));
    if (g.wantUp > 0 && g.jump <= 0) {
      const lx = ladderAt(g.tier, g.x);
      if (lx != null) { g.x = lx; g.climb = { from: g.tier, to: g.tier + 1, p: 0.01 }; }
    } else if (g.wantUp < 0 && g.jump <= 0 && g.tier > 0) {
      const lx = ladderAt(g.tier - 1, g.x);
      if (lx != null) { g.x = lx; g.tier -= 1; g.climb = { from: g.tier, to: g.tier + 1, p: 0.99 }; }
    }
  }
  if (g.jump > 0) g.jump = Math.max(0, g.jump - dt);

  // the Big Chef throws meatballs from the top-left
  g.spawn -= dt;
  if (g.spawn <= 0) {
    g.spawn = Math.max(1.1, 2.8 - g.level * 0.25) * (0.7 + g.rnd() * 0.6);
    g.balls.push({ x: LEFT + 30, tier: TIER_Y.length - 1, fall: 0, spin: 0 });
  }
  const sp = ballSpeed(g);
  for (const b of g.balls) {
    b.spin += dt * 8;
    if (b.fall > 0) {
      // dropping to the tier below
      b.fall -= dt;
      if (b.fall <= 0) b.tier -= 1;
      continue;
    }
    const d = rollDir(b.tier);
    const before = b.x;
    b.x += d * sp * dt;
    // sometimes take a ladder down
    const lad = (LADDERS[b.tier - 1] || []).find((lx) => (before - lx) * (b.x - lx) <= 0);
    if (lad != null && b.tier > 0 && g.rnd() < 0.3) { b.x = lad; b.fall = 0.4; continue; }
    if (b.x > RIGHT + 10 || b.x < LEFT - 10) {
      if (b.tier === 0) b.gone = true;
      else { b.x = Math.max(LEFT, Math.min(RIGHT, b.x)); b.fall = 0.4; }
    }
  }
  // collisions and jump-over points
  const myY = g.climb ? null : g.tier;
  for (const b of g.balls) {
    if (b.fall > 0 || b.gone || b.tier !== myY) continue;
    const close = Math.abs(b.x - g.x) < 18;
    const height = g.jump > 0 ? Math.sin((1 - g.jump / JUMP_T) * Math.PI) * JUMP_H : 0;
    if (close && height < 16) { hit(g, ev); return ev; }
    if (close && height >= 16 && !b.jumped) { b.jumped = true; g.score += 100; g.pops.push({ x: g.x, y: TIER_Y[g.tier] - 60, t: g.t }); ev.push('coin'); }
  }
  g.balls = g.balls.filter((b) => !b.gone);
  return ev;
}

// Where you are drawn.
export function playerPos(g) {
  if (g.climb) {
    const y0 = TIER_Y[g.climb.from];
    const y1 = g.climb.to >= TIER_Y.length ? GOAL_Y : TIER_Y[g.climb.to];
    return { x: g.x, y: y0 + (y1 - y0) * g.climb.p, climbing: true };
  }
  const y = g.tier >= TIER_Y.length ? GOAL_Y : TIER_Y[g.tier];
  const lift = g.jump > 0 ? Math.sin((1 - g.jump / JUMP_T) * Math.PI) * JUMP_H : 0;
  return { x: g.x, y: y - lift, climbing: false };
}
