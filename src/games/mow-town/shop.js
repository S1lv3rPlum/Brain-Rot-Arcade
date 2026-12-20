// Mow Town: mowers, upgrades, paint, hats, robot helpers, and the lawns
// neighbors pay you to mow. Saved per kid.

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

// width: blade width (m). speed: m/s. bag: grass it holds before you empty it.
export const MOWERS = {
  push: { name: 'Push Mower', emoji: '🧑‍🌾', cost: 0, width: 0.9, speed: 3.2, turn: 3, bag: 220, ride: false },
  rider: { name: 'Riding Mower', emoji: '🚜', cost: 400, width: 1.3, speed: 4.6, turn: 2.6, bag: 450, ride: true },
  zero: { name: 'Zero-Turn Zoomer', emoji: '🏎️', cost: 1200, width: 1.7, speed: 6, turn: 5, bag: 800, ride: true },
  mega: { name: 'MEGA MOWER', emoji: '🦖', cost: 3500, width: 2.6, speed: 6.5, turn: 2.8, bag: 1600, ride: true },
};
export const UPGRADES = {
  width: { name: 'Wider Blade', emoji: '↔️', each: 0.12 },
  speed: { name: 'Faster Engine', emoji: '💨', each: 0.1 },
  bag: { name: 'Bigger Bag', emoji: '🛍️', each: 0.3 },
};
export const MAX_UP = 5;
export const upgradeCost = (mower, lv) => Math.round((60 + MOWERS[mower].cost * 0.15) * lv);

export const COLORS = ['#e8402f', '#3cbf6a', '#3c7ae0', '#ffd23d', '#ff8a2a', '#8a4fe0', '#ff7ad8', '#2a2433', '#f4f4f8'];
export const PATTERNS = {
  plain: { name: 'Plain', cost: 0 },
  stripes: { name: 'Racing Stripes', cost: 80 },
  flames: { name: 'Flames', cost: 150 },
  stars: { name: 'Stars', cost: 120 },
  grass: { name: 'Grass Camo', cost: 100 },
};
export const HATS = {
  cap: { name: 'Ball Cap', emoji: '🧢', cost: 0 },
  straw: { name: 'Straw Hat', emoji: '👒', cost: 60 },
  cowboy: { name: 'Cowboy Hat', emoji: '🤠', cost: 120 },
  hardhat: { name: 'Hard Hat', emoji: '⛑️', cost: 100 },
  crown: { name: 'Crown', emoji: '👑', cost: 400 },
  propeller: { name: 'Propeller Cap', emoji: '🚁', cost: 250 },
};

// Robot mowers help on every lawn and earn coins while you're away
export const ROBOT_COST = (n) => 300 + n * 350;
export const MAX_ROBOTS = 3;
export const ROBOT_PAY = 25; // coins per robot per 10 minutes away
const AWAY_CAP = 8 * HOUR;

// ---------------- lawns ----------------
// w, d: half size (m). pay: base coins. stuff: what's in the yard.
export const LAWNS = [
  { id: 'grandma', name: "Grandma Glitter's yard", who: '👵', w: 7, d: 5, pay: 40, need: 0, stuff: { flowers: 1, gnomes: 2, rocks: 1, trees: 1, sprinklers: 0, dog: false } },
  { id: 'steve', name: "Sigma Steve's backyard", who: '🧔', w: 9, d: 6, pay: 70, need: 1, stuff: { flowers: 1, gnomes: 2, rocks: 2, trees: 2, sprinklers: 1, dog: true } },
  { id: 'school', name: 'School soccer field', who: '🏫', w: 14, d: 9, pay: 140, need: 2, stuff: { flowers: 0, gnomes: 0, rocks: 3, trees: 2, sprinklers: 2, dog: false } },
  { id: 'park', name: 'Ohio Park', who: '🌳', w: 13, d: 11, pay: 170, need: 3, stuff: { flowers: 3, gnomes: 3, rocks: 3, trees: 6, sprinklers: 2, dog: true } },
  { id: 'mayor', name: "The Mayor's mansion", who: '🎩', w: 16, d: 11, pay: 260, need: 5, stuff: { flowers: 4, gnomes: 5, rocks: 2, trees: 4, sprinklers: 3, dog: true } },
  { id: 'golf', name: 'Fanum Golf Club', who: '⛳', w: 22, d: 14, pay: 420, need: 8, stuff: { flowers: 3, gnomes: 2, rocks: 4, trees: 7, sprinklers: 4, dog: true } },
];

