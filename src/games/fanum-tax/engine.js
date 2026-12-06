// Fanum Tax game logic (no drawing), so it can be tested.
// Sneaky hands pop out of 9 holes around your fries. Tap a hand before it
// grabs, or it takes a fry. Golden hands count double. Out of fries = game over.

export const W = 360;
export const H = 640;
export const HOLES = 9;
export const START_FRIES = 10;

export const TUNING = {
  reach: 1.3,       // seconds a hand stays up before grabbing (shrinks as you score)
  minReach: 0.5,
  spawnEvery: 0.8,  // seconds between new hands (shrinks as you score)
  minSpawn: 0.25,
  maxHands: 5,
  rampScore: 30,    // score where it reaches top speed
  handsEvery: 6,    // one more hand allowed every this many points
  goldenChance: 0.1,
};

// Hole centers in a 3x3 grid under the score bar.
export const holePos = (i) => ({ x: 70 + (i % 3) * 110, y: 230 + Math.floor(i / 3) * 120 });

export function newGame(rand = Math.random) {
  return { hands: [], fries: START_FRIES, score: 0, t: 0, nextSpawn: 0.4, over: false, rand, pops: [] };
}

const level = (g) => Math.min(1, g.score / TUNING.rampScore);
const reachTime = (g) => TUNING.reach - (TUNING.reach - TUNING.minReach) * level(g);
const spawnTime = (g) => TUNING.spawnEvery - (TUNING.spawnEvery - TUNING.minSpawn) * level(g);

// Advance by dt seconds. Returns events: 'steal', 'over'.
export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.nextSpawn -= dt;
  const max = Math.min(TUNING.maxHands, 1 + Math.floor(g.score / TUNING.handsEvery));
  if (g.nextSpawn <= 0 && g.hands.length < max) {
    const free = [...Array(HOLES).keys()].filter((h) => !g.hands.some((x) => x.hole === h));
    if (free.length) {
      const hole = free[Math.floor(g.rand() * free.length)];
      g.hands.push({ hole, age: 0, reach: reachTime(g), golden: g.rand() < TUNING.goldenChance });
    }
    g.nextSpawn = spawnTime(g);
  }
  for (const h of g.hands) h.age += dt;
  const grabbed = g.hands.filter((h) => h.age >= h.reach);
  g.hands = g.hands.filter((h) => h.age < h.reach);
  for (let i = 0; i < grabbed.length; i++) {
    g.fries -= 1;
    ev.push('steal');
  }
  g.pops = g.pops.filter((p) => g.t - p.t < 0.5);
  if (g.fries <= 0) {
    g.fries = 0;
    g.over = true;
    ev.push('over');
  }
  return ev;
}

// Tap at (x, y) in game coordinates. Returns points scored (0 if missed).
export function tap(g, x, y) {
  if (g.over) return 0;
  const hit = g.hands.find((h) => {
    const p = holePos(h.hole);
    return Math.abs(x - p.x) < 50 && Math.abs(y - (p.y - 20)) < 60;
  });
  if (!hit) return 0;
  g.hands = g.hands.filter((h) => h !== hit);
  const pts = hit.golden ? 2 : 1;
  g.score += pts;
  g.pops.push({ ...holePos(hit.hole), t: g.t, pts });
  return pts;
}
