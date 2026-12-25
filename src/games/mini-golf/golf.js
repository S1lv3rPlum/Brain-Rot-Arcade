// Sugar Rush Mini Golf: courses and ball physics (no screen code).
// Each hole lives on its own patch of ground: x is left/right, the tee is at
// +z and the cup is toward -z. The ball rolls on the ground (and flies a
// little off ramps). Time only moves when step() is called, so the same shot
// always rolls the same way (the friend-play host relies on that).

export const BALL_R = 0.18;
export const CUP_R = 0.3;
export const MAX_SHOT = 11; // fastest putt
export const MAX_STROKES = 8; // then you pick it up
const STEP = 1 / 120;
const G = 14;

// ---------- building blocks ----------
const seg = (x1, z1, x2, z2) => [x1, z1, x2, z2];
// the four walls of a box (for the hole's edges or a solid block)
function boxSegs(x0, z0, x1, z1) {
  return [seg(x0, z0, x1, z0), seg(x1, z0, x1, z1), seg(x1, z1, x0, z1), seg(x0, z1, x0, z0)];
}
// a wall across the lane at z with a gap in the middle (for tunnels and windmills)
function gapWall(xMin, xMax, z, gap, cx = 0) {
  return [seg(xMin, z, cx - gap / 2, z), seg(cx + gap / 2, z, xMax, z)];
}

// ---------- the course ----------
// bounds: [xMin, zMin, xMax, zMax]. blocks: solid boxes. walls: extra segments
// (drawn as candy-cane fences). floor: patches (sticky, ice, river).
// ramps: { x0, z0, x1, z1 } launch the ball toward -z. bumpers: gumdrops.
// rings: candy ring arches (just for looks, over a gap). movers: bars that
// slide (bar) or a windmill that opens and shuts a gap (mill).
export const HOLES = [
  {
    name: 'Gumdrop Lane', par: 2, bounds: [-2, -7, 2, 7], tee: [0, 5.5], cup: [0, -5.5],
    bumpers: [{ x: -0.7, z: 1.5, r: 0.35 }, { x: 0.8, z: -1, r: 0.35 }, { x: -0.3, z: -3, r: 0.3 }],
  },
  {
    name: 'Ring Tunnel', par: 2, bounds: [-2, -8, 2, 8], tee: [0, 6.5], cup: [0, -6.5],
    walls: gapWall(-2, 2, 0, 1.1), rings: [{ x: 0, z: 0, color: '#ff4f7b' }],
    bumpers: [{ x: -1.3, z: -3, r: 0.3 }, { x: 1.3, z: -3, r: 0.3 }],
  },
  {
    name: 'Frosting Rink', par: 3, bounds: [-2, -7, 6, 7], tee: [0, 5.5], cup: [4.5, -5.5],
    blocks: [[2, -3, 6, 7]], floor: [{ type: 'ice', x0: -2, z0: -7, x1: 2, z1: -3 }],
    bumpers: [{ x: 3.2, z: -6.2, r: 0.3 }],
  },
  {
    name: 'Gummy Swamp', par: 3, bounds: [-3, -8, 3, 8], tee: [0, 6.5], cup: [0, -6.5],
    floor: [
      { type: 'sticky', x0: -3, z0: 2, x1: 0.6, z1: 4 },
      { type: 'sticky', x0: -0.6, z0: -1, x1: 3, z1: 1 },
      { type: 'sticky', x0: -3, z0: -4, x1: 0.6, z1: -2 },
    ],
  },
  {
    name: 'Peppermint Jump', par: 2, bounds: [-2, -8, 2, 8], tee: [0, 6.5], cup: [0, -6],
    floor: [{ type: 'river', x0: -2, z0: -1.2, x1: 2, z1: 1.2 }],
    ramps: [{ x0: -0.8, z0: 1.4, x1: 0.8, z1: 2.6 }],
  },
  {
    name: 'Windmill Ring', par: 3, bounds: [-2, -8, 2, 8], tee: [0, 6.5], cup: [0, -6.5],
    walls: gapWall(-2, 2, 0, 1.2), movers: [{ type: 'mill', x: 0, z: 0, gap: 1.2, speed: 1.6 }],
    bumpers: [{ x: 0.9, z: -4.5, r: 0.3 }],
  },
  {
    name: 'Candy Bar Shuffle', par: 3, bounds: [-2.5, -8, 2.5, 8], tee: [0, 6.5], cup: [0, -6.3],
    movers: [
      { type: 'bar', x: 0, z: 2.5, w: 1.6, d: 0.4, range: 1.6, speed: 1.4, phase: 0 },
      { type: 'bar', x: 0, z: -1.5, w: 1.6, d: 0.4, range: 1.6, speed: 1.8, phase: Math.PI },
    ],
  },
  {
    name: 'Gumball Gate', par: 3, bounds: [-2.5, -8, 2.5, 8], tee: [0, 6.5], cup: [0, -6.4],
    bumpers: [{ x: -1.3, z: -3.2, r: 0.35 }, { x: 1.3, z: -3.2, r: 0.35 }, { x: 0, z: 1, r: 0.4 }],
    movers: [{ type: 'bar', gumball: true, x: 0, z: -5.1, w: 1.1, d: 0.6, range: 1.6, speed: 1.2, phase: 0.5 }],
  },
  {
    name: 'Sugar Rush Finale', par: 4, bounds: [-2.5, -12, 2.5, 12], tee: [0, 10.5], cup: [0, -10.5],
    bumpers: [{ x: -1, z: 7.2, r: 0.35 }, { x: 1.2, z: 6, r: 0.35 }],
    floor: [
      { type: 'ice', x0: -2.5, z0: 2.4, x1: 2.5, z1: 5 },
      { type: 'river', x0: -2.5, z0: -1, x1: 2.5, z1: 1 },
      { type: 'sticky', x0: -2.5, z0: -11, x1: -0.8, z1: -9 },
      { type: 'sticky', x0: 0.8, z0: -11, x1: 2.5, z1: -9 },
    ],
    ramps: [{ x0: -0.9, z0: 1.2, x1: 0.9, z1: 2.2 }],
    walls: gapWall(-2.5, 2.5, -5, 1.1), rings: [{ x: 0, z: -5, color: '#3ad1ff' }],
    movers: [{ type: 'bar', x: 0, z: -7.6, w: 1.4, d: 0.4, range: 1.5, speed: 1.5, phase: 1 }],
  },
];
export const COURSE_PAR = HOLES.reduce((s, h) => s + h.par, 0);