// ---------------- saving ----------------
export function shopFromSave(save = {}, now = Date.now()) {
  const owned = (save.owned || []).filter((k) => { const [t, id] = String(k).split(':'); return (t === 'mower' && MOWERS[id]) || (t === 'pattern' && PATTERNS[id]) || (t === 'hat' && HATS[id]); });
  const has = (t, id) => (t === 'mower' ? MOWERS : t === 'pattern' ? PATTERNS : HATS)[id]?.cost === 0 || owned.includes(`${t}:${id}`);
  const levels = {};
  for (const [k, v] of Object.entries(save.levels || {})) { const [m, u] = k.split(':'); if (MOWERS[m] && UPGRADES[u]) levels[k] = Math.max(1, Math.min(MAX_UP, Math.floor(v) || 1)); }
  const s = {
    coins: Math.max(0, Math.floor(save.coins || 0)), owned, levels,
    mower: has('mower', save.mower) ? save.mower : 'push',
    color: COLORS.includes(save.color) ? save.color : COLORS[0],
    pattern: has('pattern', save.pattern) ? save.pattern : 'plain',
    hat: has('hat', save.hat) ? save.hat : 'cap',
    robots: Math.max(0, Math.min(MAX_ROBOTS, Math.floor(save.robots || 0))),
    stars: Object.fromEntries(Object.entries(save.stars || {}).filter(([k]) => LAWNS.some((l) => l.id === k)).map(([k, v]) => [k, Math.max(0, Math.min(3, Math.floor(v) || 0))])),
    jobs: Math.max(0, Math.floor(save.jobs || 0)),
    last: Number.isFinite(save.last) ? Math.min(save.last, now) : now,
    help: !!save.help,
  };
  // robot mowers kept working while you were gone
  const away = Math.min(AWAY_CAP, now - s.last);
  s.awayCoins = s.robots ? Math.floor((away / (10 * MIN)) * ROBOT_PAY * s.robots) : 0;
  s.coins += s.awayCoins;
  s.last = now;
  return s;
}
export const shopToSave = (s) => ({ coins: s.coins, owned: s.owned, levels: s.levels, mower: s.mower, color: s.color, pattern: s.pattern, hat: s.hat, robots: s.robots, stars: s.stars, jobs: s.jobs, last: s.last, help: s.help });

export const owns = (s, t, id) => (t === 'mower' ? MOWERS : t === 'pattern' ? PATTERNS : HATS)[id]?.cost === 0 || s.owned.includes(`${t}:${id}`);
const table = (t) => (t === 'mower' ? MOWERS : t === 'pattern' ? PATTERNS : HATS);
// buy (if needed) and use
export function pick(s, t, id) {
  const it = table(t)[id];
  if (!it) return false;
  if (!owns(s, t, id)) { if (s.coins < it.cost) return false; s.coins -= it.cost; s.owned = [...s.owned, `${t}:${id}`]; }
  if (t === 'mower') s.mower = id; else if (t === 'pattern') s.pattern = id; else s.hat = id;
  return true;
}
export const levelOf = (s, mower, up) => s.levels[`${mower}:${up}`] || 1;
export function upgrade(s, up) {
  const lv = levelOf(s, s.mower, up);
  if (!UPGRADES[up] || lv >= MAX_UP) return false;
  const c = upgradeCost(s.mower, lv);
  if (s.coins < c) return false;
  s.coins -= c; s.levels = { ...s.levels, [`${s.mower}:${up}`]: lv + 1 };
  return true;
}
export function buyRobot(s) {
  if (s.robots >= MAX_ROBOTS || s.coins < ROBOT_COST(s.robots)) return false;
  s.coins -= ROBOT_COST(s.robots); s.robots += 1;
  return true;
}
export const setColor = (s, c) => { if (!COLORS.includes(c)) return false; s.color = c; return true; };
// stars on all lawns unlock the next ones
export const totalStars = (s) => Object.values(s.stars).reduce((a, b) => a + b, 0);
export const lawnOpen = (s, lawn) => totalStars(s) >= lawn.need;

// What your mower can do right now
export function mowerStats(s) {
  const M = MOWERS[s.mower];
  const lv = (u) => levelOf(s, s.mower, u) - 1;
  return { ...M, id: s.mower, width: M.width * (1 + UPGRADES.width.each * lv('width')), speed: M.speed * (1 + UPGRADES.speed.each * lv('speed')), bag: Math.round(M.bag * (1 + UPGRADES.bag.each * lv('bag'))) };
}
