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

// Stages (by score): new place and a new kind of hand each time.
export const STAGES = [
  { at: 0, name: 'Lunch Table', bg: '#1b1b3a', table: '#a0522d', tableDark: '#6b3410' },
  { at: 25, name: 'Food Court', note: 'GIFT HANDS bring fries. Let them!', bg: '#2a1b3a', table: '#c8c4d6', tableDark: '#8a8598', gift: 0.14 },
  { at: 50, name: 'Drive-Thru', note: 'Gloved hands need 2 taps', bg: '#1b2a3a', table: '#5a6a7a', tableDark: '#3a4a5a', gift: 0.12, tough: 0.18 },
  { at: 80, name: 'Midnight Snack', note: 'It is dark in here...', bg: '#05050f', table: '#3a2a1a', tableDark: '#20140a', gift: 0.12, tough: 0.2, dark: true },
  { at: 120, name: 'Fanum Boss', note: 'BIG hands steal 2. Tap 3 times!', bg: '#3a0a1a', table: '#7a1a2a', tableDark: '#4a0a14', gift: 0.1, tough: 0.2, big: 0.1 },
];
export const stageFor = (score) => { let i = 0; STAGES.forEach((st, k) => { if (score >= st.at) i = k; }); return i; };

export function newGame(rand = Math.random) {
  return { hands: [], fries: START_FRIES, score: 0, t: 0, nextSpawn: 0.4, over: false, rand, pops: [], stage: 0, stageT: 0 };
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
      const st = STAGES[g.stage];
      const r = g.rand();
      let kind = 'normal';
      if (r < (st.big || 0)) kind = 'big';
      else if (r < (st.big || 0) + (st.tough || 0)) kind = 'tough';
      else if (r < (st.big || 0) + (st.tough || 0) + (st.gift || 0)) kind = 'gift';
      g.hands.push({ hole, age: 0, reach: reachTime(g) * (kind === 'big' ? 1.6 : kind === 'tough' ? 1.25 : 1), golden: kind === 'normal' && g.rand() < TUNING.goldenChance, kind, hp: kind === 'big' ? 3 : kind === 'tough' ? 2 : 1 });
    }
    g.nextSpawn = spawnTime(g);
  }
  for (const h of g.hands) h.age += dt;
  const grabbed = g.hands.filter((h) => h.age >= h.reach);
  g.hands = g.hands.filter((h) => h.age < h.reach);
  for (const h of grabbed) {
    // a gift hand you left alone gives you a fry
    if (h.kind === 'gift') { g.fries = Math.min(START_FRIES + 5, g.fries + 1); g.pops.push({ ...holePos(h.hole), t: g.t, text: '+1 FRY' }); ev.push('gift'); continue; }
    g.fries -= h.kind === 'big' ? 2 : 1;
    ev.push('steal');
  }
  g.stageT = Math.max(0, g.stageT - dt);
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
  if (hit.kind === 'gift') {
    // oops: that one was bringing you a fry
    g.hands = g.hands.filter((h) => h !== hit);
    g.pops.push({ ...holePos(hit.hole), t: g.t, text: 'OOPS' });
    return 0;
  }
  hit.hp -= 1;
  if (hit.hp > 0) { g.pops.push({ ...holePos(hit.hole), t: g.t, text: 'AGAIN!' }); return 0; }
  g.hands = g.hands.filter((h) => h !== hit);
  const pts = hit.golden ? 2 : hit.kind === 'big' ? 3 : hit.kind === 'tough' ? 2 : 1;
  g.score += pts;
  g.pops.push({ ...holePos(hit.hole), t: g.t, pts });
  const si = stageFor(g.score);
  if (si > g.stage) { g.stage = si; g.stageT = 2.6; }
  return pts;
}
