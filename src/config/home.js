// Home Shop catalog: furniture, room looks, outside styles, and floor upgrades.
// Shared with Cloud Functions (copied by `npm run sync`), so no imports here.
//
// Price 0 = everyone owns it. Furniture can be bought more than once (each
// purchase is one more piece). Everything else is bought once.

// Furniture. size = [width, depth] in floor tiles.
export const FURNITURE = [
  { id: 'bed', name: 'Comfy Bed', price: 80, size: [2, 2] },
  { id: 'rug', name: 'Round Rug', price: 25, size: [2, 2], flat: true },
  { id: 'couch', name: 'Couch', price: 60, size: [2, 1] },
  { id: 'armchair', name: 'Armchair', price: 40, size: [1, 1] },
  { id: 'beanbag', name: 'Nugget Beanbag', price: 30, size: [1, 1] },
  { id: 'table', name: 'Table', price: 40, size: [1, 1] },
  { id: 'chair', name: 'Chair', price: 20, size: [1, 1] },
  { id: 'desk', name: 'Desk', price: 50, size: [2, 1] },
  { id: 'lamp', name: 'Table Lamp', price: 25, size: [1, 1] },
  { id: 'floor-lamp', name: 'Floor Lamp', price: 30, size: [1, 1] },
  { id: 'lava-lamp', name: 'Aura Lava Lamp', price: 45, size: [1, 1] },
  { id: 'plant', name: 'Little Plant', price: 20, size: [1, 1] },
  { id: 'big-plant', name: 'Big Plant', price: 35, size: [1, 1] },
  { id: 'bookshelf', name: 'Bookshelf', price: 50, size: [2, 1] },
  { id: 'dresser', name: 'Dresser', price: 45, size: [2, 1] },
  { id: 'toy-chest', name: 'Toy Chest', price: 35, size: [1, 1] },
  { id: 'tv', name: 'Big TV', price: 80, size: [2, 1] },
  { id: 'arcade', name: 'Arcade Cabinet', price: 150, size: [1, 1] },
  { id: 'fish-tank', name: 'Fish Tank', price: 90, size: [2, 1] },
  { id: 'fireplace', name: 'Fireplace', price: 120, size: [2, 1] },
  { id: 'piano', name: 'Piano', price: 140, size: [2, 1] },
  { id: 'fridge', name: 'Fanum Snack Fridge', price: 70, size: [1, 1] },
  { id: 'throne', name: 'Sigma Throne', price: 150, size: [1, 1] },
  { id: 'mirror', name: 'Rizz Mirror', price: 60, size: [1, 1] },
  { id: 'disco', name: 'Disco Ball', price: 90, size: [1, 1] },
  { id: 'nugget-statue', name: 'Golden Nugget Statue', price: 200, size: [1, 1] },
  { id: 'pizza-rug', name: 'Pizza Rug', price: 40, size: [2, 2], flat: true },
  { id: 'gaming-chair', name: 'Gaming Chair', price: 75, size: [1, 1] },
];

// Every kid starts with these pieces for free.
export const STARTER_FURNITURE = { bed: 1, rug: 1 };

// Room looks (one choice per floor).
export const WALLPAPERS = [
  { id: 'plain', name: 'Plain', price: 0, colors: ['#fff3dd', '#f3e2c0'] },
  { id: 'stripes', name: 'Stripes', price: 30, colors: ['#bfe6ff', '#8fd0ff'] },
  { id: 'polka', name: 'Polka Dots', price: 30, colors: ['#ffd6e8', '#ff8fbf'] },
  { id: 'stars', name: 'Stars', price: 40, colors: ['#2a1a5e', '#ffdd55'] },
  { id: 'bricks', name: 'Bricks', price: 40, colors: ['#c8553d', '#efe0d0'] },
  { id: 'candy', name: 'Candy Stripe', price: 50, colors: ['#ffffff', '#ff5c8a'] },
  { id: 'space', name: 'Outer Space', price: 60, colors: ['#0b0626', '#7a5cff'] },
];

export const FLOORS = [
  { id: 'wood', name: 'Wood', price: 0, colors: ['#c98d55', '#b07642'] },
  { id: 'carpet', name: 'Carpet', price: 30, colors: ['#7a5cff', '#6b4fe6'] },
  { id: 'tiles', name: 'Tiles', price: 30, colors: ['#ffffff', '#d8e6f0'] },
  { id: 'checker', name: 'Checkerboard', price: 40, colors: ['#1b0b3a', '#ffffff'] },
  { id: 'grass', name: 'Indoor Grass', price: 40, colors: ['#6cc24a', '#5aae3a'] },
  { id: 'clouds', name: 'Clouds', price: 60, colors: ['#bfe6ff', '#ffffff'] },
];

