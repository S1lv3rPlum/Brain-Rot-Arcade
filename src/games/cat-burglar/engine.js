// Cat Burglar: sneak across rooftops at night as a masked cat. Run, jump,
// climb walls, whip guard dogs with your tail, grab gems and yarn, and dodge
// searchlights. Eight levels (pick one); Big Dog guards levels 4 and 8.
import { LEVELS } from './levels.js';

export const T = 32;
const GRAV = 1700;
const RUN = 190;
const JUMP = 610;
const CLIMB = 140;
export const WHIP_T = 0.25;
export const WHIP_REACH = 46;
const HURT_T = 1.2;

const solidCh = (c) => c === '#' || c === '=';

function loadLevel(g) {
  const L = LEVELS[g.level];
  g.map = L.map.map((row) => row.split(''));
  g.cols = Math.max(...L.map.map((r) => r.length));
  g.rows = L.map.length;
  g.items = [];
  g.dogs = [];
  g.lights = [];
  g.boss = null;
  g.map.forEach((row, y) => row.forEach((c, x) => {
    const px = x * T;
    const py = y * T;
    if (c === 'P') g.start = { x: px + 4, y: py };
    if (c === 'G' || c === 'y') g.items.push({ kind: c === 'G' ? 'gem' : 'yarn', x: px + T / 2, y: py + T / 2 });
    if (c === 'D') g.dogs.push({ x: px, y: py + 4, w: 30, h: 28, vx: 60, stun: 0, alive: true });
    if (c === 'L') g.lights.push({ x: px + T / 2, y: py, a: 0, speed: 0.9 + g.level * 0.2 });
    if (c === 'B') g.boss = { x: px, y: py - 24, w: 56, h: 52, vx: 70 + (L.bossHp || 3) * 8, vy: 0, hp: L.bossHp || 3, hurt: 0, alive: true, jumpT: 2 };
    if (c === 'E') g.exit = { x: px, y: py };
    if ('PGyDLBE'.includes(c)) row[x] = '.';
  }));
  Object.assign(g.cat, { x: g.start.x, y: g.start.y, vx: 0, vy: 0, onGround: false, onWall: 0, face: 1, whip: 0 });
  g.levelT = 0;
  g.banner = 1.4;
}

export function newGame(level = 0) {
  const g = { level: Math.min(level, LEVELS.length - 1), lives: 3, score: 0, t: 0, over: false, won: false, cat: { w: 22, h: 26 }, keys: { left: false, right: false, up: false, down: false }, jumpQ: 0, hurt: 0, pops: [], clear: 0 };
  loadLevel(g);
  return g;
}

export function tileAt(g, px, py) {
  const x = Math.floor(px / T);
  const y = Math.floor(py / T);
  if (x < 0 || x >= g.cols) return '#';
  if (y < 0) return '.';
  if (y >= g.rows) return '.';
  return g.map[y][x] || '.';
}
const solidAt = (g, px, py) => solidCh(tileAt(g, px, py));

function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

export function jump(g) { g.jumpQ = 0.15; }
export function whip(g) {
  if (g.cat.whip > 0 || g.over) return null;
  g.cat.whip = WHIP_T;
  return 'shoot';
}

function hurt(g, ev) {
  if (g.hurt > 0) return;
  g.lives -= 1;
  g.hurt = HURT_T;
  ev.push('bonk');
  if (g.lives <= 0) { g.over = true; return; }
  Object.assign(g.cat, { x: g.start.x, y: g.start.y, vx: 0, vy: 0 });
}

function moveCat(g, dt, ev) {
  const c = g.cat;
  const dir = (g.keys.right ? 1 : 0) - (g.keys.left ? 1 : 0);
  if (dir) c.face = dir;
  c.vx = dir * RUN;
  // climbing: hold up (or toward the wall) next to a wall
  const wallL = solidAt(g, c.x - 2, c.y + 4) || solidAt(g, c.x - 2, c.y + c.h - 4);
  const wallR = solidAt(g, c.x + c.w + 2, c.y + 4) || solidAt(g, c.x + c.w + 2, c.y + c.h - 4);
  c.onWall = !c.onGround && ((wallL && dir < 0) || (wallR && dir > 0)) ? (wallL && dir < 0 ? -1 : 1) : 0;
  if (c.onWall && g.keys.up) c.vy = -CLIMB;
  else if (c.onWall) c.vy = Math.min(c.vy + GRAV * dt, 90); // slow slide
  else c.vy = Math.min(c.vy + GRAV * dt, 900);
  g.jumpQ = Math.max(0, g.jumpQ - dt);
  if (g.jumpQ > 0 && (c.onGround || c.onWall)) {
    c.vy = -JUMP;
    if (c.onWall) c.vx = -c.onWall * RUN * 1.4; // wall jump pushes away
    g.jumpQ = 0;
    ev.push('hop');
  }
  // move x then y, against tiles
  c.x += c.vx * dt;
  if (c.vx > 0 && (solidAt(g, c.x + c.w, c.y + 2) || solidAt(g, c.x + c.w, c.y + c.h - 2))) c.x = Math.floor((c.x + c.w) / T) * T - c.w - 0.01;
  if (c.vx < 0 && (solidAt(g, c.x, c.y + 2) || solidAt(g, c.x, c.y + c.h - 2))) c.x = Math.floor(c.x / T + 1) * T + 0.01;
  c.y += c.vy * dt;
  c.onGround = false;
  if (c.vy > 0 && (solidAt(g, c.x + 3, c.y + c.h) || solidAt(g, c.x + c.w - 3, c.y + c.h))) { c.y = Math.floor((c.y + c.h) / T) * T - c.h; c.vy = 0; c.onGround = true; }
  if (c.vy < 0 && (solidAt(g, c.x + 3, c.y) || solidAt(g, c.x + c.w - 3, c.y))) { c.y = Math.floor(c.y / T + 1) * T; c.vy = 0; }
  c.whip = Math.max(0, c.whip - dt);
  // spikes, falling off the bottom
  if (tileAt(g, c.x + c.w / 2, c.y + c.h - 2) === '^' || c.y > g.rows * T + 60) hurt(g, ev);
}

