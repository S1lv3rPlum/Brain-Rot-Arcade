// Pet Shop, Toy Box, and Garage. Shared with Cloud Functions (no imports).
// Everything is owned once and lives in kid.inventory as "pet:id", "toy:id",
// or "mount:id". kid.gear = { pet, toy, mount } says what's out right now.

// Pets follow you around (one at a time) and wander in your house.
// look: body shape + colors the 3D model uses. sound: the trick noise.
export const PETS = [
  { id: 'nugget-pup', name: 'Nugget Pup', price: 500, tier: 'Starter', look: { kind: 'dog', color: '#e0a043', accent: '#a5683a' }, sound: 'woof' },
  { id: 'potato-cat', name: 'Potato Cat', price: 700, tier: 'Starter', look: { kind: 'cat', color: '#c98d55', accent: '#8a5a30' }, sound: 'mew' },
  { id: 'bean-bunny', name: 'Bean Bunny', price: 900, tier: 'Starter', look: { kind: 'bunny', color: '#3cbf3c', accent: '#ffffff' }, sound: 'boing' },
  { id: 'fry-frog', name: 'Fry Frog', price: 1200, tier: 'Starter', look: { kind: 'frog', color: '#ffd23d', accent: '#ff5c5c' }, sound: 'ribbit' },
  { id: 'toast-turtle', name: 'Toast Turtle', price: 1500, tier: 'Starter', look: { kind: 'turtle', color: '#d8a050', accent: '#7a4a24' }, sound: 'crunch' },
  { id: 'skibidi-snail', name: 'Skibidi Snail', price: 3000, tier: 'Fancy', look: { kind: 'snail', color: '#ff7ad8', accent: '#b07cff' }, sound: 'skib' },
  { id: 'rizz-raccoon', name: 'Rizz Raccoon', price: 4000, tier: 'Fancy', look: { kind: 'raccoon', color: '#8a8598', accent: '#3a3450' }, sound: 'rizz' },
  { id: 'sigma-seal', name: 'Sigma Seal', price: 5000, tier: 'Fancy', look: { kind: 'seal', color: '#9fb8d0', accent: '#1b1622' }, sound: 'arf' },
  { id: 'aura-fox', name: 'Aura Fox', price: 6500, tier: 'Fancy', look: { kind: 'fox', color: '#ff7a1a', accent: '#ffffff' }, sound: 'yip' },
  { id: 'mewing-owl', name: 'Mewing Owl', price: 8000, tier: 'Fancy', look: { kind: 'owl', color: '#7a5c40', accent: '#ffd23d' }, sound: 'hoot' },
  { id: 'galaxy-dino', name: 'Galaxy Dino', price: 25000, tier: 'Rare', look: { kind: 'dino', color: '#3a2a80', accent: '#3cf0e0', sparkle: true }, sound: 'rawr' },
  { id: 'golden-dragon', name: 'Golden Nugget Dragon', price: 40000, tier: 'Rare', look: { kind: 'dragon', color: '#ffcc33', accent: '#ff7a1a', golden: true }, sound: 'roar' },
  { id: 'rainbow-axolotl', name: 'Rainbow Axolotl', price: 50000, tier: 'Rare', look: { kind: 'axolotl', color: '#ff9ad0', accent: '#7ad8ff', rainbow: true }, sound: 'blub' },
];

// Toys: just for fun. Effects never touch other kids and fade on their own.
// kind: 'throw' flies out and lands, 'hold' is a prop you carry (USE makes it
// do its thing), 'big' is a show everyone nearby sees.
export const TOYS = [
  { id: 'confetti', name: 'Confetti Popper', price: 200, kind: 'throw', fx: 'confetti', color: '#ff5c8a' },
  { id: 'bubbles', name: 'Bubble Wand', price: 300, kind: 'throw', fx: 'bubbles', color: '#8fe0ff' },
  { id: 'paint', name: 'Paint Splat Ball', price: 400, kind: 'throw', fx: 'splat', color: '#3d9bff' },
  { id: 'frisbee', name: 'Frisbee', price: 500, kind: 'throw', fx: 'frisbee', color: '#ffcc33' },
  { id: 'boomerang', name: 'Boomerang Nugget', price: 650, kind: 'throw', fx: 'boomerang', color: '#e0a043' },
  { id: 'snowball', name: 'Snowball Poof', price: 750, kind: 'throw', fx: 'snow', color: '#ffffff' },
  { id: 'glitter', name: 'Glitter Bomb', price: 900, kind: 'throw', fx: 'glitter', color: '#ffd23d' },
  { id: 'lollipop', name: 'Giant Lollipop', price: 300, kind: 'hold', fx: 'spin', color: '#ff5c8a' },
  { id: 'foam-finger', name: 'Foam Finger', price: 400, kind: 'hold', fx: 'wave', color: '#3d9bff' },
  { id: 'mic', name: 'Mic', price: 600, kind: 'hold', fx: 'notes', color: '#3a3450' },
  { id: 'umbrella', name: 'Umbrella', price: 700, kind: 'hold', fx: 'open', color: '#b07cff' },
  { id: 'balloons', name: 'Balloon Bunch', price: 900, kind: 'hold', fx: 'float', color: '#ff7a1a' },
  { id: 'sparkler', name: 'Sparkler', price: 1200, kind: 'hold', fx: 'sparks', color: '#ffd23d' },
  { id: 'fidget', name: 'Fidget Spinner', price: 1500, kind: 'hold', fx: 'spin', color: '#3cbf8a' },
  { id: 'fireworks', name: 'Firework Launcher', price: 5000, kind: 'big', fx: 'fireworks', color: '#ff5c8a' },
  { id: 'bubble-machine', name: 'Bubble Machine', price: 10000, kind: 'big', fx: 'bubblestorm', color: '#8fe0ff' },
  { id: 'rainbow-maker', name: 'Rainbow Maker', price: 20000, kind: 'big', fx: 'rainbow', color: '#ff9ad0' },
];

