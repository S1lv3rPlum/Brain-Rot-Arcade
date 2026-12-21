// Fanum Farm: crops that grow in real time (even while you're away),
// animals that fill their nests, helpers you hire to do the work, a farm
// stand with silly customers, a kitchen, and daily chores for tickets.
// Pure rules; the screen draws it. Times are in milliseconds (Date.now()).

const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;

// ---------------- what's on the farm ----------------
// grow: time to be ready. seed: cost to plant. price: sells for. lv: farm level needed
export const CROPS = {
  wheat: { name: 'Wheat', emoji: '🌾', grow: 1 * MIN, seed: 1, price: 3, xp: 1, lv: 1 },
  potato: { name: 'Potato', emoji: '🥔', grow: 2 * MIN, seed: 2, price: 5, xp: 2, lv: 1 },
  carrot: { name: 'Carrot', emoji: '🥕', grow: 4 * MIN, seed: 3, price: 8, xp: 3, lv: 2 },
  tomato: { name: 'Tomato', emoji: '🍅', grow: 10 * MIN, seed: 5, price: 14, xp: 4, lv: 3 },
  strawberry: { name: 'Strawberry', emoji: '🍓', grow: 20 * MIN, seed: 8, price: 24, xp: 6, lv: 4 },
  corn: { name: 'Corn', emoji: '🌽', grow: 45 * MIN, seed: 12, price: 40, xp: 9, lv: 5 },
  pumpkin: { name: 'Pumpkin', emoji: '🎃', grow: 2 * HOUR, seed: 20, price: 80, xp: 15, lv: 6 },
  watermelon: { name: 'Watermelon', emoji: '🍉', grow: 4 * HOUR, seed: 30, price: 130, xp: 22, lv: 7 },
};

// every: one goodie each time. cap: how many fit in the nest/bucket
export const ANIMALS = {
  chicken: { name: 'Chicken', emoji: '🐔', item: 'egg', every: 20 * SEC, cap: 6, cost: 20, lv: 1 },
  cow: { name: 'Cow', emoji: '🐄', item: 'milk', every: 60 * SEC, cap: 5, cost: 90, lv: 2 },
  sheep: { name: 'Sheep', emoji: '🐑', item: 'wool', every: 2 * MIN, cap: 4, cost: 160, lv: 4 },
  bees: { name: 'Bee Hive', emoji: '🐝', item: 'honey', every: 3 * MIN, cap: 4, cost: 250, lv: 5 },
};
export const GOODS = {
  egg: { name: 'Egg', emoji: '🥚', price: 2, xp: 1 },
  milk: { name: 'Milk', emoji: '🥛', price: 6, xp: 2 },
  wool: { name: 'Wool', emoji: '🧶', price: 12, xp: 3 },
  honey: { name: 'Honey', emoji: '🍯', price: 18, xp: 4 },
};

export const RECIPES = {
  fries: { name: 'Fanum Fries', emoji: '🍟', needs: { potato: 3 }, price: 22, xp: 6, lv: 1 },
  pancakes: { name: 'Pancakes', emoji: '🥞', needs: { wheat: 2, egg: 2, milk: 1 }, price: 26, xp: 8, lv: 2 },
  salad: { name: 'Salad', emoji: '🥗', needs: { carrot: 2, tomato: 1 }, price: 40, xp: 9, lv: 3 },
  smoothie: { name: 'Smoothie', emoji: '🥤', needs: { strawberry: 2, milk: 1 }, price: 62, xp: 12, lv: 4 },
  sweater: { name: 'Cozy Sweater', emoji: '🧥', needs: { wool: 3 }, price: 50, xp: 12, lv: 4 },
  popcorn: { name: 'Popcorn', emoji: '🍿', needs: { corn: 2 }, price: 95, xp: 16, lv: 5 },
  honeytoast: { name: 'Honey Toast', emoji: '🍞', needs: { wheat: 3, honey: 1 }, price: 34, xp: 10, lv: 5 },
  pie: { name: 'Pumpkin Pie', emoji: '🥧', needs: { pumpkin: 1, egg: 2, wheat: 2 }, price: 120, xp: 22, lv: 6 },
  sorbet: { name: 'Melon Sorbet', emoji: '🍧', needs: { watermelon: 1, honey: 1 }, price: 175, xp: 30, lv: 7 },
};

