// Monster Melody Island: the rules (no screen code). Monsters live on your
// island, sing their part of the song, and fill up with coins over time,
// even while you're away. Breed two monsters to hatch new kinds; feed them
// to level up. Saved on the kid as `monsters`.

export const ELEMENTS = {
  fire: { name: 'Fire', emoji: '🔥', color: '#ff6a3d' },
  water: { name: 'Water', emoji: '💧', color: '#3da8ff' },
  plant: { name: 'Plant', emoji: '🌿', color: '#4cc96a' },
  air: { name: 'Air', emoji: '💨', color: '#c8b8ff' },
  earth: { name: 'Earth', emoji: '🪨', color: '#b08a5a' },
};

// part: which instrument part it sings (see song.js).
// shape: body shape for the 3D model.
export const MONSTERS = [
  // basic (buy in the market)
  { id: 'embertot', name: 'Embertot', els: ['fire'], part: 'drums', shape: 'blob', price: 0 },
  { id: 'bubbloo', name: 'Bubbloo', els: ['water'], part: 'bass', shape: 'drop', price: 0 },
  { id: 'sproutle', name: 'Sproutle', els: ['plant'], part: 'pluck', shape: 'bean', price: 150 },
  { id: 'whiffle', name: 'Whiffle', els: ['air'], part: 'bell', shape: 'puff', price: 200 },
  { id: 'rumbleroo', name: 'Rumbleroo', els: ['earth'], part: 'dum', shape: 'boulder', price: 250 },
  // two elements (breed)
  { id: 'steamy', name: 'Steamy', els: ['fire', 'water'], part: 'shaker', shape: 'puff' },
  { id: 'chilipop', name: 'Chilipop', els: ['fire', 'plant'], part: 'clap', shape: 'bean' },
  { id: 'sparkwing', name: 'Sparkwing', els: ['fire', 'air'], part: 'lead', shape: 'bird' },
  { id: 'lavalump', name: 'Lavalump', els: ['fire', 'earth'], part: 'boom', shape: 'boulder' },
  { id: 'lilyloo', name: 'Lilyloo', els: ['water', 'plant'], part: 'pad', shape: 'drop' },
  { id: 'cloudette', name: 'Cloudette', els: ['water', 'air'], part: 'ooh', shape: 'puff' },
  { id: 'mudbuddy', name: 'Mudbuddy', els: ['water', 'earth'], part: 'block', shape: 'blob' },
  { id: 'fluffseed', name: 'Fluffseed', els: ['plant', 'air'], part: 'flute', shape: 'bird' },
  { id: 'mossmo', name: 'Mossmo', els: ['plant', 'earth'], part: 'marimba', shape: 'boulder' },
  { id: 'pebblepuff', name: 'Pebblepuff', els: ['air', 'earth'], part: 'tamb', shape: 'blob' },
  // three elements (rare!)
  { id: 'jungle-jammer', name: 'Jungle Jammer', els: ['fire', 'water', 'plant'], part: 'choir', shape: 'tall' },
  { id: 'stormy', name: 'Stormy', els: ['water', 'air', 'earth'], part: 'arp', shape: 'tall' },
  { id: 'volcanowl', name: 'Volcanowl', els: ['fire', 'air', 'earth'], part: 'brass', shape: 'bird' },
  { id: 'bloomsy', name: 'Bloomsy', els: ['water', 'plant', 'air'], part: 'harp', shape: 'tall' },
  { id: 'cactoon', name: 'Cactoon', els: ['fire', 'plant', 'earth'], part: 'slap', shape: 'tall' },
];
export const monsterById = (id) => MONSTERS.find((m) => m.id === id) || null;
export const tier = (k) => monsterById(k)?.els.length || 1;

const RATE = [0, 2, 5, 12]; // coins a minute at level 1, by number of elements
export const BREED_MINUTES = [0, 1, 4, 10];
export const BANK_MINUTES = 120; // a monster holds this much before it's full
export const MAX_LEVEL = 10;
export const START_SLOTS = 6;
export const MAX_SLOTS = 18;
export const FOOD_PACKS = [{ food: 10, price: 40 }, { food: 30, price: 100 }];
export const RHYTHM_COINS = 3; // coins per rhythm point

export const coinRate = (mon) => RATE[tier(mon.k)] * (1 + (mon.lv - 1) * 0.5); // per minute
export const feedsToLevel = (lv) => lv * 2;
export const slotCost = (slots) => 150 * (slots - START_SLOTS + 1);
export const sellBack = (mon) => (tier(mon.k) === 1 ? 25 : 50 * tier(mon.k));