// Mounts: hop on and off. seats: 2 means a friend can ask to ride along.
// fly: floats low and goes over the fountain. trick: what the trick button does.
export const MOUNTS = [
  { id: 'skates', name: 'Skates', price: 2000, speed: 1.3, seats: 1, trick: 'spin', color: '#ff5c8a' },
  { id: 'bike', name: 'Bike', price: 5000, speed: 1.5, seats: 1, trick: 'wheelie', color: '#3d9bff' },
  { id: 'scooter', name: 'Scooter', price: 8000, speed: 1.6, seats: 1, trick: 'kickflip', color: '#3cbf8a' },
  { id: 'tandem', name: 'Tandem Bike', price: 15000, speed: 1.5, seats: 2, trick: 'wheelie', color: '#ff7a1a' },
  { id: 'hoverboard', name: 'Hoverboard', price: 12000, speed: 1.75, seats: 1, trick: '360', color: '#3cf0e0', hover: true },
  { id: 'gokart', name: 'Go-Kart', price: 20000, speed: 1.7, seats: 2, trick: 'honk', color: '#e8453c' },
  { id: 'giant-nugget', name: 'Giant Nugget', price: 25000, speed: 1.5, seats: 2, trick: 'bounce', color: '#e0a043' },
  { id: 'unicorn', name: 'Unicorn', price: 30000, speed: 1.7, seats: 2, trick: 'rear', color: '#ffffff', trail: 'rainbow' },
  { id: 'broom', name: 'Flying Broom', price: 50000, speed: 1.8, seats: 1, trick: 'loop', color: '#a5683a', fly: true, trail: 'sparkle' },
  { id: 'baby-dragon', name: 'Baby Dragon', price: 60000, speed: 1.8, seats: 2, trick: 'loop', color: '#3cbf8a', fly: true, trail: 'sparkle' },
  { id: 'cloud', name: 'Rainbow Cloud', price: 100000, speed: 1.8, seats: 2, trick: 'loop', color: '#ffffff', fly: true, trail: 'rainbow' },
];

// Pet accessories (Pet Shop): owned once, any pet can wear one at a time.
// spot: where it sits on the pet.
export const PET_ACCESSORIES = [
  { id: 'bell-collar', name: 'Bell Collar', price: 300, color: '#e8453c', spot: 'neck' },
  { id: 'bow', name: 'Big Bow', price: 400, color: '#ff7ad8', spot: 'head' },
  { id: 'party-hat', name: 'Party Hat', price: 500, color: '#3d9bff', spot: 'head' },
  { id: 'top-hat', name: 'Tiny Top Hat', price: 600, color: '#1b1622', spot: 'head' },
  { id: 'shades', name: 'Pet Shades', price: 700, color: '#111111', spot: 'face' },
  { id: 'cape', name: 'Hero Cape', price: 800, color: '#7a5cff', spot: 'back' },
  { id: 'flower-crown', name: 'Flower Crown', price: 900, color: '#ffd23d', spot: 'head' },
  { id: 'crown', name: 'Royal Crown', price: 1500, color: '#ffcc33', spot: 'head' },
];

