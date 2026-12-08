// Garden Rot: silly Brain Rots waddle down 5 lanes toward your house. Plant
// defenders with sunbeans to pop them first. Nobody gets eaten: a Brain Rot
// that reaches the house makes a mess, and you lose a heart (or a lane's
// Leaf Blower blows it away, once). 3 worlds x 5 levels.
export const W = 480;
export const H = 800;
export const LANES = 5;
export const ROWS = 9;
export const LANE_W = W / LANES; // 96
export const GRID_TOP = 100;
export const ROW_H = 66;
export const HOUSE_Y = GRID_TOP + ROWS * ROW_H; // 694
export const BAR_Y = 724; // seed packets live below the house strip
export const LEVELS = 15;
export const WORLDS = ['Backyard', 'Night Park', 'Pool Party'];

export const PLANTS = {
  sprout: { name: 'Sunny Sprout', cost: 50, hp: 6, cool: 5, makes: 9 },
  pea: { name: 'Pea Shooter Pod', cost: 100, hp: 6, cool: 5, every: 1.4, dmg: 1 },
  wall: { name: 'Wall-Nut Nugget', cost: 50, hp: 40, cool: 15 },
  ice: { name: 'Ice Pop Flower', cost: 175, hp: 6, cool: 7, every: 1.6, dmg: 1, slow: 3 },
  corn: { name: 'Corn Cannon', cost: 175, hp: 6, cool: 7, every: 2.8, dmg: 3 },
  chili: { name: 'Chili Popper', cost: 150, hp: 99, cool: 25 },
  lily: { name: 'Sticky Slime Lily', cost: 25, hp: 4, cool: 6 },
};
export const UNLOCK = ['sprout', 'pea', 'wall', 'ice', 'corn', 'chili', 'lily'];
export const plantsFor = (level) => UNLOCK.slice(0, Math.min(UNLOCK.length, 2 + level));

// speed in pixels per second down the lane
export const ROTS = {
  snail: { name: 'Skibidi Snail', hp: 10, speed: 7, pts: 10 },
  gnome: { name: 'Ohio Gnome', hp: 16, speed: 9, pts: 15 },
  goat: { name: 'Gyatt Goat', hp: 12, speed: 16, pts: 15 },
  mole: { name: 'Mewing Mole', hp: 12, speed: 10, pts: 20, digs: true },
  floatie: { name: 'Floatie Rot', hp: 22, speed: 9, pts: 20 },
  boss: { name: 'Big Boss Rot', hp: 150, speed: 4, pts: 200, bite: 3 },
};

export const laneX = (lane) => lane * LANE_W + LANE_W / 2;
export const rowY = (row) => GRID_TOP + row * ROW_H + ROW_H / 2;
export const cellAt = (x, y) => {
  if (y < GRID_TOP || y >= HOUSE_Y || x < 0 || x >= W) return null;
  return { lane: Math.floor(x / LANE_W), row: Math.floor((y - GRID_TOP) / ROW_H) };
};

// Who comes, and when, for a level (0-14).
export function waveFor(level) {
  const world = Math.floor(level / 5);
  const n = level % 5;
  const kinds = [
    n >= 3 ? ['snail', 'gnome', 'gnome', 'goat'] : ['snail', 'snail', 'gnome'],
    ['gnome', 'mole', 'goat', 'gnome'],
    ['goat', 'floatie', 'gnome', 'mole', 'floatie'],
  ][world];
  const count = 8 + Math.round(level * 3.5);
  const list = [];
  let t = 18; // time to plant first
  for (let i = 0; i < count; i++) {
    const late = i / count;
    // a big push near the end, where they come two at a time
    const gap = late > 0.75 ? (i % 2 ? 0.3 : 1.6) : Math.max(1.6, 8.5 - level * 0.45 - late * 4);
    t += gap;
    list.push({ t, kind: kinds[(i * 7 + level) % kinds.length], lane: (i * 3 + level * 2 + Math.floor(i / 5)) % LANES });
  }
  if (n === 4) list.push({ t: t + 4, kind: 'boss', lane: 2 });
  return list;
}