// Hire once, then upgrade to make them faster. every: ms between jobs at level 1
export const HELPERS = {
  collector: { name: 'Eggbert', emoji: '🧑‍🌾', job: 'Collects eggs, milk, wool and honey', every: 30 * SEC, cost: 60, lv: 1 },
  seller: { name: 'Stand Stan', emoji: '🧢', job: 'Sells extra stuff (keeps 6 of each for you)', every: 45 * SEC, cost: 120, lv: 2 },
  harvester: { name: 'Tractor Tia', emoji: '🚜', job: 'Harvests ripe crops and plants them again', every: 30 * SEC, cost: 200, lv: 3 },
  chef: { name: 'Chef Rizzy', emoji: '👩‍🍳', job: 'Cooks Fanum Fries when there are 6+ potatoes', every: 60 * SEC, cost: 300, lv: 4 },
};
export const HELPER_MAX = 5;
export const helperEvery = (id, lv) => HELPERS[id].every * Math.pow(0.7, Math.max(0, lv - 1));
export const helperUpgradeCost = (id, lv) => Math.round(HELPERS[id].cost * Math.pow(2, lv));
export const KEEP = 6; // Stand Stan leaves this many of each thing

export const DECOR = {
  flowers: { name: 'Flower Bed', emoji: '🌷', cost: 30 },
  scarecrow: { name: 'Scarecrow', emoji: '🎃', cost: 60 },
  tree: { name: 'Apple Tree', emoji: '🌳', cost: 80 },
  pond: { name: 'Duck Pond', emoji: '🦆', cost: 150 },
  fountain: { name: 'Fountain', emoji: '⛲', cost: 250 },
  tractor: { name: 'Shiny Tractor', emoji: '🚜', cost: 400 },
  windmill: { name: 'Windmill', emoji: '🎡', cost: 600 },
  statue: { name: 'Golden Nugget Statue', emoji: '🏆', cost: 1500 },
};

export const START_PLOTS = 6;
export const MAX_PLOTS = 15;
export const MAX_ANIMALS = 12;
export const plotCost = (n) => 25 + (n - START_PLOTS) * 20 + Math.max(0, n - 10) * 40;
export const animalCost = (m, kind) => Math.round(ANIMALS[kind].cost * (1 + 0.35 * m.animals.filter((a) => a.kind === kind).length));
export const levelNeed = (lv) => Math.round(25 * Math.pow(lv, 1.6));
export const MAX_LEVEL = 30;
export const WATER_CUT = 0.3; // watering takes 30% off what's left to grow
const CATCH_UP = 8 * HOUR; // helpers and animals work this long while you're away, at most
export const AWAY_RATE = 0.5; // while you're away, animals make half as much (come back and play!)
const AWAY = 5 * MIN;
const MAX_COINS = 9999999;

export const itemInfo = (id) => CROPS[id] || GOODS[id] || RECIPES[id];
export const unlocked = (m, table) => Object.keys(table).filter((k) => (table[k].lv || 1) <= m.level);

// ---------------- daily chores (these pay arcade tickets) ----------------
export const CHORE_POINTS = 20;
export const CHORE_BONUS = 20;
export const CHORES = {
  harvest: { text: (n) => `Harvest ${n} crops`, n: 10 },
  collect: { text: (n) => `Collect ${n} eggs, milk or other goodies`, n: 8 },
  orders: { text: (n) => `Fill ${n} orders at the farm stand`, n: 2 },
  cook: { text: (n) => `Cook ${n} things in the kitchen`, n: 2 },
  water: { text: (n) => `Water ${n} crops`, n: 5 },
  plant: { text: (n) => `Plant ${n} seeds`, n: 8 },
};
export const dayKey = (now) => { const d = new Date(now); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; };
export function choresFor(day) {
  const ids = Object.keys(CHORES);
  const out = [];
  let h = hash(day);
  while (out.length < 3) { const id = ids[h % ids.length]; if (!out.includes(id)) out.push(id); h = (h * 7 + 13) % 100003; }
  return out.map((id) => ({ id, need: CHORES[id].n, have: 0 }));
}
function rollDay(m, now) {
  const day = dayKey(now);
  if (m.chores.day === day) return;
  m.chores = { day, list: choresFor(day), paid: 0 };
  m.dirty = true;
}
function bump(m, id, n = 1) {
  for (const c of m.chores.list) if (c.id === id && c.have < c.need) { c.have = Math.min(c.need, c.have + n); m.dirty = true; }
}
// points earned today; unpaid = earned but not turned into tickets yet
export function chorePoints(m) {
  const done = m.chores.list.filter((c) => c.have >= c.need).length;
  return done * CHORE_POINTS + (done === m.chores.list.length ? CHORE_BONUS : 0);
}
export const unpaidPoints = (m) => Math.max(0, chorePoints(m) - m.chores.paid);
export function payChores(m) { const n = unpaidPoints(m); m.chores.paid += n; if (n) m.dirty = true; return n; }