// ---------- save ----------
export function newIsland(now) {
  return {
    coins: 150, food: 10, slots: START_SLOTS, help: false,
    mons: [{ k: 'embertot', lv: 1, fed: 0, at: now, id: 1 }, { k: 'bubbloo', lv: 1, fed: 0, at: now, id: 2 }],
    breed: null, egg: null, seen: ['embertot', 'bubbloo'], best: 0, n: 2, likes: 0, liked: {},
  };
}
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
export function fromSave(s, now) {
  if (!s || !Array.isArray(s.mons)) return newIsland(now);
  const mons = s.mons.filter((m) => monsterById(m?.k)).map((m, i) => ({
    k: m.k, lv: Math.min(MAX_LEVEL, Math.max(1, num(m.lv, 1))), fed: num(m.fed), at: Math.min(now, num(m.at, now)), id: num(m.id, i + 1),
  }));
  return {
    coins: num(s.coins), food: num(s.food), slots: Math.min(MAX_SLOTS, Math.max(START_SLOTS, num(s.slots, START_SLOTS))), help: !!s.help,
    mons, breed: s.breed && monsterById(s.breed.r) ? { a: s.breed.a, b: s.breed.b, r: s.breed.r, done: num(s.breed.done) } : null,
    egg: s.egg && monsterById(s.egg) ? s.egg : null,
    seen: Array.isArray(s.seen) ? s.seen.filter((k) => monsterById(k)) : mons.map((m) => m.k),
    best: num(s.best), n: Math.max(num(s.n), mons.length, ...mons.map((m) => m.id)),
    likes: num(s.likes),
    liked: s.liked && typeof s.liked === 'object' ? Object.fromEntries(Object.entries(s.liked).filter(([, v]) => typeof v === 'string')) : {},
  };
}
// Firestore-friendly: no undefined, no lists inside lists
export function toSave(g) {
  return {
    coins: Math.floor(g.coins), food: g.food, slots: g.slots, help: !!g.help,
    mons: g.mons.map((m) => ({ k: m.k, lv: m.lv, fed: m.fed, at: m.at, id: m.id })),
    breed: g.breed ? { a: g.breed.a, b: g.breed.b, r: g.breed.r, done: g.breed.done } : null,
    egg: g.egg || null, seen: [...g.seen], best: g.best, n: g.n, likes: g.likes || 0, liked: { ...g.liked },
  };
}

// ---------- coins ----------
export function banked(mon, now) {
  const mins = Math.min(BANK_MINUTES, Math.max(0, (now - mon.at) / 60000));
  return Math.floor(mins * coinRate(mon));
}
export const bankFull = (mon, now) => (now - mon.at) / 60000 >= BANK_MINUTES;
export function collect(g, id, now) {
  const mon = g.mons.find((m) => m.id === id);
  if (!mon) return 0;
  const c = banked(mon, now);
  if (c <= 0) return 0;
  // keep the leftover fraction so nothing is lost to rounding
  const mins = Math.min(BANK_MINUTES, (now - mon.at) / 60000);
  const used = c / coinRate(mon);
  mon.at = now - Math.max(0, mins - used) * 60000;
  g.coins += c;
  return c;
}
export function collectAll(g, now) {
  return g.mons.reduce((s, m) => s + collect(g, m.id, now), 0);
}

// ---------- market ----------
export function buyMonster(g, k, now) {
  const def = monsterById(k);
  if (!def || def.els.length !== 1) return 'Breed that one!';
  if (g.mons.length >= g.slots) return 'Your island is full. Get more space!';
  if (g.coins < def.price) return `Needs ${def.price - g.coins} more coins`;
  g.coins -= def.price;
  addMonster(g, k, now);
  return null;
}
function addMonster(g, k, now) {
  g.n += 1;
  g.mons.push({ k, lv: 1, fed: 0, at: now, id: g.n });
  if (!g.seen.includes(k)) g.seen.push(k);
}
export function buyFood(g, pack) {
  if (g.coins < pack.price) return `Needs ${pack.price - g.coins} more coins`;
  g.coins -= pack.price; g.food += pack.food;
  return null;
}
export function buySlot(g) {
  if (g.slots >= MAX_SLOTS) return 'Your island is as big as it gets!';
  const c = slotCost(g.slots);
  if (g.coins < c) return `Needs ${c - g.coins} more coins`;
  g.coins -= c; g.slots += 1;
  return null;
}
export function sell(g, id) {
  if (g.mons.length <= 1) return 'Keep at least one monster!';
  if (g.breed && (g.breed.a === id || g.breed.b === id)) return "It's busy breeding";
  const mon = g.mons.find((m) => m.id === id);
  if (!mon) return 'Not found';
  g.coins += sellBack(mon);
  g.mons = g.mons.filter((m) => m.id !== id);
  return null;
}

// ---------- feeding ----------
export function feed(g, id) {
  const mon = g.mons.find((m) => m.id === id);
  if (!mon) return { err: 'Not found' };
  if (mon.lv >= MAX_LEVEL) return { err: 'Already max level!' };
  if (g.food < 1) return { err: 'Out of food. Buy some in the Market!' };
  g.food -= 1;
  mon.fed += 1;
  if (mon.fed >= feedsToLevel(mon.lv)) { mon.fed = 0; mon.lv += 1; return { level: mon.lv }; }
  return {};
}