// static walls of a hole (edges, blocks, extra walls)
export function holeWalls(h) {
  const [x0, z0, x1, z1] = h.bounds;
  return [...boxSegs(x0, z0, x1, z1), ...(h.blocks || []).flatMap((b) => boxSegs(...b)), ...(h.walls || [])];
}

// where a mover is at time t (and how fast it's going)
export function moverAt(m, t) {
  if (m.type === 'bar') {
    const off = Math.sin(t * m.speed + m.phase) * m.range;
    return { x: m.x + off, z: m.z, vx: Math.cos(t * m.speed + m.phase) * m.range * m.speed, vz: 0 };
  }
  // windmill: 4 blades; the gap is shut while a blade is passing the bottom
  const ang = t * m.speed;
  const near = Math.min(...[0, 1, 2, 3].map((i) => {
    const a = (((ang + (i * Math.PI) / 2) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return Math.min(a, Math.PI * 2 - a);
  }));
  return { x: m.x, z: m.z, ang, shut: near < 0.32 };
}
function moverSegs(m, t) {
  const p = moverAt(m, t);
  if (m.type === 'bar') return { segs: boxSegs(p.x - m.w / 2, p.z - m.d / 2, p.x + m.w / 2, p.z + m.d / 2), vx: p.vx, vz: 0 };
  return { segs: p.shut ? [seg(m.x - m.gap / 2, m.z, m.x + m.gap / 2, m.z)] : [], vx: 0, vz: 0 };
}

const inRect = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
export function floorAt(h, x, z) {
  let type = 'grass';
  for (const f of h.floor || []) if (inRect(f, x, z)) type = f.type;
  return type;
}

// ---------- a ball on a hole ----------
export function newBall(h) {
  return { x: h.tee[0], z: h.tee[1], y: 0, vx: 0, vz: 0, vy: 0, air: false, moving: false, sunk: false, last: [h.tee[0], h.tee[1]], splash: 0 };
}

export function shoot(ball, dx, dz, power) {
  const len = Math.hypot(dx, dz) || 1;
  const sp = Math.max(0, Math.min(1, power)) * MAX_SHOT;
  ball.vx = (dx / len) * sp; ball.vz = (dz / len) * sp;
  ball.last = [ball.x, ball.z];
  ball.moving = sp > 0;
}

// Move the ball forward by dt seconds; t is the hole's clock (for movers).
// Returns events: 'bump', 'wall', 'splash', 'jump', 'sink', 'stop'.
export function step(h, ball, t, dt) {
  const ev = [];
  if (!ball.moving || ball.sunk) return ev;
  const walls = holeWalls(h);
  let left = dt; let time = t;
  while (left > 1e-6) {
    const d = Math.min(STEP, left); left -= d; time += d;
    // airborne off a ramp
    if (ball.air) {
      ball.vy -= G * d; ball.y += ball.vy * d;
      if (ball.y <= 0) { ball.y = 0; ball.vy = 0; ball.air = false; }
    }
    ball.x += ball.vx * d; ball.z += ball.vz * d;
    // walls (and moving things)
    const dyn = (h.movers || []).map((m) => moverSegs(m, time));
    const all = [...walls.map((s) => [s, 0, 0]), ...dyn.flatMap((m) => m.segs.map((s) => [s, m.vx, m.vz]))];
    for (const [[x1, z1, x2, z2], mvx, mvz] of all) {
      const ex = x2 - x1; const ez = z2 - z1; const L2 = ex * ex + ez * ez || 1;
      const k = Math.max(0, Math.min(1, ((ball.x - x1) * ex + (ball.z - z1) * ez) / L2));
      const qx = x1 + ex * k; const qz = z1 + ez * k;
      const dx = ball.x - qx; const dz = ball.z - qz; const dist = Math.hypot(dx, dz);
      if (dist < BALL_R && dist > 1e-6) {
        const nx = dx / dist; const nz = dz / dist;
        ball.x = qx + nx * BALL_R; ball.z = qz + nz * BALL_R;
        const rvx = ball.vx - mvx; const rvz = ball.vz - mvz;
        const vn = rvx * nx + rvz * nz;
        if (vn < 0) {
          ball.vx -= 1.75 * vn * nx; ball.vz -= 1.75 * vn * nz; // bouncy candy walls
          if (Math.abs(vn) > 0.6) ev.push('wall');
        }
      }
    }
    // gumdrop bumpers give a springy kick
    for (const b of h.bumpers || []) {
      const dx = ball.x - b.x; const dz = ball.z - b.z; const dist = Math.hypot(dx, dz);
      const min = b.r + BALL_R;
      if (dist < min && dist > 1e-6) {
        const nx = dx / dist; const nz = dz / dist;
        ball.x = b.x + nx * min; ball.z = b.z + nz * min;
        const vn = ball.vx * nx + ball.vz * nz;
        if (vn < 0) {
          ball.vx -= 2.2 * vn * nx; ball.vz -= 2.2 * vn * nz;
          const sp = Math.hypot(ball.vx, ball.vz);
          if (sp > MAX_SHOT) { ball.vx *= MAX_SHOT / sp; ball.vz *= MAX_SHOT / sp; }
          ev.push('bump');
        }
      }
    }
    if (!ball.air) {
      // ramps launch you if you're going fast enough toward the cup
      for (const r of h.ramps || []) {
        if (inRect(r, ball.x, ball.z) && ball.vz < -3) { ball.air = true; ball.vy = Math.min(5.5, -ball.vz * 0.75); ev.push('jump'); break; }
      }
    }
    if (!ball.air) {
      const type = floorAt(h, ball.x, ball.z);
      if (type === 'river') {
        // splash! back to where you hit from, +1 stroke
        ev.push('splash');
        ball.splash += 1;
        ball.x = ball.last[0]; ball.z = ball.last[1]; ball.vx = 0; ball.vz = 0; ball.moving = false;
        return ev;
      }
      const sp = Math.hypot(ball.vx, ball.vz);
      const [k, decel] = type === 'sticky' ? [5, 2.5] : type === 'ice' ? [0.12, 0.08] : [0.75, 0.9];
      let ns = sp * Math.exp(-k * d) - decel * d;
      // the cup
      const cd = Math.hypot(ball.x - h.cup[0], ball.z - h.cup[1]);
      if (cd < CUP_R && sp < 4.5) { ball.sunk = true; ball.moving = false; ball.x = h.cup[0]; ball.z = h.cup[1]; ball.vx = 0; ball.vz = 0; ev.push('sink'); return ev; }
      // a slow ball near the cup curls in a little
      if (cd < CUP_R * 2.2 && sp < 2.5) {
        ball.vx += ((h.cup[0] - ball.x) / cd) * 2.5 * d; ball.vz += ((h.cup[1] - ball.z) / cd) * 2.5 * d;
      }
      if (ns <= 0.04) { ball.vx = 0; ball.vz = 0; ball.moving = false; ev.push('stop'); return ev; }
      ns /= Math.max(1e-6, sp);
      ball.vx *= ns; ball.vz *= ns;
    }
    // never leave the course
    const [bx0, bz0, bx1, bz1] = h.bounds;
    if (ball.x < bx0 || ball.x > bx1 || ball.z < bz0 || ball.z > bz1) {
      ball.x = ball.last[0]; ball.z = ball.last[1]; ball.vx = 0; ball.vz = 0; ball.moving = false; ev.push('stop'); return ev;
    }
  }
  return ev;
}

// Roll a whole shot out (for the friend-play host and tests). Gives up after
// maxT seconds, like the screen does.
export function simulate(h, ball, t0, maxT = 20) {
  const evs = [];
  let t = t0;
  while (ball.moving && t - t0 < maxT) { evs.push(...step(h, ball, t, 1 / 60)); t += 1 / 60; }
  if (ball.moving) { ball.moving = false; ball.vx = 0; ball.vz = 0; }
  return { t, evs };
}

// ---------- scoring ----------
// points for a hole: hole in one 10, eagle 9, birdie 8, par 6, bogey 4, double 2, else 1
export function holePoints(strokes, par) {
  if (strokes === 1) return 10;
  const d = strokes - par;
  if (d <= -2) return 9;
  if (d === -1) return 8;
  if (d === 0) return 6;
  if (d === 1) return 4;
  if (d === 2) return 2;
  return 1;
}
export function scoreName(strokes, par) {
  if (strokes === 1) return 'HOLE IN ONE!';
  const d = strokes - par;
  return d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : d === 2 ? 'Double bogey' : `+${d}`;
}