// ---------------- the stand ----------------
const CUSTOMERS = [
  ['Skibidi Sue', '👩‍🦰'], ['Sigma Sam', '🧔'], ['Ohio Ollie', '👴'], ['Rizz Rosie', '👩'], ['Mewing Max', '🧑'],
  ['NPC Ned', '🤖'], ['Aura Annie', '👧'], ['Fanum', '😋'], ['Grandma Glitter', '👵'], ['Captain Nugget', '🧑‍✈️'],
];
export const ORDER_SLOTS = 3;
const NEXT_CUSTOMER = 20 * SEC;

export function makeOrder(m, rnd, now) {
  const pool = [...unlocked(m, CROPS), ...unlockedGoods(m), ...unlocked(m, RECIPES)];
  const lines = 1 + Math.floor(rnd() * Math.min(3, 1 + m.level / 2));
  const want = {};
  for (let i = 0; i < lines; i++) {
    const id = pool[Math.floor(rnd() * pool.length)];
    const n = RECIPES[id] ? 1 : 1 + Math.floor(rnd() * 3);
    want[id] = (want[id] || 0) + n;
  }
  const [name, face] = CUSTOMERS[Math.floor(rnd() * CUSTOMERS.length)];
  const base = Object.entries(want).reduce((s, [id, n]) => s + itemInfo(id).price * n, 0);
  // Fanum pays double for fries (he loves them)
  const fanumBonus = name === 'Fanum' && want.fries ? 2 : 1;
  return { id: m.nextId++, name, face, want, pay: Math.round(base * 1.5 * fanumBonus), xp: 5 + Object.keys(want).length * 3, at: now };
}
const unlockedGoods = (m) => [...new Set(m.animals.map((a) => ANIMALS[a.kind].item))];

// ---------------- making and saving a farm ----------------
export function newFarm(now) {
  return {
    coins: 30, xp: 0, level: 1, plots: Array.from({ length: START_PLOTS }, () => null), animals: [{ kind: 'chicken', have: 0, acc: 0 }],
    barn: {}, helpers: {}, decor: [], orders: [], nextOrderAt: now, chores: { day: '', list: [], paid: 0 }, last: now, nextId: 1, help: false,
  };
}

const num = (v, lo, hi, d = 0) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
export function fromSave(save, now = Date.now(), rnd = Math.random) {
  const f = newFarm(now);
  const s = save || {};
  const m = {
    ...f,
    rnd, dirty: false, floaters: [], log: [],
    coins: num(s.coins, 0, MAX_COINS, f.coins), xp: num(s.xp, 0, 1e9), level: num(s.level, 1, MAX_LEVEL, 1),
    plots: Array.from({ length: num(s.plots?.length, START_PLOTS, MAX_PLOTS, START_PLOTS) }, (_, i) => {
      const p = s.plots?.[i];
      return p && CROPS[p.c] ? { c: p.c, at: num(p.at, 0, now + 1e12, now), w: !!p.w, by: p.by || null } : null;
    }),
    animals: (s.animals || f.animals).filter((a) => ANIMALS[a?.kind]).slice(0, MAX_ANIMALS)
      .map((a) => ({ kind: a.kind, have: num(a.have, 0, ANIMALS[a.kind].cap), acc: num(a.acc, 0, ANIMALS[a.kind].every) })),
    barn: Object.fromEntries(Object.entries(s.barn || {}).filter(([k, v]) => itemInfo(k) && v > 0).map(([k, v]) => [k, num(Math.floor(v), 0, 99999)])),
    helpers: Object.fromEntries(Object.entries(s.helpers || {}).filter(([k]) => HELPERS[k]).map(([k, v]) => [k, { lv: num(v?.lv, 1, HELPER_MAX, 1), acc: num(v?.acc, 0, HOUR) }])),
    decor: (s.decor || []).filter((d) => DECOR[d]),
    orders: (s.orders || []).filter((o) => o && o.want && Object.keys(o.want).every((k) => itemInfo(k))).slice(0, ORDER_SLOTS),
    nextOrderAt: num(s.nextOrderAt, 0, now + HOUR, now),
    chores: s.chores?.list ? { day: s.chores.day, list: s.chores.list.filter((c) => CHORES[c.id]), paid: num(s.chores.paid, 0, 1000) } : f.chores,
    last: num(s.last, 0, now, now), nextId: num(s.nextId, 1, 1e9, 1), help: !!s.help,
    visits: s.visits?.day ? { day: s.visits.day, n: Object.fromEntries(Object.entries(s.visits.n || {}).map(([k, v]) => [k, num(v, 0, FRIEND_WATERS)])) } : { day: '', n: {} },
  };
  // the farm kept going while you were away
  tick(m, now);
  m.away = m.lastAway;
  return m;
}

