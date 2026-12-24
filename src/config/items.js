// Shop items, outfit sets, and the buying rules. Shared by the app and the
// server (functions copy this file), so it must not import anything.
//
// slot: where it's worn. One item per slot.
// price: tickets. aura: Aura Level needed instead of a price.
// months: only sold in these months (1-12, New York time). Owned items stay forever.
// holiday: only sold while that holiday theme is on (see holidays.js).
// set: belongs to an outfit set.
// event: only won in arcade events, never sold. model: draw it like that item.

export const SLOTS = [
  { id: 'hat', name: 'Hats' },
  { id: 'face', name: 'Face' },
  { id: 'neck', name: 'Neck' },
  { id: 'top', name: 'Tops' },
  { id: 'feet', name: 'Feet' },
  { id: 'back', name: 'Back' },
  { id: 'body', name: 'Special' },
];

export const ITEMS = [
  // Hats
  { id: 'trucker', name: '2000s trucker hat', slot: 'hat', shop: 'prize-booth', price: 1500, color: '#3d6bff' },
  { id: 'top-hat', name: 'Top hat', slot: 'hat', shop: 'prize-booth', price: 2500, color: '#222233' },
  { id: 'wizard-hat', name: 'Wizard hat', slot: 'hat', shop: 'prize-booth', price: 3000, color: '#5b3cc4' },
  { id: 'crown', name: 'Crown', slot: 'hat', shop: 'prize-booth', price: 50000, color: '#ffcc33' },
  { id: 'santa-hat', name: 'Santa hat', slot: 'hat', shop: 'prize-booth', price: 2000, color: '#d7261e', holiday: 'winter' },
  { id: 'knight-helmet', name: 'Knight helmet', slot: 'hat', shop: 'prize-booth', price: 3000, color: '#b8c0cc', set: 'knight' },
  // Face
  { id: 'mustache', name: 'Fancy mustache', slot: 'face', shop: 'prize-booth', price: 1000, color: '#3a2410' },
  { id: 'star-glasses', name: 'Star glasses', slot: 'face', shop: 'prize-booth', price: 1500, color: '#ff5c8a' },
  { id: 'pixel-shades', name: 'Pixel sunglasses', slot: 'face', shop: 'prize-booth', price: 2000, color: '#111111' },
  // Neck
  { id: 'bowtie', name: 'Bow tie', slot: 'neck', shop: 'prize-booth', price: 800, color: '#ff5c8a' },
  { id: 'scarf', name: 'Cozy scarf', slot: 'neck', shop: 'prize-booth', price: 1200, color: '#2fbf71' },
  { id: 'chain', name: 'Drip chain', slot: 'neck', shop: 'prize-booth', price: 4000, color: '#ffcc33' },
  // Tops
  { id: 'striped-shirt', name: 'Striped shirt', slot: 'top', shop: 'prize-booth', price: 1200, color: '#ff8a3d' },
  { id: 'knight-armor', name: 'Knight armor', slot: 'top', shop: 'prize-booth', price: 3500, color: '#b8c0cc', set: 'knight' },
  // Feet
  { id: 'sneakers', name: 'Fresh sneakers', slot: 'feet', shop: 'prize-booth', price: 1000, color: '#ffffff' },
  { id: 'knight-boots', name: 'Knight boots', slot: 'feet', shop: 'prize-booth', price: 2000, color: '#8a929e', set: 'knight' },
  { id: 'rainbow-sneakers', name: 'Rainbow sneakers', slot: 'feet', shop: 'prize-booth', aura: 10, color: '#ff5c8a' },
  // Back
  { id: 'backpack', name: 'Backpack', slot: 'back', shop: 'prize-booth', price: 1500, color: '#3cbf8a' },
  { id: 'knight-shield', name: 'Knight shield', slot: 'back', shop: 'prize-booth', price: 2500, color: '#3d6bff', set: 'knight' },
  { id: 'cape', name: 'Hero cape', slot: 'back', shop: 'prize-booth', price: 60000, color: '#d7261e' },
  { id: 'wings', name: 'Angel wings', slot: 'back', shop: 'prize-booth', price: 80000, color: '#ffffff' },
  // Holiday outfits (only in the shop while that holiday theme is on)
  { id: 'reindeer-antlers', name: 'Reindeer antlers', slot: 'hat', shop: 'prize-booth', price: 1500, color: '#8a5a30', holiday: 'winter' },
  { id: 'candy-cane', name: 'Giant candy cane', slot: 'back', shop: 'prize-booth', price: 1200, color: '#ff3a3a', holiday: 'winter' },
  { id: 'party-hat', name: 'Party hat', slot: 'hat', shop: 'prize-booth', price: 800, color: '#ffcc33', holiday: 'newyear' },
  { id: 'new-year-glasses', name: 'New Year glasses', slot: 'face', shop: 'prize-booth', price: 1000, color: '#ffd23d', holiday: 'newyear' },
  { id: 'dragon-hat', name: 'Dragon hat', slot: 'hat', shop: 'prize-booth', price: 2000, color: '#e8402f', holiday: 'lunar' },
  { id: 'red-lantern', name: 'Red lantern', slot: 'back', shop: 'prize-booth', price: 1500, color: '#e8402f', holiday: 'lunar' },
  { id: 'heart-glasses', name: 'Heart glasses', slot: 'face', shop: 'prize-booth', price: 900, color: '#ff5c8a', holiday: 'valentine' },
  { id: 'cupid-wings', name: 'Cupid wings', slot: 'back', shop: 'prize-booth', price: 2500, color: '#ffd6ec', holiday: 'valentine' },
  { id: 'leprechaun-hat', name: 'Lucky hat', slot: 'hat', shop: 'prize-booth', price: 1500, color: '#2fbf71', holiday: 'stpatrick' },
  { id: 'clover-bowtie', name: 'Clover bow tie', slot: 'neck', shop: 'prize-booth', price: 800, color: '#3cbf3c', holiday: 'stpatrick' },
  { id: 'bunny-ears', name: 'Bunny ears', slot: 'hat', shop: 'prize-booth', price: 1200, color: '#ffffff', holiday: 'spring' },
  { id: 'egg-backpack', name: 'Egg backpack', slot: 'back', shop: 'prize-booth', price: 1500, color: '#ffcc66', holiday: 'spring' },
  { id: 'star-hat', name: 'Star hat', slot: 'hat', shop: 'prize-booth', price: 1500, color: '#3d6bff', holiday: 'july4' },
  { id: 'sparkle-cape', name: 'Sparkle cape', slot: 'back', shop: 'prize-booth', price: 3000, color: '#d7261e', holiday: 'july4' },
  { id: 'pumpkin-head', name: 'Pumpkin head', slot: 'hat', shop: 'prize-booth', price: 2000, color: '#ff7a1a', holiday: 'halloween' },
  { id: 'bat-wings', name: 'Bat wings', slot: 'back', shop: 'prize-booth', price: 2500, color: '#3a2a4a', holiday: 'halloween' },
  { id: 'leaf-crown', name: 'Leaf crown', slot: 'hat', shop: 'prize-booth', price: 1200, color: '#e07a20', holiday: 'fall' },
  { id: 'harvest-scarf', name: 'Harvest scarf', slot: 'neck', shop: 'prize-booth', price: 1000, color: '#c8501a', holiday: 'fall' },
  // Salon Boutique (inside Glow Up Salon): hairstyles and makeup to wear
  { id: 'salon-long-pink', name: 'Long pink hair', slot: 'hat', shop: 'salon-boutique', price: 1200, model: 'salon-long', color: '#ff6fb5' },
  { id: 'salon-long-gold', name: 'Long golden hair', slot: 'hat', shop: 'salon-boutique', price: 1200, model: 'salon-long', color: '#f2c95c' },
  { id: 'salon-buns-purple', name: 'Purple space buns', slot: 'hat', shop: 'salon-boutique', price: 1000, model: 'salon-buns', color: '#7a5cff' },
  { id: 'salon-pigtails-blue', name: 'Blue pigtails', slot: 'hat', shop: 'salon-boutique', price: 1000, model: 'salon-pigtails', color: '#3ad1ff' },
  { id: 'salon-curls-brown', name: 'Big brown curls', slot: 'hat', shop: 'salon-boutique', price: 900, model: 'salon-curls', color: '#6b3d1f' },
  { id: 'salon-curls-mint', name: 'Mint curls', slot: 'hat', shop: 'salon-boutique', price: 1500, model: 'salon-curls', color: '#3cf0b4' },
  { id: 'salon-glitter', name: 'Glitter cheeks', slot: 'face', shop: 'salon-boutique', price: 500, color: '#ffd23d' },
  { id: 'salon-freckles', name: 'Freckles', slot: 'face', shop: 'salon-boutique', price: 400, color: '#a8693f' },
  { id: 'salon-star-paint', name: 'Star face paint', slot: 'face', shop: 'salon-boutique', price: 600, color: '#ff5c8a' },
  { id: 'salon-heart-blush', name: 'Heart blush', slot: 'face', shop: 'salon-boutique', price: 600, color: '#ff4f7b' },
  { id: 'salon-rainbow-paint', name: 'Rainbow face paint', slot: 'face', shop: 'salon-boutique', price: 800, color: '#ff5c5c' },
  { id: 'salon-lashes', name: 'Fancy lashes', slot: 'face', shop: 'salon-boutique', price: 700, color: '#1b1622' },
  // Event prizes (only won in events, see events.js)
  { id: 'event-goat-horns', name: 'Goat horns', slot: 'hat', event: true, color: '#efe6d2' },
  { id: 'event-robot-visor', name: 'Robot visor', slot: 'face', event: true, model: 'pixel-shades', color: '#1a7fa8' },
  { id: 'event-brain-hat', name: 'Big Brain hat', slot: 'hat', event: true, model: 'top-hat', color: '#ff7ad8' },
  { id: 'event-retro-shades', name: 'Retro arcade shades', slot: 'face', event: true, model: 'star-glasses', color: '#3cf0b4' },
  { id: 'event-racing-cape', name: 'Racing cape', slot: 'back', event: true, model: 'cape', color: '#1b1622' },
  { id: 'event-marathon-medal', name: 'Marathon medal', slot: 'neck', event: true, model: 'chain', color: '#c0c8d8' },
  { id: 'event-ticket-pack', name: 'Ticket backpack', slot: 'back', event: true, model: 'backpack', color: '#ff5c8a' },
  { id: 'event-weekend-sneakers', name: 'Weekend sneakers', slot: 'feet', event: true, model: 'sneakers', color: '#ffd23d' },
  ...Object.entries({
    newyear: ["New Year's", '#ffd23d'], winter: ['Snowflake', '#bfe9ff'], lunar: ['Lunar', '#e8402f'], valentine: ['Sweetheart', '#ff7ad8'],
    stpatrick: ['Lucky', '#3cbf3c'], spring: ['Spring', '#c8a0ff'], july4: ['Firework', '#3d6bff'], halloween: ['Spooky', '#ff7a1a'], fall: ['Harvest', '#c8501a'],
  }).map(([h, [name, color]]) => ({ id: `event-crown-${h}`, name: `${name} crown`, slot: 'hat', event: true, model: 'crown', color })),
  // Special
  { id: 'golden-glow', name: 'Golden glow (any body)', slot: 'body', shop: 'prize-booth', aura: 20, color: '#ffcc33' },
];

