// Home Shop catalog: furniture, room looks, outside styles, and floor upgrades.
// Shared with Cloud Functions (copied by `npm run sync`), so no imports here.
//
// Price 0 = everyone owns it. Furniture can be bought more than once (each
// purchase is one more piece). Everything else is bought once.

// Furniture. size = [width, depth] in floor tiles.
export const FURNITURE = [
  { id: 'bed', name: 'Comfy Bed', price: 800, size: [2, 2] },
  { id: 'rug', name: 'Round Rug', price: 250, size: [2, 2], flat: true },
  { id: 'couch', name: 'Couch', price: 600, size: [2, 1] },
  { id: 'armchair', name: 'Armchair', price: 400, size: [1, 1] },
  { id: 'beanbag', name: 'Nugget Beanbag', price: 300, size: [1, 1] },
  { id: 'table', name: 'Table', price: 400, size: [1, 1] },
  { id: 'chair', name: 'Chair', price: 200, size: [1, 1] },
  { id: 'desk', name: 'Desk', price: 500, size: [2, 1] },
  { id: 'lamp', name: 'Table Lamp', price: 250, size: [1, 1] },
  { id: 'floor-lamp', name: 'Floor Lamp', price: 300, size: [1, 1] },
  { id: 'lava-lamp', name: 'Aura Lava Lamp', price: 450, size: [1, 1] },
  { id: 'plant', name: 'Little Plant', price: 200, size: [1, 1] },
  { id: 'big-plant', name: 'Big Plant', price: 350, size: [1, 1] },
  { id: 'bookshelf', name: 'Bookshelf', price: 500, size: [2, 1] },
  { id: 'dresser', name: 'Dresser', price: 450, size: [2, 1] },
  { id: 'toy-chest', name: 'Toy Chest', price: 350, size: [1, 1] },
  { id: 'tv', name: 'Big TV', price: 800, size: [2, 1] },
  { id: 'arcade', name: 'Arcade Cabinet', price: 1500, size: [1, 1] },
  { id: 'fish-tank', name: 'Fish Tank', price: 900, size: [2, 1] },
  { id: 'fireplace', name: 'Fireplace', price: 1200, size: [2, 1] },
  { id: 'piano', name: 'Piano', price: 1400, size: [2, 1] },
  { id: 'fridge', name: 'Fanum Snack Fridge', price: 700, size: [1, 1] },
  { id: 'throne', name: 'Sigma Throne', price: 1500, size: [1, 1] },
  { id: 'mirror', name: 'Rizz Mirror', price: 600, size: [1, 1] },
  { id: 'disco', name: 'Disco Ball', price: 900, size: [1, 1] },
  { id: 'nugget-statue', name: 'Golden Nugget Statue', price: 20000, size: [1, 1] },
  { id: 'pizza-rug', name: 'Pizza Rug', price: 400, size: [2, 2], flat: true },
  { id: 'gaming-chair', name: 'Gaming Chair', price: 750, size: [1, 1] },
];

// Every kid starts with these pieces for free.
export const STARTER_FURNITURE = { bed: 1, rug: 1 };

// Room looks (one choice per floor).
export const WALLPAPERS = [
  { id: 'plain', name: 'Plain', price: 0, colors: ['#fff3dd', '#f3e2c0'] },
  { id: 'stripes', name: 'Stripes', price: 300, colors: ['#bfe6ff', '#8fd0ff'] },
  { id: 'polka', name: 'Polka Dots', price: 300, colors: ['#ffd6e8', '#ff8fbf'] },
  { id: 'stars', name: 'Stars', price: 400, colors: ['#2a1a5e', '#ffdd55'] },
  { id: 'bricks', name: 'Bricks', price: 400, colors: ['#c8553d', '#efe0d0'] },
  { id: 'candy', name: 'Candy Stripe', price: 500, colors: ['#ffffff', '#ff5c8a'] },
  { id: 'space', name: 'Outer Space', price: 600, colors: ['#0b0626', '#7a5cff'] },
];

export const FLOORS = [
  { id: 'wood', name: 'Wood', price: 0, colors: ['#c98d55', '#b07642'] },
  { id: 'carpet', name: 'Carpet', price: 300, colors: ['#7a5cff', '#6b4fe6'] },
  { id: 'tiles', name: 'Tiles', price: 300, colors: ['#ffffff', '#d8e6f0'] },
  { id: 'checker', name: 'Checkerboard', price: 400, colors: ['#1b0b3a', '#ffffff'] },
  { id: 'grass', name: 'Indoor Grass', price: 400, colors: ['#6cc24a', '#5aae3a'] },
  { id: 'clouds', name: 'Clouds', price: 600, colors: ['#bfe6ff', '#ffffff'] },
];