export function newGame(level = 0) {
  const world = Math.floor(level / 5);
  return {
    level, world, t: 0, sun: world === 1 ? 250 : 150, hearts: 3, blowers: Array(LANES).fill(true),
    plants: [], shots: [], rots: [], suns: [], booms: [],
    queue: waveFor(level), total: waveFor(level).length, popped: 0,
    seeds: plantsFor(level), cooldown: {}, picked: null, shovel: false,
    skySun: 6, score: 0, over: false, won: false, msg: '', msgT: 0, blowing: [],
  };
}

const say = (g, msg) => { g.msg = msg; g.msgT = 2; };
export const plantAt = (g, lane, row) => g.plants.find((p) => p.lane === lane && p.row === row);

export function pickSeed(g, kind) {
  if (g.over) return null;
  g.shovel = false;
  if (!g.seeds.includes(kind)) return null;
  g.picked = g.picked === kind ? null : kind;
  return 'tap';
}

export function tap(g, x, y) {
  if (g.over) return null;
  // sunbeans first: they float above the lawn
  const sun = g.suns.find((s) => Math.hypot(s.x - x, s.y - y) < 34);
  if (sun) { sun.got = true; g.sun += 25; return 'coin'; }
  const cell = cellAt(x, y);
  if (!cell) return null;
  const here = plantAt(g, cell.lane, cell.row);
  if (g.shovel) {
    g.shovel = false;
    if (here) { g.plants = g.plants.filter((p) => p !== here); return 'pop'; }
    return null;
  }
  if (!g.picked) return null;
  const P = PLANTS[g.picked];
  if (here) { say(g, 'Something is already growing there'); return 'bonk'; }
  if (g.sun < P.cost) { say(g, `Needs ${P.cost} sunbeans`); return 'bonk'; }
  if ((g.cooldown[g.picked] || 0) > g.t) { say(g, 'Still growing back…'); return 'bonk'; }
  g.sun -= P.cost;
  g.cooldown[g.picked] = g.t + P.cool;
  g.plants.push({ kind: g.picked, lane: cell.lane, row: cell.row, hp: P.hp, next: g.t + (P.every || P.makes || 0) * 0.5, born: g.t });
  const kind = g.picked;
  g.picked = null;
  if (kind === 'chili') {
    // clears the whole lane right away, then it's gone
    for (const r of g.rots) if (r.lane === cell.lane) hurt(g, r, r.kind === 'boss' ? 40 : 999);
    g.booms.push({ lane: cell.lane, t: g.t, kind: 'chili' });
    g.plants = g.plants.filter((p) => p.kind !== 'chili');
    return 'boom';
  }
  return 'hop';
}

function hurt(g, r, dmg, slow = 0) {
  if (r.dead) return;
  r.hp -= dmg;
  if (slow) r.slow = Math.max(r.slow, slow);
  if (r.hp <= 0) { r.dead = true; g.popped += 1; g.score += ROTS[r.kind].pts; g.booms.push({ x: laneX(r.lane), y: r.y, t: g.t }); }
}