export const toSave = (m) => ({
  coins: m.coins, xp: m.xp, level: m.level,
  plots: m.plots.map((p) => (p ? { c: p.c, at: p.at, w: p.w, ...(p.by ? { by: p.by } : {}) } : null)),
  animals: m.animals.map((a) => ({ kind: a.kind, have: a.have, acc: Math.round(a.acc) })),
  barn: m.barn, helpers: m.helpers, decor: m.decor,
  orders: m.orders.map(({ id, name, face, want, pay, xp, at }) => ({ id, name, face, want, pay, xp, at })),
  nextOrderAt: m.nextOrderAt, chores: m.chores, last: m.last, nextId: m.nextId, help: m.help, visits: m.visits,
});

// ---------------- friends ----------------
// What friends can see of your farm (kept small; no coins or barn).
// Each plot is a little object: Firestore doesn't allow lists inside lists.
export const publicView = (m) => ({
  lv: m.level,
  plots: m.plots.map((p) => (p ? { c: p.c, at: p.at, w: p.w ? 1 : 0 } : 0)),
  an: m.animals.map((a) => a.kind),
  decor: m.decor,
});
// A friend's plots right now: what's growing and whether it could use water
export function friendPlots(view, now) {
  return (Array.isArray(view?.plots) ? view.plots : []).slice(0, MAX_PLOTS).map((p) => {
    // (older views stored [crop, at, watered])
    const [c, at, w] = Array.isArray(p) ? p : p && typeof p === 'object' ? [p.c, p.at, p.w] : [];
    if (!CROPS[c] || !Number.isFinite(at)) return null;
    const ready = now >= at;
    return { c, at, w: !!w, ready, growth: Math.min(1, 1 - (at - now) / CROPS[c].grow), thirsty: !w && !ready };
  });
}
export const FRIEND_WATERS = 5; // per friend, per day
export const FRIEND_PAY = 3; // coins for helping
export function helpsLeft(m, friendId, now) {
  if (m.visits.day !== dayKey(now)) return FRIEND_WATERS;
  return Math.max(0, FRIEND_WATERS - (m.visits.n[friendId] || 0));
}
// You watered a friend's crop: count it, and a little thank-you
export function helped(m, friendId, now) {
  if (helpsLeft(m, friendId, now) <= 0) return false;
  const day = dayKey(now);
  if (m.visits.day !== day) m.visits = { day, n: {} };
  m.visits.n[friendId] = (m.visits.n[friendId] || 0) + 1;
  addCoins(m, FRIEND_PAY);
  addXp(m, 2);
  bump(m, 'water');
  return true;
}
// A friend watered one of your crops (it arrives as a ping, maybe much later).
// Only counts if that same crop was already growing then and not yet watered.
export function friendWatered(m, i, t, by) {
  const p = m.plots[i];
  if (!p || p.w || !Number.isFinite(t)) return false;
  const planted = p.at - CROPS[p.c].grow;
  if (t < planted || t >= p.at) return false;
  return water(m, i, t, by || 'a friend');
}