// ---------- breeding ----------
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
// What two monsters could make: the one with all their elements (if there
// is one), or one of the parents.
export function breedOptions(ka, kb) {
  const a = monsterById(ka); const b = monsterById(kb);
  if (!a || !b) return [];
  const all = [...new Set([...a.els, ...b.els])];
  const combo = all.length <= 3 ? MONSTERS.find((m) => sameSet(m.els, all)) : null;
  const opts = [];
  if (combo && combo.id !== ka && combo.id !== kb) opts.push({ k: combo.id, chance: 0.5 });
  const rest = combo && combo.id !== ka && combo.id !== kb ? 0.5 : 1;
  if (ka === kb) opts.push({ k: ka, chance: rest });
  else { opts.push({ k: ka, chance: rest / 2 }); opts.push({ k: kb, chance: rest / 2 }); }
  return opts;
}
export function startBreed(g, idA, idB, now, rnd = Math.random) {
  if (g.breed) return 'Already breeding!';
  if (g.egg) return 'Hatch your egg first!';
  if (idA === idB) return 'Pick two different monsters';
  const a = g.mons.find((m) => m.id === idA); const b = g.mons.find((m) => m.id === idB);
  if (!a || !b) return 'Pick two monsters';
  const opts = breedOptions(a.k, b.k);
  let roll = rnd(); let r = opts[opts.length - 1].k;
  for (const o of opts) { if (roll < o.chance) { r = o.k; break; } roll -= o.chance; }
  g.breed = { a: idA, b: idB, r, done: now + BREED_MINUTES[tier(r)] * 60000 };
  return null;
}
export const breedLeft = (g, now) => (g.breed ? Math.max(0, g.breed.done - now) : 0);
// when the timer's up the egg moves to the nursery
export function tick(g, now) {
  if (g.breed && now >= g.breed.done && !g.egg) { g.egg = g.breed.r; g.breed = null; return 'egg'; }
  return null;
}
export function hatch(g, now) {
  if (!g.egg) return 'No egg yet';
  if (g.mons.length >= g.slots) return 'Your island is full. Get more space or sell a monster!';
  const k = g.egg; g.egg = null;
  const isNew = !g.seen.includes(k);
  addMonster(g, k, now);
  return { k, isNew };
}

// ---------- tap-along rhythm ----------
// A round is 8 bars of 4 beats. Notes land on beats and some off-beats.
export const RHYTHM_BARS = 8;
export function rhythmNotes(rnd = Math.random) {
  const notes = [];
  for (let bar = 0; bar < RHYTHM_BARS; bar++) {
    for (let beat = 0; beat < 4; beat++) {
      const b = bar * 4 + beat;
      if (bar === 0) continue; // the first bar is a count-in
      notes.push({ beat: b, lane: Math.floor(rnd() * 3) });
      if (bar >= 3 && rnd() < 0.3) notes.push({ beat: b + 0.5, lane: Math.floor(rnd() * 3) });
    }
  }
  return notes;
}
// judge a tap: ms off the beat -> points
export const judge = (ms) => (Math.abs(ms) <= 70 ? 2 : Math.abs(ms) <= 140 ? 1 : 0);

// ---------- friends ----------
// What friends see: your monsters (to hear your song), likes and best rhythm.
export function publicView(g) {
  return { mons: g.mons.slice(0, MAX_SLOTS).map((m) => ({ k: m.k, lv: m.lv })), slots: g.slots, likes: g.likes || 0, found: g.seen.length, best: g.best };
}
export function friendMons(view) {
  return (Array.isArray(view?.mons) ? view.mons : []).filter((m) => monsterById(m?.k)).map((m, i) => ({ k: m.k, lv: Math.min(MAX_LEVEL, Math.max(1, num(m.lv, 1))), id: i + 1, at: 0, fed: 0 }));
}
export const LIKE_COINS = 10; // to the island's owner, per like
export const VISIT_COINS = 5; // to you, for the first like of the day on each island
const dayOf = (now) => new Date(now - 5 * 3600000).toISOString().slice(0, 10); // close enough to New York days
export const likedToday = (g, friend, now) => g.liked[friend] === dayOf(now);
// one like per friend per day
export function like(g, friend, now) {
  if (likedToday(g, friend, now)) return 'You already liked this island today!';
  g.liked[friend] = dayOf(now);
  // forget old days so the save stays small
  for (const [k, v] of Object.entries(g.liked)) if (v !== dayOf(now)) delete g.liked[k];
  g.coins += VISIT_COINS;
  return null;
}
export function gotLike(g) { g.likes = (g.likes || 0) + 1; g.coins += LIKE_COINS; }
export function islandScore(g) { return g.mons.reduce((s, m) => s + tier(m.k) * m.lv, 0); }