// Outside: layout (shape), roof, outer wall, paint, door, yard extras.
export const LAYOUTS = [
  { id: 'craftsman', name: 'Craftsman', price: 0 },
  { id: 'contemporary', name: 'Contemporary', price: 150 },
  { id: 'victorian', name: 'Victorian', price: 200 },
  { id: 'fantasy', name: 'Fantasy', price: 250 },
  { id: 'log-cabin', name: 'Log Cabin', price: 150 },
  { id: 'castle', name: 'Castle', price: 300 },
  { id: 'treehouse', name: 'Treehouse', price: 250 },
  { id: 'beach-hut', name: 'Beach Hut', price: 150 },
  { id: 'igloo', name: 'Igloo', price: 200 },
];

export const ROOFS = [
  { id: 'gable', name: 'Classic', price: 0 },
  { id: 'flat', name: 'Flat Modern', price: 40 },
  { id: 'dome', name: 'Round Dome', price: 80 },
  { id: 'pizza', name: 'Pizza Slice', price: 120 },
  { id: 'mushroom', name: 'Mushroom Cap', price: 120 },
  { id: 'battlements', name: 'Castle Top', price: 150 },
];

// paint: true = the paint color covers the whole wall; otherwise it colors the trim.
export const WALLS = [
  { id: 'siding', name: 'Siding', price: 0, paint: true },
  { id: 'stucco', name: 'Stucco', price: 40, paint: true },
  { id: 'brick', name: 'Brick', price: 60 },
  { id: 'stone', name: 'Stone', price: 80 },
  { id: 'logs', name: 'Logs', price: 80 },
  { id: 'candy', name: 'Candy', price: 120 },
  { id: 'ice', name: 'Ice', price: 120 },
  { id: 'haunted', name: 'Haunted Boards', price: 150 },
];

export const PAINTS = [
  { id: 'cream', name: 'Cream', price: 0, color: '#fdf2dc' },
  { id: 'white', name: 'White', price: 40, color: '#ffffff' },
  { id: 'sky', name: 'Sky Blue', price: 40, color: '#8fd0ff' },
  { id: 'mint', name: 'Mint', price: 40, color: '#8ff0c8' },
  { id: 'pink', name: 'Bubblegum', price: 40, color: '#ff9fc6' },
  { id: 'lemon', name: 'Lemon', price: 40, color: '#ffe680' },
  { id: 'grape', name: 'Grape', price: 40, color: '#b48cff' },
  { id: 'tomato', name: 'Tomato', price: 40, color: '#ff7a5c' },
  { id: 'night', name: 'Midnight', price: 40, color: '#3a3360' },
];

export const DOORS = [
  { id: 'classic', name: 'Classic', price: 0 },
  { id: 'round', name: 'Round Hobbit', price: 30 },
  { id: 'double', name: 'Double', price: 50 },
  { id: 'barn', name: 'Barn', price: 50 },
  { id: 'gate', name: 'Castle Gate', price: 80 },
  { id: 'nugget', name: 'Giant Nugget', price: 80 },
];

// Yard extras: own each once, show as many as you like.
export const YARD = [
  { id: 'mailbox', name: 'Mailbox', price: 0 },
  { id: 'flowers', name: 'Flower Beds', price: 20 },
  { id: 'fence', name: 'Picket Fence', price: 40 },
  { id: 'flag', name: 'Flag', price: 30 },
  { id: 'yard-lamp', name: 'Lamp Post', price: 30 },
  { id: 'gnome', name: 'Nugget Gnome', price: 60 },
];

// Bigger houses. Floor 3 needs floor 2 first.
export const UPGRADES = [
  { id: 'floors-2', name: '2 Floors', price: 500, aura: 2 },
  { id: 'floors-3', name: '3 Floors', price: 1000, aura: 4, needs: 'floors-2' },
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
  return { ...h, rooms, yard: h.yard || [] };
}

// How many floors a kid has bought.
export const floorsOwned = (inventory = []) =>
  (inventory.includes(homeKey('upgrade', 'floors-3')) ? 3 : inventory.includes(homeKey('upgrade', 'floors-2')) ? 2 : 1);

// Does the kid own this (non-furniture) thing? Price-0 items are free for all.
export const ownsHome = (item, inventory = []) => !!item && (item.price === 0 || inventory.includes(item.key));

export const piecesOwned = (furniture = {}, id) => (furniture[id] || 0) + (STARTER_FURNITURE[id] || 0);

// Can the kid buy it? wallet: { tickets, aura, inventory, furniture }.
export function checkHomeBuy(item, { tickets = 0, aura = 0, inventory = [], furniture = {} }) {
  if (!item) return { ok: false, reason: 'That item does not exist' };
  if (item.cat === 'furniture') {
    if (piecesOwned(furniture, item.id) >= MAX_PIECES) return { ok: false, reason: `You have ${MAX_PIECES} already` };
  } else if (ownsHome(item, inventory)) {
    return { ok: false, reason: 'You already have it' };
  }
  if (item.needs && !inventory.includes(homeKey(item.cat, item.needs))) return { ok: false, reason: 'Get 2 Floors first' };
  if (item.aura && aura < item.aura) return { ok: false, reason: `Unlocks at Aura Level ${item.aura}` };
  if (tickets < item.price) return { ok: false, reason: `Needs ${item.price - tickets} more tickets` };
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