// Outside: layout (shape), roof, outer wall, paint, door, yard extras.
export const LAYOUTS = [
  { id: 'craftsman', name: 'Craftsman', price: 0 },
  { id: 'contemporary', name: 'Contemporary', price: 1500 },
  { id: 'victorian', name: 'Victorian', price: 20000 },
  { id: 'fantasy', name: 'Fantasy', price: 25000 },
  { id: 'log-cabin', name: 'Log Cabin', price: 1500 },
  { id: 'castle', name: 'Castle', price: 30000 },
  { id: 'treehouse', name: 'Treehouse', price: 25000 },
  { id: 'beach-hut', name: 'Beach Hut', price: 1500 },
  { id: 'igloo', name: 'Igloo', price: 20000 },
];

export const ROOFS = [
  { id: 'gable', name: 'Classic', price: 0 },
  { id: 'flat', name: 'Flat Modern', price: 400 },
  { id: 'dome', name: 'Round Dome', price: 800 },
  { id: 'pizza', name: 'Pizza Slice', price: 1200 },
  { id: 'mushroom', name: 'Mushroom Cap', price: 1200 },
  { id: 'battlements', name: 'Castle Top', price: 1500 },
];

// paint: true = the paint color covers the whole wall; otherwise it colors the trim.
export const WALLS = [
  { id: 'siding', name: 'Siding', price: 0, paint: true },
  { id: 'stucco', name: 'Stucco', price: 400, paint: true },
  { id: 'brick', name: 'Brick', price: 600 },
  { id: 'stone', name: 'Stone', price: 800 },
  { id: 'logs', name: 'Logs', price: 800 },
  { id: 'candy', name: 'Candy', price: 1200 },
  { id: 'ice', name: 'Ice', price: 1200 },
  { id: 'haunted', name: 'Haunted Boards', price: 1500 },
];

export const PAINTS = [
  { id: 'cream', name: 'Cream', price: 0, color: '#fdf2dc' },
  { id: 'white', name: 'White', price: 400, color: '#ffffff' },
  { id: 'sky', name: 'Sky Blue', price: 400, color: '#8fd0ff' },
  { id: 'mint', name: 'Mint', price: 400, color: '#8ff0c8' },
  { id: 'pink', name: 'Bubblegum', price: 400, color: '#ff9fc6' },
  { id: 'lemon', name: 'Lemon', price: 400, color: '#ffe680' },
  { id: 'grape', name: 'Grape', price: 400, color: '#b48cff' },
  { id: 'tomato', name: 'Tomato', price: 400, color: '#ff7a5c' },
  { id: 'night', name: 'Midnight', price: 400, color: '#3a3360' },
];

export const DOORS = [
  { id: 'classic', name: 'Classic', price: 0 },
  { id: 'round', name: 'Round Hobbit', price: 300 },
  { id: 'double', name: 'Double', price: 500 },
  { id: 'barn', name: 'Barn', price: 500 },
  { id: 'gate', name: 'Castle Gate', price: 800 },
  { id: 'nugget', name: 'Giant Nugget', price: 800 },
];

// Yard extras: own each once, show as many as you like.
export const YARD = [
  { id: 'mailbox', name: 'Mailbox', price: 0 },
  { id: 'flowers', name: 'Flower Beds', price: 200 },
  { id: 'fence', name: 'Picket Fence', price: 400 },
  { id: 'flag', name: 'Flag', price: 300 },
  { id: 'yard-lamp', name: 'Lamp Post', price: 300 },
  { id: 'gnome', name: 'Nugget Gnome', price: 600 },
];