// ---------- pet levels ----------
// Pets earn XP playing games with you, treats and pats, walks, and daily care.
// kid.petXp[petId] = { xp, day, walk, pats, treatAt, care, acc }
export const PET_LEVELS = [0, 50, 120, 220, 350, 520, 740, 1000, 1320, 1700];
export const PET_MAX = PET_LEVELS.length;
export function petLevel(xp = 0) {
  let l = 1;
  while (l < PET_MAX && xp >= PET_LEVELS[l]) l++;
  return l;
}
// trick number = the level it unlocks at
export const PET_TRICKS = [
  { lv: 1, name: 'Spin hop', emoji: '🌀' }, { lv: 2, name: 'Sit', emoji: '🪑' }, { lv: 3, name: 'Roll over', emoji: '🔄' },
  { lv: 4, name: 'Beg', emoji: '🥺' }, { lv: 5, name: 'Backflip', emoji: '🤸' }, { lv: 6, name: 'Dance', emoji: '💃' },
  { lv: 7, name: 'Play dead', emoji: '😵' }, { lv: 8, name: 'Zoomies', emoji: '💨' }, { lv: 9, name: 'Super jump', emoji: '🚀' },
  { lv: 10, name: 'Sparkle show', emoji: '✨' },
];
export const PET_XP = { game: 10, treat: 8, pat: 2, care: 25, walk: 1 };
export const TREAT_MINUTES = 10;
export const PAT_SECONDS = 20;
export const MAX_PATS = 20; // a day
export const MAX_WALK_XP = 60; // a day
export const WALK_STEP = 25; // world units walked per walk XP
// Game buddy bonus: extra tickets when a leveled pet is out while you play.
export const buddyBonus = (lv) => (lv >= 9 ? 0.15 : lv >= 6 ? 0.1 : lv >= 3 ? 0.05 : 0);

// Give a pet XP. day: today as YYYY-MM-DD. Returns { entry, gained, why }.
export function addPetXp(entry, kind, now, day) {
  const e = { xp: 0, walk: 0, pats: 0, treatAt: 0, care: '', acc: null, ...(entry || {}) };
  if (e.day !== day) { e.day = day; e.walk = 0; e.pats = 0; }
  let gained = 0; let why = null;
  if (kind === 'game') gained = PET_XP.game;
  else if (kind === 'treat') {
    if (now - e.treatAt < TREAT_MINUTES * 60000) why = 'treat';
    else { e.treatAt = now; gained = PET_XP.treat; }
  } else if (kind === 'pat') {
    if (e.pats >= MAX_PATS) why = 'pats';
    else { e.pats += 1; gained = PET_XP.pat; }
  } else if (kind === 'care') {
    if (e.care === day) why = 'care';
    else { e.care = day; gained = PET_XP.care; }
  } else if (kind === 'walk') {
    if (e.walk >= MAX_WALK_XP) why = 'walk';
    else { e.walk += 1; gained = PET_XP.walk; }
  }
  e.xp += gained;
  return { entry: e, gained, why };
}
// What friends need to draw your pet: level and accessory.
export const petLookOf = (petXp, petId) => (petId ? { lv: petLevel(petXp?.[petId]?.xp), acc: petXp?.[petId]?.acc || null } : null);

export const STUFF_SHOPS = {
  'pet-shop': { cat: 'pet', list: PETS, tiers: ['Starter', 'Fancy', 'Rare'], extra: { cat: 'petacc', list: PET_ACCESSORIES, name: 'Pet accessories' } },
  'toy-box': { cat: 'toy', list: TOYS, tiers: ['throw', 'hold', 'big'] },
  garage: { cat: 'mount', list: MOUNTS, tiers: null },
};
export const TOY_TIER_NAMES = { throw: 'Throwables', hold: 'Props you hold', big: 'Big fun' };
export const PET_NAME_MAX = 14;

const LISTS = { pet: PETS, toy: TOYS, mount: MOUNTS, petacc: PET_ACCESSORIES };
export const stuffKey = (cat, id) => `${cat}:${id}`;
export function stuffItem(key) {
  const [cat, id] = String(key || '').split(':');
  const item = LISTS[cat]?.find((x) => x.id === id);
  return item ? { ...item, cat, key: stuffKey(cat, id) } : null;
}
export const petById = (id) => PETS.find((p) => p.id === id) || null;
export const toyById = (id) => TOYS.find((t) => t.id === id) || null;
export const mountById = (id) => MOUNTS.find((m) => m.id === id) || null;
export const petAccById = (id) => PET_ACCESSORIES.find((a) => a.id === id) || null;
export const ownsStuff = (inventory, cat, id) => (inventory || []).includes(stuffKey(cat, id));

export function checkStuffBuy(item, { tickets = 0, inventory = [] } = {}) {
  if (!item) return { ok: false, reason: 'That item does not exist' };
  if (inventory.includes(item.key)) return { ok: false, reason: 'You already have it' };
  if (tickets < item.price) return { ok: false, reason: `Needs ${(item.price - tickets).toLocaleString('en-US')} more tickets` };
  return { ok: true, cost: item.price };
}

// What a kid wants out: only things they own (or nothing).
export function cleanGear(gear, inventory) {
  const g = gear || {};
  return {
    pet: g.pet && ownsStuff(inventory, 'pet', g.pet) ? g.pet : null,
    toy: g.toy && ownsStuff(inventory, 'toy', g.toy) ? g.toy : null,
    mount: g.mount && ownsStuff(inventory, 'mount', g.mount) ? g.mount : null,
  };
}

// Pets a kid owns, for the house.
export const petsOwned = (inventory) => PETS.filter((p) => ownsStuff(inventory, 'pet', p.id));