// ---------------- helpers for the rules ----------------
function addXp(m, n) {
  m.xp += n;
  while (m.level < MAX_LEVEL && m.xp >= levelNeed(m.level)) { m.xp -= levelNeed(m.level); m.level += 1; m.log.push({ type: 'level', level: m.level }); }
  m.dirty = true;
}
function addCoins(m, n) { m.coins = Math.min(MAX_COINS, m.coins + n); m.dirty = true; }
const give = (m, id, n = 1) => { m.barn[id] = (m.barn[id] || 0) + n; m.dirty = true; };
const take = (m, id, n) => { m.barn[id] -= n; if (m.barn[id] <= 0) delete m.barn[id]; m.dirty = true; };
const float = (m, text, where) => { m.floaters.push({ text, where, t: Date.now() }); if (m.floaters.length > 20) m.floaters.shift(); };

// ---------------- crops ----------------
export const readyAt = (p) => p.at; // `at` is when it's ready (watering moves it sooner)
export const isReady = (p, now) => !!p && now >= p.at;
export const growth = (p, now) => (p ? Math.min(1, 1 - (p.at - now) / CROPS[p.c].grow) : 0);

export function plant(m, i, crop, now) {
  const C = CROPS[crop];
  if (!C || C.lv > m.level || m.plots[i] !== null || i >= m.plots.length || m.coins < C.seed) return false;
  m.coins -= C.seed;
  m.plots[i] = { c: crop, at: now + C.grow, w: false };
  bump(m, 'plant');
  m.dirty = true;
  return true;
}
// by: a friend's name when a friend watered it
export function water(m, i, now, by = null) {
  const p = m.plots[i];
  if (!p || p.w || isReady(p, now)) return false;
  p.w = true;
  if (by) p.by = by;
  p.at = Math.round(now + (p.at - now) * (1 - WATER_CUT));
  if (!by) bump(m, 'water');
  m.dirty = true;
  return true;
}
export function harvest(m, i, now) {
  const p = m.plots[i];
  if (!isReady(p, now)) return false;
  m.plots[i] = null;
  // watered crops give a bonus one
  give(m, p.c, p.w ? 2 : 1);
  addXp(m, CROPS[p.c].xp);
  bump(m, 'harvest');
  float(m, `+${p.w ? 2 : 1} ${CROPS[p.c].emoji}`, `plot${i}`);
  return true;
}

// ---------------- animals ----------------
export function collect(m, a) {
  const an = m.animals[a];
  if (!an || an.have <= 0) return 0;
  const A = ANIMALS[an.kind];
  const n = an.have;
  an.have = 0;
  give(m, A.item, n);
  addXp(m, GOODS[A.item].xp * n);
  bump(m, 'collect', n);
  float(m, `+${n} ${GOODS[A.item].emoji}`, `animal${a}`);
  return n;
}

// ---------------- kitchen ----------------
export const canCook = (m, r) => !!RECIPES[r] && RECIPES[r].lv <= m.level && Object.entries(RECIPES[r].needs).every(([id, n]) => (m.barn[id] || 0) >= n);
export function cook(m, r) {
  if (!canCook(m, r)) return false;
  for (const [id, n] of Object.entries(RECIPES[r].needs)) take(m, id, n);
  give(m, r);
  addXp(m, RECIPES[r].xp);
  bump(m, 'cook');
  return true;
}

// ---------------- selling ----------------
export function sell(m, id, n = 1) {
  const have = m.barn[id] || 0;
  n = Math.min(n, have);
  if (n <= 0) return 0;
  take(m, id, n);
  const got = itemInfo(id).price * n;
  addCoins(m, got);
  return got;
}
export const canFill = (m, o) => Object.entries(o.want).every(([id, n]) => (m.barn[id] || 0) >= n);
export function fill(m, oid, now) {
  const o = m.orders.find((x) => x.id === oid);
  if (!o || !canFill(m, o)) return false;
  for (const [id, n] of Object.entries(o.want)) take(m, id, n);
  addCoins(m, o.pay);
  addXp(m, o.xp);
  m.orders = m.orders.filter((x) => x !== o);
  m.nextOrderAt = Math.max(m.nextOrderAt, now + NEXT_CUSTOMER);
  bump(m, 'orders');
  return true;
}
// send a customer away; someone new comes a bit later
export function skipOrder(m, oid, now) {
  const before = m.orders.length;
  m.orders = m.orders.filter((x) => x.id !== oid);
  if (m.orders.length === before) return false;
  m.nextOrderAt = Math.max(m.nextOrderAt, now + NEXT_CUSTOMER * 2);
  m.dirty = true;
  return true;
}