// Lawn ornaments: buy as many as you like (up to MAX_LAWN of each) and place
// them on the yard grid in front of your house. size = [tiles wide, deep].
export const LAWN = [
  // gnomes!
  { id: 'gnome-classic', name: 'Garden Gnome', price: 300, size: [1, 1], group: 'Gnomes' },
  { id: 'gnome-fishing', name: 'Fishing Gnome', price: 500, size: [1, 1], group: 'Gnomes' },
  { id: 'gnome-sleepy', name: 'Sleepy Gnome', price: 500, size: [1, 1], group: 'Gnomes' },
  { id: 'gnome-mushroom', name: 'Mushroom Gnome', price: 600, size: [1, 1], group: 'Gnomes' },
  { id: 'gnome-rocker', name: 'Rocker Gnome', price: 700, size: [1, 1], group: 'Gnomes' },
  { id: 'gnome-skater', name: 'Skater Gnome', price: 700, size: [1, 1], group: 'Gnomes' },
  { id: 'gnome-wizard', name: 'Wizard Gnome', price: 800, size: [1, 1], group: 'Gnomes' },
  { id: 'gnome-wheelbarrow', name: 'Wheelbarrow Gnome', price: 900, size: [2, 1], group: 'Gnomes' },
  { id: 'gnome-gold', name: 'Golden Gnome', price: 5000, size: [1, 1], aura: 3, group: 'Gnomes' },
  // hangout stuff
  { id: 'lawn-chair', name: 'Lawn Chair', price: 300, size: [1, 1], group: 'Hangout' },
  { id: 'adirondack', name: 'Big Comfy Chair', price: 500, size: [1, 1], group: 'Hangout' },
  { id: 'bench', name: 'Garden Bench', price: 600, size: [2, 1], group: 'Hangout' },
  { id: 'fire-pit', name: 'Fire Pit', price: 700, size: [1, 1], group: 'Hangout' },
  { id: 'grill', name: 'Grill', price: 800, size: [1, 1], group: 'Hangout' },
  { id: 'picnic-table', name: 'Picnic Table', price: 900, size: [2, 1], group: 'Hangout' },
  { id: 'umbrella-table', name: 'Umbrella Table', price: 1000, size: [1, 1], group: 'Hangout' },
  { id: 'kiddie-pool', name: 'Kiddie Pool', price: 1200, size: [2, 2], group: 'Hangout' },
  { id: 'hammock', name: 'Hammock', price: 1200, size: [2, 1], group: 'Hangout' },
  { id: 'swing-set', name: 'Swing Set', price: 1500, size: [2, 1], group: 'Hangout' },
  // classic lawn stuff
  { id: 'flamingo', name: 'Pink Flamingo', price: 200, size: [1, 1], group: 'Classic' },
  { id: 'bird-bath', name: 'Bird Bath', price: 400, size: [1, 1], group: 'Classic' },
  { id: 'big-mushroom', name: 'Giant Mushroom', price: 400, size: [1, 1], group: 'Classic' },
];
export const MAX_LAWN = 10; // most of one ornament a kid can own
// Where you can sit on an ornament (piece coordinates, facing +z).
// h: seat height. rot: which way you face. swing: you swing back and forth.
export const LAWN_SEATS = {
  'lawn-chair': [{ x: 0, z: 0.02, h: 0.3 }],
  adirondack: [{ x: 0, z: 0.05, h: 0.28 }],
  bench: [{ x: -0.4, z: 0, h: 0.33 }, { x: 0.4, z: 0, h: 0.33 }],
  'swing-set': [{ x: -0.4, z: 0, h: 0.4, swing: true }, { x: 0.4, z: 0, h: 0.4, swing: true }],
  'picnic-table': [{ x: -0.4, z: -0.45, h: 0.3 }, { x: 0.4, z: -0.45, h: 0.3 }, { x: -0.4, z: 0.45, h: 0.3, rot: Math.PI }, { x: 0.4, z: 0.45, h: 0.3, rot: Math.PI }],
  hammock: [{ x: 0, z: 0, h: 0.48 }],
  'fire-pit': [],
};

// The yard grid in front of the house (house coordinates, door faces +z).
// Tile (i, j): x = YARD_X0 + i, z = YARD_Z0 + j. The middle column is the
// path to the door.
export const YARD_W = 9;
export const YARD_D = 4;
export const YARD_X0 = -4;
export const YARD_Z0 = 2.2;
export const YARD_PATH = 4;
// Old yard extras sit on some tiles.
const EXTRA_TILES = { mailbox: [[5, 0]], gnome: [[3, 0]], fence: [[2, 1], [3, 1], [5, 1], [6, 1]] };