export const SETS = [
  { id: 'knight', name: 'Knight set', items: ['knight-helmet', 'knight-armor', 'knight-boots', 'knight-shield'], discount: 0.2 },
];

export const itemById = (id) => ITEMS.find((i) => i.id === id);
export const setById = (id) => SETS.find((s) => s.id === id);

export function nyMonth(date = new Date()) {
  return Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'numeric' }).format(date));
}

// holiday = the id of the holiday theme on right now (or null).
export const onSale = (item, date = new Date(), holiday = null) => {
  if (item.event) return false;
  if (item.holiday) return item.holiday === holiday;
  return !item.months || item.months.includes(nyMonth(date));
};

// Can this kid get this item right now? Returns { ok, reason?, cost }.
export function checkBuy(item, { tickets = 0, aura = 0, inventory = [] }, date = new Date(), holiday = null) {
  if (!item) return { ok: false, reason: 'That item does not exist' };
  if (inventory.includes(item.id)) return { ok: false, reason: 'You already have it' };
  if (!onSale(item, date, holiday)) return { ok: false, reason: item.event ? 'Only won in events' : item.holiday ? 'Only during the holiday' : 'Not in the shop right now' };
  if (item.aura != null) {
    return aura >= item.aura ? { ok: true, cost: 0 } : { ok: false, reason: `Unlocks at Aura Level ${item.aura}` };
  }
  return tickets >= item.price ? { ok: true, cost: item.price } : { ok: false, reason: `Needs ${(item.price - tickets).toLocaleString('en-US')} more tickets` };
}

// Bundle price for the pieces of a set the kid doesn't own yet.
export function setPrice(set, inventory = []) {
  const missing = set.items.map(itemById).filter((i) => i && !inventory.includes(i.id));
  const full = missing.reduce((sum, i) => sum + (i.price || 0), 0);
  return { missing, cost: Math.round(full * (1 - set.discount)) };
}

// Sets that this inventory completes (for trophies).
export const completedSets = (inventory) => SETS.filter((s) => s.items.every((id) => inventory.includes(id)));
