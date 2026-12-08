// Brain Rot Drop: drop buddies into the jar. Two of the same touch and merge
// into the next, bigger buddy. Don't let the jar overflow past the line.
import Matter from 'matter-js';

const { Engine, Bodies, Composite, Body, Events } = Matter;

export const W = 480;
export const H = 800;
export const JAR = { left: 40, right: 440, top: 190, bottom: 760 };
export const LINE_Y = 230; // stay below this
export const DROP_Y = 140;

// Smallest to biggest. Only the first 5 are ever dropped.
export const TIERS = [
  { name: 'Pea', r: 16, color: '#5bd15b', face: 'dot' },
  { name: 'Nugget', r: 22, color: '#e0a043', face: 'happy' },
  { name: 'Fry', r: 29, color: '#ffd23d', face: 'happy' },
  { name: 'Sigma Seal', r: 36, color: '#9fb8d0', face: 'cool' },
  { name: 'Skibidi Snail', r: 45, color: '#ff7ad8', face: 'silly' },
  { name: 'Rizz Raccoon', r: 55, color: '#8a8598', face: 'cool' },
  { name: 'Mewing Owl', r: 66, color: '#a5683a', face: 'mew' },
  { name: 'Ohio Gnome', r: 78, color: '#c9a0ff', face: 'happy' },
  { name: 'Gyatt Goat', r: 92, color: '#f3f0ea', face: 'silly' },
  { name: 'Aura Dragon', r: 108, color: '#ff5c5c', face: 'cool' },
  { name: 'Galaxy Brain', r: 125, color: '#7a5cff', face: 'galaxy' },
];
export const DROPPABLE = 5;
// points for making each tier by merging
export const mergePoints = (tier) => ((tier + 1) * (tier + 2)) / 2;

export function newGame(rnd = Math.random) {
  const engine = Engine.create({ gravity: { x: 0, y: 1.1 } });
  const wall = { isStatic: true, label: 'wall', friction: 0.2 };
  Composite.add(engine.world, [
    Bodies.rectangle(W / 2, JAR.bottom + 30, W, 60, wall),
    Bodies.rectangle(JAR.left - 30, (JAR.top + JAR.bottom) / 2, 60, JAR.bottom - JAR.top + 300, wall),
    Bodies.rectangle(JAR.right + 30, (JAR.top + JAR.bottom) / 2, 60, JAR.bottom - JAR.top + 300, wall),
  ]);
  const g = {
    engine, rnd, x: W / 2, score: 0, t: 0, over: false, overT: 0,
    current: Math.floor(rnd() * 3), next: Math.floor(rnd() * 3), cooldown: 0,
    merges: [], pops: [], best: 0, danger: 0,
  };
  Events.on(engine, 'collisionStart', (e) => {
    for (const { bodyA: a, bodyB: b } of e.pairs) {
      if (a.label === 'buddy' && b.label === 'buddy' && a.tier === b.tier && !a.merging && !b.merging) {
        a.merging = true;
        b.merging = true;
        g.merges.push([a, b]);
      }
    }
  });
  return g;
}

export const buddies = (g) => Composite.allBodies(g.engine.world).filter((b) => b.label === 'buddy');

function addBuddy(g, tier, x, y) {
  const T = TIERS[tier];
  const b = Bodies.circle(x, y, T.r, { label: 'buddy', restitution: 0.15, friction: 0.3, density: 0.0012 });
  b.tier = tier;
  b.born = g.t;
  Composite.add(g.engine.world, b);
  return b;
}

export function aim(g, x) {
  const r = TIERS[g.current].r;
  g.x = Math.max(JAR.left + r, Math.min(JAR.right - r, x));
}

export function drop(g) {
  if (g.over || g.cooldown > 0) return null;
  addBuddy(g, g.current, g.x, DROP_Y);
  g.current = g.next;
  g.next = Math.floor(g.rnd() * Math.min(DROPPABLE, 3 + Math.floor(g.best / 3)));
  g.cooldown = 0.45;
  aim(g, g.x);
  return 'tap';
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.cooldown = Math.max(0, g.cooldown - dt);
  // physics in small steps so things don't tunnel
  const steps = Math.ceil(dt / (1 / 120));
  for (let i = 0; i < steps; i++) Engine.update(g.engine, (dt / steps) * 1000);
  // merges
  for (const [a, b] of g.merges) {
    if (!Composite.get(g.engine.world, a.id, 'body') || !Composite.get(g.engine.world, b.id, 'body')) continue;
    const tier = a.tier + 1;
    const x = (a.position.x + b.position.x) / 2;
    const y = (a.position.y + b.position.y) / 2;
    Composite.remove(g.engine.world, a);
    Composite.remove(g.engine.world, b);
    if (tier < TIERS.length) {
      const n = addBuddy(g, tier, x, y);
      Body.setVelocity(n, { x: 0, y: -2 });
      g.score += mergePoints(tier);
      g.best = Math.max(g.best, tier);
      g.pops.push({ x, y, t: g.t, pts: mergePoints(tier), tier });
      ev.push(tier >= 7 ? 'win' : 'pop');
    } else {
      // two Galaxy Brains: they go to space. Huge bonus!
      g.score += 500;
      g.pops.push({ x, y, t: g.t, pts: 500, tier: TIERS.length - 1 });
      ev.push('win');
    }
  }
  g.merges = [];
  g.pops = g.pops.filter((p) => g.t - p.t < 1);
  // overflow: something settled above the line for 2 seconds
  const high = buddies(g).some((b) => g.t - b.born > 1 && b.position.y - TIERS[b.tier].r < LINE_Y && Math.abs(b.velocity.y) < 1.5);
  g.danger = high ? g.danger + dt : Math.max(0, g.danger - dt * 2);
  if (g.danger > 2) { g.over = true; ev.push('bonk'); }
  return ev;
}