export function lawnFootprint(piece) {
  const f = LAWN.find((x) => x.id === piece.id);
  if (!f) return [];
  const [w, d] = piece.r % 2 ? [f.size[1], f.size[0]] : f.size;
  const tiles = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) tiles.push([piece.x + i, piece.z + j]);
  return tiles;
}
// Where a piece's center is, in house coordinates.
export function lawnCenter(piece) {
  const t = lawnFootprint(piece);
  const cx = t.reduce((s, [i]) => s + i, 0) / t.length;
  const cz = t.reduce((s, [, j]) => s + j, 0) / t.length;
  return [YARD_X0 + cx, YARD_Z0 + cz];
}
export function yardBlocked(house, skipIndex = -1) {
  const blocked = new Set();
  for (let j = 0; j < YARD_D; j++) blocked.add(`${YARD_PATH},${j}`);
  for (const y of [...(house.yard || []), 'mailbox']) for (const [i, j] of EXTRA_TILES[y] || []) blocked.add(`${i},${j}`);
  (house.lawn || []).forEach((p, k) => { if (k !== skipIndex) for (const [i, j] of lawnFootprint(p)) blocked.add(`${i},${j}`); });
  return blocked;
}
export function canPlaceLawn(house, piece, skipIndex = -1) {
  const tiles = lawnFootprint(piece);
  if (!tiles.length) return false;
  const blocked = yardBlocked(house, skipIndex);
  return tiles.every(([i, j]) => i >= 0 && j >= 0 && i < YARD_W && j < YARD_D && !blocked.has(`${i},${j}`));
}
export const lawnOwned = (lawn = {}, id) => lawn[id] || 0;
export const lawnPlaced = (house, id) => (house.lawn || []).filter((p) => p.id === id).length;

// The yard statue: pick a kind, then anyone (you or visitors) can put
// tickets in. Each level makes it bigger and fancier: stone, bronze, silver,
// gold, and finally a glowing rainbow statue.
export const STATUE_KINDS = [
  { id: 'gnome', name: 'Giant Gnome', emoji: '🧙', blurb: 'Grows into a huge golden gnome king' },
  { id: 'totem', name: 'Totem Pole', emoji: '🗿', blurb: 'Stacks a new silly face every 2 levels' },
  { id: 'nugget', name: 'Nugget Statue', emoji: '🍗', blurb: 'Gets shades, a crown, then a cape' },
  { id: 'fountain', name: 'Fountain', emoji: '⛲', blurb: 'Adds tiers and a bigger splash' },
];
export const STATUE_LEVELS = [0, 300, 800, 1500, 2500, 4000, 6000, 9000, 13000, 18000, 25000];
export const STATUE_MAX = STATUE_LEVELS.length - 1;
export const STATUE_GIFTS = [50, 200, 1000];
export function statueLevel(tickets = 0) {
  let l = 0;
  while (l < STATUE_MAX && tickets >= STATUE_LEVELS[l + 1]) l++;
  return l;
}
export const statueKind = (id) => STATUE_KINDS.find((k) => k.id === id) || null;
// a gift can't go past the top level
export const statueRoom = (tickets = 0) => Math.max(0, STATUE_LEVELS[STATUE_MAX] - tickets);

// Bigger houses. Floor 3 needs floor 2 first.
export const UPGRADES = [
  { id: 'floors-2', name: '2 Floors', price: 50000, aura: 2 },
  { id: 'floors-3', name: '3 Floors', price: 100000, aura: 4, needs: 'floors-2' },
];

// Every category, for the shop and for lookups. `field` is where the
// choice lives on the house.
export const HOME_CATEGORIES = [
  { id: 'furniture', name: 'Furniture', items: FURNITURE },
  { id: 'wallpaper', name: 'Wallpaper', items: WALLPAPERS, field: 'wallpaper', room: true },
  { id: 'floor', name: 'Floors', items: FLOORS, field: 'floor', room: true },
  { id: 'layout', name: 'House Style', items: LAYOUTS, field: 'layout' },
  { id: 'roof', name: 'Roof', items: ROOFS, field: 'roof' },
  { id: 'wall', name: 'Outer Walls', items: WALLS, field: 'wall' },
  { id: 'paint', name: 'Paint', items: PAINTS, field: 'paint' },
  { id: 'door', name: 'Door', items: DOORS, field: 'door' },
  { id: 'yard', name: 'Yard', items: YARD, field: 'yard' },
  { id: 'lawn', name: 'Lawn Ornaments', items: LAWN },
  { id: 'upgrade', name: 'Upgrades', items: UPGRADES },
];

// Item ids are unique within a category; keys are "category:id".
export const homeKey = (cat, id) => `${cat}:${id}`;
export function homeItem(key) {
  const [cat, id] = String(key).split(':');
  const c = HOME_CATEGORIES.find((x) => x.id === cat);
  const item = c?.items.find((i) => i.id === id);
  return item ? { ...item, cat, key: homeKey(cat, id) } : null;
}

