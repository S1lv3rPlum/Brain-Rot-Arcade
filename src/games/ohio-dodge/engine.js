// Ohio Dodge: slide left and right to dodge falling rubber ducks, sneakers,
// and pizza. W coins give a shield that blocks one hit. Three hearts.
export const W = 480;
export const H = 760;
export const PLAYER_Y = 660;
export const PLAYER_R = 22;
export const KINDS = ['duck', 'sneaker', 'pizza'];

export function newGame(rnd = Math.random) {
  return { x: W / 2, target: W / 2, keys: 0, things: [], t: 0, spawn: 0.6, score: 0, hearts: 3, shield: 0, hurt: 0, over: false, rnd, coins: 0, pops: [] };
}

const speedAt = (t) => 220 + Math.min(380, t * 6);
const spawnEvery = (t) => Math.max(0.25, 0.75 - t * 0.008);

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.score += dt * 10;
  g.hurt = Math.max(0, g.hurt - dt);
  // move toward the finger, or with the keys
  if (g.keys) g.target = Math.max(PLAYER_R, Math.min(W - PLAYER_R, g.target + g.keys * 420 * dt));
  g.x += (g.target - g.x) * Math.min(1, dt * 14);
  g.spawn -= dt;
  if (g.spawn <= 0) {
    g.spawn = spawnEvery(g.t);
    const coin = g.rnd() < 0.12;
    g.things.push({
      kind: coin ? 'coin' : KINDS[Math.floor(g.rnd() * KINDS.length)],
      x: 30 + g.rnd() * (W - 60), y: -30, r: coin ? 18 : 24,
      vy: speedAt(g.t) * (0.8 + g.rnd() * 0.4), spin: g.rnd() * 6,
    });
  }
  for (const o of g.things) { o.y += o.vy * dt; o.spin += dt * 3; }
  for (const o of g.things) {
    if (o.hit || Math.hypot(o.x - g.x, o.y - PLAYER_Y) > o.r + PLAYER_R - 6) continue;
    o.hit = true;
    if (o.kind === 'coin') {
      g.shield = 1;
      g.coins += 1;
      g.score += 25;
      g.pops.push({ x: o.x, y: o.y, t: g.t, text: 'SHIELD +25' });
      ev.push('coin');
    } else if (g.hurt > 0) {
      // just got hit; a moment of safety
    } else if (g.shield) {
      g.shield = 0;
      g.hurt = 0.6;
      ev.push('pop');
    } else {
      g.hearts -= 1;
      g.hurt = 1.2;
      ev.push('bonk');
      if (g.hearts <= 0) g.over = true;
    }
  }
  g.things = g.things.filter((o) => !o.hit && o.y < H + 40);
  g.pops = g.pops.filter((p) => g.t - p.t < 1);
  return ev;
}