// ---------------- shop ----------------
export function buyPlot(m) {
  if (m.plots.length >= MAX_PLOTS) return false;
  const c = plotCost(m.plots.length);
  if (m.coins < c) return false;
  m.coins -= c; m.plots.push(null); m.dirty = true;
  return true;
}
export function buyAnimal(m, kind) {
  const A = ANIMALS[kind];
  if (!A || A.lv > m.level || m.animals.length >= MAX_ANIMALS) return false;
  const c = animalCost(m, kind);
  if (m.coins < c) return false;
  m.coins -= c; m.animals.push({ kind, have: 0, acc: 0 }); m.dirty = true;
  return true;
}
export function hire(m, id) {
  const H = HELPERS[id];
  if (!H || H.lv > m.level) return false;
  const cur = m.helpers[id];
  if (cur && cur.lv >= HELPER_MAX) return false;
  const c = cur ? helperUpgradeCost(id, cur.lv) : H.cost;
  if (m.coins < c) return false;
  m.coins -= c;
  m.helpers[id] = cur ? { ...cur, lv: cur.lv + 1 } : { lv: 1, acc: 0 };
  m.dirty = true;
  return true;
}
export function buyDecor(m, id) {
  const D = DECOR[id];
  if (!D || m.decor.includes(id) || m.coins < D.cost) return false;
  m.coins -= D.cost; m.decor.push(id); m.dirty = true;
  return true;
}

// ---------------- helpers at work ----------------
function helperJob(m, id, now) {
  if (id === 'collector') { for (let a = 0; a < m.animals.length; a++) collect(m, a); }
  if (id === 'harvester') {
    for (let i = 0; i < m.plots.length; i++) {
      const p = m.plots[i];
      if (isReady(p, now)) { harvest(m, i, now); plant(m, i, p.c, now); }
    }
  }
  if (id === 'seller') {
    for (const k of Object.keys(m.barn)) if (m.barn[k] > KEEP) sell(m, k, m.barn[k] - KEEP);
  }
  if (id === 'chef') { while ((m.barn.potato || 0) >= 6) cook(m, 'fries'); }
}

// Move the farm forward to `now`: animals fill up, helpers work, customers come.
export function tick(m, now) {
  rollDay(m, now);
  const gone = Math.min(CATCH_UP, Math.max(0, now - m.last));
  m.lastAway = gone;
  m.last = now;
  if (gone > 0) {
    // animals
    // (with Eggbert around, nests never sit full: he keeps emptying them)
    const emptied = m.helpers.collector && gone >= helperEvery('collector', m.helpers.collector.lv);
    for (const an of m.animals) {
      const A = ANIMALS[an.kind];
      const cap = emptied ? Infinity : A.cap;
      if (an.have >= cap) { an.acc = 0; continue; }
      an.acc += gone > AWAY ? gone * AWAY_RATE : gone;
      const made = Math.floor(an.acc / A.every);
      if (made > 0) { an.have = Math.min(cap, an.have + made); an.acc -= made * A.every; m.dirty = true; }
      if (an.have >= cap) an.acc = 0;
    }
    // helpers: in order, so a long time away works out like it would have
    // (collector before seller, harvester before chef)
    for (const id of ['collector', 'harvester', 'chef', 'seller']) {
      const h = m.helpers[id];
      if (!h) continue;
      h.acc += gone;
      const every = helperEvery(id, h.lv);
      const jobs = Math.min(1000, Math.floor(h.acc / every));
      h.acc -= jobs * every;
      if (jobs > 0) {
        // animals only fill so fast, so a few rounds catch everything up
        for (let j = 0; j < Math.min(jobs, id === 'harvester' ? 60 : 3); j++) helperJob(m, id, now - (jobs - 1 - j) * every);
      }
    }
  }
  for (const an of m.animals) an.have = Math.min(ANIMALS[an.kind].cap, an.have);
  // customers
  if (m.orders.length < ORDER_SLOTS && now >= m.nextOrderAt) {
    m.orders.push(makeOrder(m, m.rnd || Math.random, now));
    m.nextOrderAt = now + NEXT_CUSTOMER;
    m.dirty = true;
  }
  // never get stuck with nothing to do
  if (m.coins < CROPS.wheat.seed && m.plots.every((p) => !p) && !Object.keys(m.barn).length && m.animals.every((a) => !a.have)) {
    addCoins(m, 10);
    m.log.push({ type: 'gift' });
  }
}