export const ROOM_TILES = 8; // rooms are 8 x 8 tiles
export const MAX_PIECES = 20; // most of one furniture piece a kid can own

export const DEFAULT_ROOM = {
  wallpaper: 'plain',
  floor: 'wood',
  items: [{ id: 'bed', x: 0, z: 0, r: 0 }, { id: 'rug', x: 3, z: 4, r: 0 }],
};
export const emptyRoom = () => ({ wallpaper: 'plain', floor: 'wood', items: [] });

export const DEFAULT_HOUSE = {
  layout: 'craftsman', roof: 'gable', wall: 'siding', paint: 'cream', door: 'classic',
  yard: ['mailbox'], floors: 1, rooms: [DEFAULT_ROOM],
};

// A kid's house with every missing part filled in.
export function fullHouse(house) {
  const h = { ...DEFAULT_HOUSE, ...(house || {}) };
  const rooms = [...(h.rooms || [])];
  for (let i = 0; i < 3; i++) rooms[i] = rooms[i] ? { ...emptyRoom(), ...rooms[i] } : (i === 0 ? DEFAULT_ROOM : emptyRoom());
  return { ...h, rooms, yard: h.yard || [], lawn: (h.lawn || []).filter((p) => LAWN.some((x) => x.id === p.id)) };
}

// How many floors a kid has bought.
export const floorsOwned = (inventory = []) =>
  (inventory.includes(homeKey('upgrade', 'floors-3')) ? 3 : inventory.includes(homeKey('upgrade', 'floors-2')) ? 2 : 1);

// Does the kid own this (non-furniture) thing? Price-0 items are free for all.
export const ownsHome = (item, inventory = []) => !!item && (item.price === 0 || inventory.includes(item.key));

export const piecesOwned = (furniture = {}, id) => (furniture[id] || 0) + (STARTER_FURNITURE[id] || 0);

// Can the kid buy it? wallet: { tickets, aura, inventory, furniture }.
export function checkHomeBuy(item, { tickets = 0, aura = 0, inventory = [], furniture = {}, lawn = {} }) {
  if (!item) return { ok: false, reason: 'That item does not exist' };
  if (item.cat === 'furniture') {
    if (piecesOwned(furniture, item.id) >= MAX_PIECES) return { ok: false, reason: `You have ${MAX_PIECES} already` };
  } else if (item.cat === 'lawn') {
    if (lawnOwned(lawn, item.id) >= MAX_LAWN) return { ok: false, reason: `You have ${MAX_LAWN} already` };
  } else if (ownsHome(item, inventory)) {
    return { ok: false, reason: 'You already have it' };
  }
  if (item.needs && !inventory.includes(homeKey(item.cat, item.needs))) return { ok: false, reason: 'Get 2 Floors first' };
  if (item.aura && aura < item.aura) return { ok: false, reason: `Unlocks at Aura Level ${item.aura}` };
  if (tickets < item.price) return { ok: false, reason: `Needs ${(item.price - tickets).toLocaleString('en-US')} more tickets` };
  return { ok: true, cost: item.price };
}

// Tiles a placed piece covers (r = quarter turns).
export function footprint(piece) {
  const f = FURNITURE.find((x) => x.id === piece.id);
  if (!f) return [];
  const [w, d] = piece.r % 2 ? [f.size[1], f.size[0]] : f.size;
  const tiles = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) tiles.push([piece.x + i, piece.z + j]);
  return tiles;
}

// Can this piece go here? Flat pieces (rugs) can sit under other things.
export function canPlace(room, piece, skipIndex = -1) {
  const f = FURNITURE.find((x) => x.id === piece.id);
  if (!f) return false;
  const tiles = footprint(piece);
  if (tiles.some(([x, z]) => x < 0 || z < 0 || x >= ROOM_TILES || z >= ROOM_TILES)) return false;
  if (f.flat) return true;
  return !(room.items || []).some((other, i) => {
    if (i === skipIndex) return false;
    if (FURNITURE.find((x) => x.id === other.id)?.flat) return false;
    const taken = footprint(other);
    return tiles.some(([x, z]) => taken.some(([a, b]) => a === x && b === z));
  });
}

// How many of each piece are placed across all floors.
export function placedCounts(house) {
  const counts = {};
  for (const room of house.rooms || []) for (const p of room.items || []) counts[p.id] = (counts[p.id] || 0) + 1;
  return counts;
}
