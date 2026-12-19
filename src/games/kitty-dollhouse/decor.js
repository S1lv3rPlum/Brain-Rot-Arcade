// Kitty Dollhouse part 3: decorating rooms and dressing up, all bought with
// hearts. Buy something once, use it as much as you like.
import { ROOMS, FLOOR_Y, ROOM_H } from './house.js';

// ---------------- walls and floors ----------------
// pattern: plain | dots | stripes | hearts | stars | checks | flowers
export const WALLPAPERS = {
  pinkdots: { name: 'Pink Dots', base: '#ffe3ec', ink: '#ff9fc8', pattern: 'dots', cost: 6 },
  mint: { name: 'Mint Stripes', base: '#dff7ee', ink: '#9fe0c8', pattern: 'stripes', cost: 6 },
  sunny: { name: 'Sunny Yellow', base: '#fff3c4', ink: '#ffe08a', pattern: 'plain', cost: 5 },
  lilac: { name: 'Lilac Hearts', base: '#ece2ff', ink: '#c9a8ff', pattern: 'hearts', cost: 8 },
  sky: { name: 'Sky Stars', base: '#dcefff', ink: '#ffd23d', pattern: 'stars', cost: 8 },
  night: { name: 'Night Stars', base: '#3a2a6a', ink: '#ffe36b', pattern: 'stars', cost: 10 },
  peach: { name: 'Peach Checks', base: '#ffe6d2', ink: '#ffc8a0', pattern: 'checks', cost: 7 },
  garden: { name: 'Flower Garden', base: '#e8ffe0', ink: '#ff7ad8', pattern: 'flowers', cost: 10 },
  candy: { name: 'Candy Stripes', base: '#ffffff', ink: '#ff8ab0', pattern: 'stripes', cost: 7 },
  ocean: { name: 'Ocean Blue', base: '#bfe6ff', ink: '#8acaf0', pattern: 'dots', cost: 6 },
};
export const FLOORS = {
  wood: { name: 'Wood', color: '#c89060', line: '#a87040', cost: 5 },
  darkwood: { name: 'Dark Wood', color: '#8a5a3a', line: '#6a4028', cost: 6 },
  tiles: { name: 'White Tiles', color: '#f4f4f8', line: '#c8c8d8', cost: 5 },
  pinkcarpet: { name: 'Pink Carpet', color: '#ff9fc8', line: '#ff9fc8', cost: 6 },
  bluecarpet: { name: 'Blue Carpet', color: '#7ab8f0', line: '#7ab8f0', cost: 6 },
  checker: { name: 'Checkerboard', color: '#ffffff', line: '#2a2433', cost: 8 },
  grass: { name: 'Fake Grass', color: '#7ccf4a', line: '#5ab83a', cost: 7 },
  rainbow: { name: 'Rainbow', color: '#ffd23d', line: '#ff7ad8', cost: 12 },
};

// ---------------- things to put in rooms ----------------
// on: 'floor' (sits on the floor) or 'wall' (hangs anywhere on the wall). size in house pixels.
// cat: cats use it (bed = naps, toy = plays, perch = climbs up)
export const FURNITURE = {
  sofa: { name: 'Sofa', emoji: '🛋️', on: 'floor', size: 54, cost: 10 },
  chair: { name: 'Chair', emoji: '🪑', on: 'floor', size: 34, cost: 5 },
  plant: { name: 'Plant', emoji: '🪴', on: 'floor', size: 34, cost: 4 },
  lamp: { name: 'Lamp', emoji: '💡', on: 'wall', size: 26, cost: 4 },
  tv: { name: 'TV', emoji: '📺', on: 'floor', size: 40, cost: 12 },
  books: { name: 'Bookshelf', emoji: '📚', on: 'wall', size: 32, cost: 6 },
  clock: { name: 'Clock', emoji: '🕰️', on: 'wall', size: 28, cost: 6 },
  painting: { name: 'Painting', emoji: '🖼️', on: 'wall', size: 34, cost: 7 },
  rainbowsign: { name: 'Rainbow', emoji: '🌈', on: 'wall', size: 36, cost: 8 },
  balloons: { name: 'Balloons', emoji: '🎈', on: 'wall', size: 30, cost: 5 },
  disco: { name: 'Disco Ball', emoji: '🪩', on: 'wall', size: 30, cost: 12 },
  fishtank: { name: 'Fish Tank', emoji: '🐠', on: 'floor', size: 32, cost: 10 },
  piano: { name: 'Piano', emoji: '🎹', on: 'floor', size: 46, cost: 14 },
  cake: { name: 'Cake', emoji: '🎂', on: 'floor', size: 30, cost: 6 },
  unicorn: { name: 'Unicorn Toy', emoji: '🦄', on: 'floor', size: 34, cost: 9 },
  castle: { name: 'Toy Castle', emoji: '🏰', on: 'floor', size: 40, cost: 14 },
  flowers: { name: 'Flowers', emoji: '💐', on: 'floor', size: 28, cost: 4 },
  star: { name: 'Glow Star', emoji: '🌟', on: 'wall', size: 24, cost: 4 },
};
export const CAT_STUFF = {
  catbed: { name: 'Cat Bed', emoji: '🧺', on: 'floor', size: 34, cost: 6, cat: 'bed' },
  cushion: { name: 'Fluffy Cushion', emoji: '🟣', on: 'floor', size: 26, cost: 5, cat: 'bed', draw: 'cushion' },
  yarn: { name: 'Yarn Ball', emoji: '🧶', on: 'floor', size: 24, cost: 4, cat: 'toy' },
  mouse: { name: 'Toy Mouse', emoji: '🐭', on: 'floor', size: 22, cost: 4, cat: 'toy' },
  fish: { name: 'Fishy Toy', emoji: '🐟', on: 'floor', size: 24, cost: 5, cat: 'toy' },
  scratch: { name: 'Scratching Post', emoji: '🪵', on: 'floor', size: 36, cost: 8, cat: 'toy', draw: 'post' },
  cattree: { name: 'Cat Tree', emoji: '🌲', on: 'floor', size: 56, cost: 14, cat: 'perch', draw: 'tree' },
  bowl: { name: 'Food Bowl', emoji: '🥣', on: 'floor', size: 24, cost: 4, cat: 'toy' },
};
export const ITEMS = { ...FURNITURE, ...CAT_STUFF };
export const MAX_ITEMS = 8; // per room

