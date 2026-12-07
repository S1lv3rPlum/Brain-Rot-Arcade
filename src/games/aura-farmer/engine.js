// Aura Farmer: tap to farm aura and buy goofy upgrades. No way to lose: a
// 90-second harvest season, and your score is all the aura you farmed.
export const W = 480;
export const H = 800;
export const SEASON = 90;

export const UPGRADES = [
  { id: 'hoe', name: 'Bigger Hoe', what: '+1 per tap', base: 15, tap: 1 },
  { id: 'scarecrow', name: 'Sigma Scarecrow', what: '+2 a sec', base: 40, rate: 2 },
  { id: 'cow', name: 'Mewing Cow', what: '+10 a sec', base: 220, rate: 10 },
  { id: 'tractor', name: 'Rizz Tractor', what: '+50 a sec', base: 700, rate: 50 },
  { id: 'tree', name: 'Golden Nugget Tree', what: '+250 a sec', base: 3500, rate: 250 },
];

export const priceOf = (u, owned) => Math.round(u.base * 1.32 ** owned);

export function newGame() {
  return { aura: 0, score: 0, t: 0, over: false, owned: Object.fromEntries(UPGRADES.map((u) => [u.id, 0])), pops: [], pulse: 0 };
}

export const tapPower = (g) => 1 + UPGRADES.reduce((n, u) => n + (u.tap || 0) * g.owned[u.id], 0);
export const ratePerSec = (g) => UPGRADES.reduce((n, u) => n + (u.rate || 0) * g.owned[u.id], 0);

export function farm(g, x, y) {
  if (g.over) return null;
  const n = tapPower(g);
  g.aura += n;
  g.score += n;
  g.pulse = 1;
  g.pops.push({ x, y, t: g.t, n });
  return 'coin';
}

export function buy(g, id) {
  if (g.over) return null;
  const u = UPGRADES.find((x) => x.id === id);
  const price = priceOf(u, g.owned[id]);
  if (g.aura < price) return 'bonk';
  g.aura -= price;
  g.owned[id] += 1;
  return 'win';
}

export function step(g, dt) {
  if (g.over) return [];
  g.t += dt;
  const gain = ratePerSec(g) * dt;
  g.aura += gain;
  g.score += gain;
  g.pulse = Math.max(0, g.pulse - dt * 4);
  g.pops = g.pops.filter((p) => g.t - p.t < 0.8);
  if (g.t >= SEASON) { g.over = true; return ['win']; }
  return [];
}

// Where things are on screen (shared by drawing and tapping).
export const CROP = { x: W / 2, y: 290, r: 110 };
export const SHOP_TOP = 470;
export const ROW_H = 62;
export const shopRow = (i) => ({ x: 14, y: SHOP_TOP + i * ROW_H, w: W - 28, h: ROW_H - 8 });