const rotSpeed = (g, r) => {
  let s = ROTS[r.kind].speed * (r.pace || 1) * (r.slow > 0 ? 0.5 : 1);
  // slime lilies slow anything near them
  if (g.plants.some((p) => p.kind === 'lily' && p.lane === r.lane && Math.abs(rowY(p.row) - r.y) < ROW_H * 1.6)) s *= 0.6;
  return s;
};

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.msgT = Math.max(0, g.msgT - dt);
  // sunbeans from the sky (not at night)
  if (g.world !== 1) {
    g.skySun -= dt;
    if (g.skySun <= 0) { g.skySun = 8; g.suns.push({ x: 40 + Math.random() * (W - 80), y: GRID_TOP - 20, ty: GRID_TOP + 40 + Math.random() * (HOUSE_Y - GRID_TOP - 80), t: g.t }); }
  }
  for (const s of g.suns) {
    if (s.y < s.ty) s.y = Math.min(s.ty, s.y + 60 * dt);
    // kid-friendly: sunbeans collect themselves after a while
    if (g.t - s.t > 7 && !s.got) { s.got = true; g.sun += 25; }
  }
  g.suns = g.suns.filter((s) => !s.got);
  // new Brain Rots
  while (g.queue.length && g.queue[0].t <= g.t) {
    const q = g.queue.shift();
    const R = ROTS[q.kind];
    // later levels: tougher and a bit faster
    const hp = Math.round(R.hp * (1 + g.level * 0.04));
    g.rots.push({ kind: q.kind, lane: q.lane, y: GRID_TOP - 30, hp, max: hp, slow: 0, dug: !R.digs, chew: 0, pace: 1 + g.level * 0.015 });
    if (q.kind === 'boss') { say(g, 'Here comes the Big Boss Rot!'); ev.push('boom'); }
    if (g.queue.length === Math.floor(g.total * 0.25)) say(g, 'A big wave is coming!');
  }
  // plants do their thing
  for (const p of g.plants) {
    const P = PLANTS[p.kind];
    if (p.kind === 'sprout' && g.t >= p.next) {
      p.next = g.t + P.makes;
      g.suns.push({ x: laneX(p.lane) + 18, y: rowY(p.row) - 10, ty: rowY(p.row) - 10, t: g.t });
    }
    if (P.every && g.t >= p.next) {
      // only shoot when a Brain Rot is coming down this lane
      const target = g.rots.find((r) => !r.dead && r.lane === p.lane && r.y < rowY(p.row) + 10 && r.y > GRID_TOP - 40);
      if (target) {
        p.next = g.t + P.every;
        g.shots.push({ lane: p.lane, y: rowY(p.row) - 20, dmg: P.dmg, slow: P.slow || 0, kind: p.kind, speed: p.kind === 'corn' ? 420 : 300 });
        if (ev.length < 2 && !ev.includes('shoot')) ev.push('shoot');
      }
    }
  }
  // shots fly up the lane
  for (const s of g.shots) {
    s.y -= s.speed * dt;
    const hit = g.rots.find((r) => !r.dead && r.lane === s.lane && r.dug && Math.abs(r.y - s.y) < 26);
    if (hit) { hurt(g, hit, s.dmg, s.slow); s.done = true; if (hit.dead && ev.length < 3) ev.push('pop'); }
    if (s.y < GRID_TOP - 40) s.done = true;
  }
  g.shots = g.shots.filter((s) => !s.done);
  // Brain Rots move down, or stop to squish a plant
  for (const r of g.rots) {
    if (r.dead) continue;
    r.slow = Math.max(0, r.slow - dt);
    const block = g.plants.find((p) => p.lane === r.lane && p.kind !== 'lily' && Math.abs(rowY(p.row) - 22 - r.y) < 14);
    if (block && !r.dug) {
      // Mewing Moles dig right under the first plant they meet
      r.y = rowY(block.row) + 30;
      r.dug = true;
      continue;
    }
    if (block) {
      block.hp -= (ROTS[r.kind].bite || 1) * dt;
      r.chew += dt;
      if (block.hp <= 0) g.plants = g.plants.filter((p) => p !== block);
      continue;
    }
    r.y += rotSpeed(g, r) * dt;
    if (r.y > HOUSE_Y) {
      r.dead = true;
      if (g.blowers[r.lane]) {
        // the lane's Leaf Blower blows everything in it away, once
        g.blowers[r.lane] = false;
        g.blowing.push({ lane: r.lane, t: g.t });
        for (const o of g.rots) if (o.lane === r.lane && !o.dead && o.kind !== 'boss') { o.dead = true; g.popped += 1; }
        ev.push('boom');
      } else {
        g.hearts -= 1;
        g.popped += 1;
        say(g, 'Splat! The Brain Rot made a mess!');
        ev.push('bonk');
        if (g.hearts <= 0) { g.over = true; g.won = false; ev.push('bonk'); }
      }
    }
  }
  g.rots = g.rots.filter((r) => !r.dead);
  g.booms = g.booms.filter((b) => g.t - b.t < 0.6);
  g.blowing = g.blowing.filter((b) => g.t - b.t < 1.2);
  // level done
  if (!g.over && !g.queue.length && !g.rots.length) {
    g.over = true;
    g.won = true;
    g.score += 300 + g.level * 40 + g.hearts * 100 + g.blowers.filter(Boolean).length * 30;
    ev.push('win');
  }
  return ev;
}