// ---------------- dress up ----------------
export const HAIR = {
  ponytail: { name: 'Ponytail', cost: 0 },
  pigtails: { name: 'Pigtails', cost: 6 },
  bun: { name: 'Top Bun', cost: 6 },
  long: { name: 'Long Hair', cost: 8 },
  braids: { name: 'Braids', cost: 10 },
};
export const DRESSES = {
  teal: { name: 'Teal Star Dress', color: '#2ec4b6', trim: '#ffd23d', cost: 0 },
  pink: { name: 'Pink Party Dress', color: '#ff7ad8', trim: '#ffffff', cost: 6 },
  purple: { name: 'Purple Princess', color: '#8a4fe0', trim: '#ffd23d', cost: 8 },
  yellow: { name: 'Sunshine Dress', color: '#ffd23d', trim: '#ff8a2a', cost: 6 },
  red: { name: 'Red Polka Dots', color: '#e8402f', trim: '#ffffff', cost: 8, dots: true },
  blue: { name: 'Blue Overalls', color: '#3c7ae0', trim: '#ffe08a', cost: 7 },
  rainbow: { name: 'Rainbow Dress', color: '#ff9fc8', trim: '#7ab8f0', cost: 12, rainbow: true },
  catsuit: { name: 'Cat Onesie', color: '#c98a4a', trim: '#fff6ea', cost: 15, ears: true },
};
export const SHOES = {
  pink: { name: 'Pink Shoes', color: '#ff7ad8', cost: 0 },
  white: { name: 'White Sneakers', color: '#ffffff', cost: 4 },
  red: { name: 'Red Boots', color: '#e8402f', cost: 5 },
  gold: { name: 'Gold Slippers', color: '#ffd23d', cost: 8 },
};
export const GIRL_ACC = {
  star: { name: 'Star Clip', emoji: '⭐', cost: 0 },
  none: { name: 'Nothing', emoji: '🚫', cost: 0 },
  bow: { name: 'Big Bow', emoji: '🎀', cost: 5 },
  flower: { name: 'Flower', emoji: '🌸', cost: 5 },
  crown: { name: 'Crown', emoji: '👑', cost: 12 },
  glasses: { name: 'Glasses', emoji: '👓', cost: 6 },
  catears: { name: 'Cat Ears', emoji: '🐱', cost: 10 },
};
export const CAT_ACC = {
  none: { name: 'Nothing', emoji: '🚫', cost: 0 },
  pinkbow: { name: 'Pink Bow', emoji: '🎀', cost: 4, bow: '#ff7ad8' },
  bluebow: { name: 'Blue Bow', emoji: '💙', cost: 4, bow: '#3cb4ff' },
  bell: { name: 'Bell Collar', emoji: '🔔', cost: 5, collar: '#e8402f' },
  party: { name: 'Party Hat', emoji: '🥳', cost: 6, hat: 'party' },
  crown: { name: 'Tiny Crown', emoji: '👑', cost: 10, hat: 'crown' },
  beret: { name: 'Beret', emoji: '🎨', cost: 7, hat: 'beret' },
  flower: { name: 'Flower', emoji: '🌼', cost: 5, hat: 'flower' },
};
export const SHOPS = { wall: WALLPAPERS, floor: FLOORS, item: ITEMS, hair: HAIR, dress: DRESSES, shoes: SHOES, girlAcc: GIRL_ACC, catAcc: CAT_ACC };
export const DEFAULT_GIRL = { hair: 'ponytail', dress: 'teal', shoes: 'pink', acc: 'star' };

