// Ohio Dodge: slide left and right to dodge falling rubber ducks, sneakers,
// and pizza. W coins give a shield that blocks one hit. Three hearts.
export const W = 480;
export const H = 760;
export const PLAYER_Y = 660;
export const PLAYER_R = 22;
export const KINDS = ['duck', 'sneaker', 'pizza'];

// Stages (by score): new grid color and a new twist each time.
export const STAGES = [
  { at: 0, name: 'Ohio Mall', grid: '0,229,255' },
  { at: 200, name: 'Duck Pond', note: 'Ducks swim side to side!', grid: '255,225,77', wobble: true },
  { at: 450, name: 'Sneaker Storm', note: 'Sneakers come in pairs', grid: '255,79,216', wobble: true, pairs: true },
  { at: 750, name: 'Pizza Party', note: 'GIANT pizzas!', grid: '255,159,42', wobble: true, pairs: true, giant: true },
  { at: 1100, name: 'Ohio Lasers', note: 'Dodge the laser beams!', grid: '60,255,106', wobble: true, pairs: true, giant: true, lasers: true },
];
export const LASER_W = 70;

export function newGame(rnd = Math.random) {
  return { x: W / 2, target: W / 2, keys: 0, things: [], t: 0, spawn: 0.6, score: 0, hearts: 3, shield: 0, hurt: 0, over: false, rnd, coins: 0, pops: [], stage: 0, stageT: 0, lasers: [], laserT: 6 };
}

const speedAt = (t) => 220 + Math.min(380, t * 6);
const spawnEvery = (t) => Math.max(0.25, 0.75 - t * 0.008);

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.score += dt * 10;
  g.hurt = Math.max(0, g.hurt - dt);
  g.stageT = Math.max(0, g.stageT - dt);
  let si = 0;
  for (let k = 0; k < STAGES.length; k++) if (g.score >= STAGES[k].at) si = k;
  if (si > g.stage) { g.stage = si; g.stageT = 2.6; ev.push('win'); }
  const st = STAGES[g.stage];
  // move toward the finger, or with the keys
  if (g.keys) g.target = Math.max(PLAYER_R, Math.min(W - PLAYER_R, g.target + g.keys * 420 * dt));
  g.x += (g.target - g.x) * Math.min(1, dt * 14);
  g.spawn -= dt;
  if (g.spawn <= 0) {
    g.spawn = spawnEvery(g.t);
    const coin = g.rnd() < 0.12;
    const kind = coin ? 'coin' : KINDS[Math.floor(g.rnd() * KINDS.length)];
    const giant = st.giant && kind === 'pizza' && g.rnd() < 0.5;
    const one = {
      kind, x: 30 + g.rnd() * (W - 60), y: -30, r: coin ? 18 : giant ? 44 : 24, giant,
      vy: speedAt(g.t) * (0.8 + g.rnd() * 0.4) * (giant ? 0.7 : 1), spin: g.rnd() * 6,
      wob: st.wobble && kind === 'duck' ? 60 + g.rnd() * 40 : 0, base: 0,
    };
    one.base = Math.max(30 + one.wob, Math.min(W - 30 - one.wob, one.x));
    g.things.push(one);
    // Sneaker Storm: a second sneaker right beside it
    if (st.pairs && kind === 'sneaker') g.things.push({ ...one, x: one.x > W / 2 ? one.x - 110 : one.x + 110, base: 0, wob: 0 });
  }
  for (const o of g.things) {
    o.y += o.vy * dt;
    o.spin += dt * 3;
    if (o.wob) o.x = o.base + Math.sin(o.y / 50) * o.wob;
  }
  // Ohio Lasers: a column flashes a warning, then the beam fires
  if (st.lasers) {
    g.laserT -= dt;
    if (g.laserT <= 0) { g.laserT = 3.5 + g.rnd() * 2; g.lasers.push({ x: LASER_W / 2 + g.rnd() * (W - LASER_W), t: 0 }); }
  }
  for (const l of g.lasers) {
    l.t += dt;
    if (l.t > 1.2 && l.t < 1.7 && !l.hit && Math.abs(g.x - l.x) < LASER_W / 2 + PLAYER_R - 8 && !(g.hurt > 0)) {
      l.hit = true;
      if (g.shield) { g.shield = 0; g.hurt = 0.6; ev.push('pop'); } else { g.hearts -= 1; g.hurt = 1.2; ev.push('bonk'); if (g.hearts <= 0) g.over = true; }
    }
  }
  g.lasers = g.lasers.filter((l) => l.t < 1.8);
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
