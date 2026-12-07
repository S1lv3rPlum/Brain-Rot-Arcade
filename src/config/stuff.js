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
  { id: 'unicorn', name: 'Unicorn', price: 30000, speed: 1.7, seats: 2, trick: 'rear', color: '#ffffff', trail: 'rainbow' },
  { id: 'broom', name: 'Flying Broom', price: 50000, speed: 1.8, seats: 1, trick: 'loop', color: '#a5683a', fly: true, trail: 'sparkle' },
  { id: 'cloud', name: 'Rainbow Cloud', price: 100000, speed: 1.8, seats: 2, trick: 'loop', color: '#ffffff', fly: true, trail: 'rainbow' },
];

export const STUFF_SHOPS = {
  'pet-shop': { cat: 'pet', list: PETS, tiers: ['Starter', 'Fancy', 'Rare'] },
  'toy-box': { cat: 'toy', list: TOYS, tiers: ['throw', 'hold', 'big'] },
  garage: { cat: 'mount', list: MOUNTS, tiers: null },
};
export const TOY_TIER_NAMES = { throw: 'Throwables', hold: 'Props you hold', big: 'Big fun' };
export const PET_NAME_MAX = 14;

const LISTS = { pet: PETS, toy: TOYS, mount: MOUNTS };
export const stuffKey = (cat, id) => `${cat}:${id}`;
export function stuffItem(key) {
  const [cat, id] = String(key || '').split(':');
  const item = LISTS[cat]?.find((x) => x.id === id);
  return item ? { ...item, cat, key: stuffKey(cat, id) } : null;
}
export const petById = (id) => PETS.find((p) => p.id === id) || null;
export const toyById = (id) => TOYS.find((t) => t.id === id) || null;
export const mountById = (id) => MOUNTS.find((m) => m.id === id) || null;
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