// ---------------- saving ----------------
const ok = (shop, id) => !!SHOPS[shop]?.[id];
export function decorFromSave(save) {
  const d = save?.decor || {};
  const rooms = {};
  for (const id of Object.keys(ROOMS)) {
    const r = d.rooms?.[id] || {};
    rooms[id] = {
      wall: ok('wall', r.wall) ? r.wall : null,
      floor: ok('floor', r.floor) ? r.floor : null,
      items: (Array.isArray(r.items) ? r.items : []).filter((it) => ITEMS[it?.k]).slice(0, MAX_ITEMS).map((it) => placeIn(id, it.k, it.x, it.y)),
    };
  }
  const owned = new Set((d.owned || []).filter((k) => { const [shop, id] = String(k).split(':'); return ok(shop, id); }));
  const g = d.girl || {};
  const girl = {
    hair: ok('hair', g.hair) && owns({ owned }, 'hair', g.hair) ? g.hair : DEFAULT_GIRL.hair,
    dress: ok('dress', g.dress) && owns({ owned }, 'dress', g.dress) ? g.dress : DEFAULT_GIRL.dress,
    shoes: ok('shoes', g.shoes) && owns({ owned }, 'shoes', g.shoes) ? g.shoes : DEFAULT_GIRL.shoes,
    acc: ok('girlAcc', g.acc) && owns({ owned }, 'girlAcc', g.acc) ? g.acc : DEFAULT_GIRL.acc,
  };
  return { rooms, owned, girl };
}
export const decorToSave = (d) => ({
  rooms: Object.fromEntries(Object.entries(d.rooms).map(([id, r]) => [id, { wall: r.wall, floor: r.floor, items: r.items.map((it) => ({ k: it.k, x: Math.round(it.x), y: Math.round(it.y) })) }])),
  owned: [...d.owned], girl: d.girl,
});

// ---------------- buying ----------------
export const owns = (d, shop, id) => SHOPS[shop]?.[id]?.cost === 0 || d.owned.has(`${shop}:${id}`);
// m: the house model (it has the hearts). Returns true if you have it now.
export function buy(m, d, shop, id) {
  const it = SHOPS[shop]?.[id];
  if (!it) return false;
  if (owns(d, shop, id)) return true;
  if (m.hearts < it.cost) return false;
  m.hearts -= it.cost;
  d.owned.add(`${shop}:${id}`);
  m.dirty = true;
  return true;
}

// ---------------- placing things ----------------
const top = (floor) => FLOOR_Y[floor] - ROOM_H;
// Keep a thing inside its room: floor things sit on the floor, wall things stay on the wall.
export function placeIn(roomId, k, x, y) {
  const r = ROOMS[roomId]; const it = ITEMS[k];
  const half = it.size / 2;
  const cx = Math.max(r.x0 + half, Math.min(r.x1 - half, Number.isFinite(x) ? x : (r.x0 + r.x1) / 2));
  const floorY = FLOOR_Y[r.floor] - 8;
  const cy = it.on === 'floor' ? floorY : Math.max(top(r.floor) + 40 + half, Math.min(floorY - 50, Number.isFinite(y) ? y : top(r.floor) + 70));
  return { k, x: cx, y: cy };
}
export function addItem(m, d, roomId, k) {
  const room = d.rooms[roomId];
  if (!room || !ITEMS[k] || room.items.length >= MAX_ITEMS) return null;
  if (!buy(m, d, 'item', k)) return null;
  // put it somewhere free-ish
  const r = ROOMS[roomId];
  const spots = [0.5, 0.3, 0.7, 0.15, 0.85, 0.4, 0.6, 0.25];
  const x = r.x0 + (r.x1 - r.x0) * spots[room.items.length % spots.length];
  const it = placeIn(roomId, k, x);
  room.items.push(it);
  m.dirty = true;
  return it;
}
export function moveItem(m, d, roomId, i, x, y) {
  const room = d.rooms[roomId];
  if (!room?.items[i]) return false;
  room.items[i] = placeIn(roomId, room.items[i].k, x, y);
  m.dirty = true;
  return true;
}
export function removeItem(m, d, roomId, i) {
  const room = d.rooms[roomId];
  if (!room?.items[i]) return false;
  room.items.splice(i, 1);
  m.dirty = true;
  return true;
}
export function setWall(m, d, roomId, id) {
  if (!d.rooms[roomId] || !buy(m, d, 'wall', id)) return false;
  d.rooms[roomId].wall = id; m.dirty = true; return true;
}
export function setFloor(m, d, roomId, id) {
  if (!d.rooms[roomId] || !buy(m, d, 'floor', id)) return false;
  d.rooms[roomId].floor = id; m.dirty = true; return true;
}
export function dressGirl(m, d, part, id) {
  const shop = { hair: 'hair', dress: 'dress', shoes: 'shoes', acc: 'girlAcc' }[part];
  if (!shop || !buy(m, d, shop, id)) return false;
  d.girl = { ...d.girl, [part]: id }; m.dirty = true; return true;
}
export function dressCat(m, d, cat, id) {
  if (!buy(m, d, 'catAcc', id)) return false;
  cat.acc = id; m.dirty = true; return true;
}

// The cat things in a room (for cats to nap on and play with)
export const catSpots = (d, roomId) => (d.rooms[roomId]?.items || []).filter((it) => CAT_STUFF[it.k]).map((it) => ({ ...it, use: CAT_STUFF[it.k].cat }));