const whipBox = (c) => ({ x: c.face > 0 ? c.x + c.w : c.x - WHIP_REACH, y: c.y + 4, w: WHIP_REACH, h: c.h - 8 });

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.pops = g.pops.filter((p) => g.t - p.t < 0.8);
  if (g.banner > 0) { g.banner -= dt; return ev; }
  if (g.clear > 0) {
    g.clear -= dt;
    if (g.clear <= 0) {
      // one level per run: the level picker opens the next one
      g.won = true;
      g.over = true;
    }
    return ev;
  }
  g.levelT += dt;
  g.hurt = Math.max(0, g.hurt - dt);
  moveCat(g, dt, ev);
  const c = g.cat;
  const me = { x: c.x, y: c.y, w: c.w, h: c.h };
  // pick ups
  for (const it of g.items) {
    if (it.got || Math.abs(it.x - (c.x + c.w / 2)) > 20 || Math.abs(it.y - (c.y + c.h / 2)) > 22) continue;
    it.got = true;
    const pts = it.kind === 'gem' ? 50 : 10;
    g.score += pts;
    g.pops.push({ x: it.x, y: it.y, t: g.t, text: `+${pts}` });
    ev.push(it.kind === 'gem' ? 'win' : 'coin');
  }
  // guard dogs patrol their ledge
  for (const d of g.dogs) {
    if (!d.alive) continue;
    if (d.stun > 0) { d.stun -= dt; continue; }
    const ahead = d.vx > 0 ? d.x + d.w + 2 : d.x - 2;
    if (!solidAt(g, ahead, d.y + d.h + 4) || solidAt(g, ahead, d.y + d.h / 2)) d.vx = -d.vx;
    d.x += d.vx * dt;
    if (c.whip > 0 && overlap(whipBox(c), d)) { d.alive = false; g.score += 100; g.pops.push({ x: d.x, y: d.y, t: g.t, text: 'BONK +100' }); ev.push('pop'); continue; }
    if (overlap(me, d)) hurt(g, ev);
  }
  // searchlights sweep back and forth
  for (const l of g.lights) {
    l.a = Math.sin(g.t * l.speed) * 0.9;
    const dx = c.x + c.w / 2 - l.x;
    const dy = c.y + c.h / 2 - l.y;
    if (dy > 0 && dy < 9 * T) {
      const ang = Math.atan2(dx, dy);
      if (Math.abs(ang - l.a) < 0.14) hurt(g, ev);
    }
  }
  // Big Dog
  const b = g.boss;
  if (b?.alive) {
    b.hurt = Math.max(0, b.hurt - dt);
    b.jumpT -= dt;
    b.vy += GRAV * dt;
    if (b.jumpT <= 0 && b.vy === 0) { b.vy = -520; b.jumpT = 2 + Math.random() * 1.5; }
    b.x += b.vx * (b.hurt > 0 ? -1.5 : 1) * dt;
    b.y += b.vy * dt;
    if (solidAt(g, b.x + b.w / 2, b.y + b.h)) { b.y = Math.floor((b.y + b.h) / T) * T - b.h; b.vy = 0; }
    if (b.x < T || b.x + b.w > (g.cols - 1) * T) b.vx = -b.vx;
    if (c.whip > 0 && b.hurt <= 0 && overlap(whipBox(c), b)) {
      b.hp -= 1; b.hurt = 0.8; ev.push('boom');
      if (b.hp <= 0) { b.alive = false; g.score += 500; g.pops.push({ x: b.x, y: b.y, t: g.t, text: 'BIG DOG BONKED! +500' }); ev.push('win'); }
    } else if (b.hurt <= 0 && overlap(me, b)) hurt(g, ev);
  }
  // exit window (the boss level's exit opens once Big Dog is bonked)
  if (g.exit && (!g.boss || !g.boss.alive) && overlap(me, { x: g.exit.x, y: g.exit.y, w: T, h: T })) {
    g.score += 200 + Math.max(0, Math.round((90 - g.levelT) * 3));
    g.clear = 1.5;
    ev.push('win');
  }
  return ev;
}

export { LEVELS };
