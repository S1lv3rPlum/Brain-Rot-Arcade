// Kitty Dollhouse: the house, the girl, the cats, wishes, the Sneaky Kitty,
// hearts, and adopting. Pure data and rules; the screen draws it.
import { decorFromSave, decorToSave, catSpots, CAT_ACC } from './decor.js';
export const W = 480;
export const H = 800;
export const ELEV_X = 240;
export const ELEV_W = 56;
export const FLOOR_Y = [760, 570, 380, 190]; // where feet stand on each floor
export const ROOM_H = 170;
export const WALK = 150;
export const ELEV_SPEED = 230;

export const ROOMS = {
  kitchen: { name: 'Kitchen', emoji: '🧁', floor: 0, x0: 20, x1: 212, wall: '#ffe3ec', floorC: '#f6c8a0' },
  garage: { name: 'Garage', emoji: '🚗', floor: 0, x0: 268, x1: 460, wall: '#dfe7ef', floorC: '#a9b4c0' },
  craft: { name: 'Craft Room', emoji: '✂️', floor: 1, x0: 20, x1: 212, wall: '#fff3c4', floorC: '#e8c48a' },
  music: { name: 'Music Room', emoji: '🎵', floor: 1, x0: 268, x1: 460, wall: '#e6dcff', floorC: '#b99ae8' },
  spa: { name: 'Spa', emoji: '🛁', floor: 2, x0: 20, x1: 212, wall: '#d9f6f4', floorC: '#ffffff' },
  bedroom: { name: 'Bedroom', emoji: '🛏️', floor: 2, x0: 268, x1: 460, wall: '#ffd9ef', floorC: '#c98fb5' },
  garden: { name: 'Rooftop Garden', emoji: '🌸', floor: 3, x0: 20, x1: 460, wall: '#bfeaff', floorC: '#7ccf4a' },
};
export const roomAt = (floor, x) => Object.entries(ROOMS).find(([, r]) => r.floor === floor && x >= r.x0 && x <= r.x1)?.[0] || null;
export const roomMid = (id) => { const r = ROOMS[id]; return id === 'garden' ? 130 : (r.x0 + r.x1) / 2; };

// What cats can wish for, and which room makes it happen. ready: built so far.
export const WISHES = {
  hungry: { emoji: '🍪', room: 'kitchen', say: 'is hungry for a treat!', ready: true },
  bath: { emoji: '🛁', room: 'spa', say: 'wants a bubble bath!', ready: true },
  sleepy: { emoji: '😴', room: 'bedroom', say: 'is sleepy!', ready: true },
  music: { emoji: '🎵', room: 'music', say: 'wants to hear a song!', ready: true },
  craft: { emoji: '🎨', room: 'craft', say: 'wants to make something!', ready: true },
  garden: { emoji: '🌸', room: 'garden', say: 'wants to play outside!', ready: true },
  ride: { emoji: '🚗', room: 'garage', say: 'wants to go for a drive!', ready: true },
};

// Real cat looks, nothing borrowed. body, second color, pattern, eyes.
export const BREEDS = {
  tabby: { name: 'Tabby', body: '#c98a4a', alt: '#7a4a22', pattern: 'stripes', eyes: '#3cbf6a', cost: 0 },
  calico: { name: 'Calico', body: '#fff6ea', alt: '#e8893a', alt2: '#3a2a24', pattern: 'patches', eyes: '#e8b830', cost: 0 },
  tuxedo: { name: 'Tuxedo', body: '#2a2433', alt: '#ffffff', pattern: 'bib', eyes: '#e8d23a', cost: 12 },
  ginger: { name: 'Ginger', body: '#ff9a3c', alt: '#e0701e', pattern: 'stripes', eyes: '#3cbf6a', cost: 12 },
  siamese: { name: 'Siamese', body: '#f6ead8', alt: '#5a4032', pattern: 'points', eyes: '#3c9bff', cost: 18 },
  gray: { name: 'Gray Fluff', body: '#8e9aae', alt: '#6c7890', pattern: 'plain', eyes: '#e8b830', cost: 18 },
  black: { name: 'Midnight', body: '#2a2433', alt: '#2a2433', pattern: 'plain', eyes: '#ffd23d', cost: 24 },
  persian: { name: 'Persian', body: '#fffaf4', alt: '#f0e2d6', pattern: 'fluffy', eyes: '#3c9bff', cost: 24 },
  sphynx: { name: 'Sphynx', body: '#f2c0b0', alt: '#e0a090', pattern: 'wrinkles', eyes: '#3cbf6a', cost: 30 },
  bengal: { name: 'Bengal', body: '#e8b060', alt: '#6a3a18', pattern: 'spots', eyes: '#3cbf6a', cost: 30 },
  mainecoon: { name: 'Maine Coon', body: '#8a6040', alt: '#4a3020', pattern: 'fluffy', eyes: '#e8b830', cost: 40, tufts: true },
  snow: { name: 'Snowball', body: '#ffffff', alt: '#e8eef8', pattern: 'plain', eyes: '#3c9bff', cost: 40 },
};
export const NAMES = ['Biscuit', 'Mochi', 'Pickles', 'Noodle', 'Peanut', 'Pudding', 'Waffles', 'Sprinkles', 'Bean', 'Muffin', 'Taco', 'Nugget', 'Pebbles', 'Cocoa', 'Button', 'Marshmallow', 'Jellybean', 'Pumpkin', 'Clover', 'Daisy', 'Ziggy', 'Bubbles', 'Toast', 'Honey'];
export const MAX_CATS = 12;
export const MAX_HEARTS = 9999;

// The Sneaky Kitty's hiding spots: room, x, and how she peeks out.
export const SNEAKY_SPOTS = [
  ['kitchen', 50, 'cupboard'], ['kitchen', 180, 'pot'], ['garage', 300, 'box'], ['garage', 440, 'tire'],
  ['craft', 60, 'basket'], ['craft', 190, 'easel'], ['music', 300, 'drum'], ['music', 440, 'speaker'],
  ['spa', 50, 'tub'], ['spa', 190, 'towels'], ['bedroom', 300, 'pillow'], ['bedroom', 440, 'closet'],
  ['garden', 60, 'bush'], ['garden', 400, 'flowerpot'], ['garden', 320, 'watering can'],
];

// ---------------- saving ----------------
export function fromSave(save, rnd = Math.random) {
  const cats = (save?.cats || [{ b: 'tabby', n: 'Biscuit' }, { b: 'calico', n: 'Mochi' }])
    .filter((c) => BREEDS[c.b]).slice(0, MAX_CATS)
    .map((c, i) => { const cat = makeCat(i, c.b, c.n, rnd); if (CAT_ACC[c.a]) cat.acc = c.a; return cat; });
  return {
    rnd, t: 0, hearts: Math.min(MAX_HEARTS, Math.max(0, save?.hearts || 0)), earned: 0, found: save?.found || 0, seenHelp: !!save?.help,
    girl: { floor: 0, x: 130, y: FLOOR_Y[0], path: [], facing: 1, riding: false },
    elev: { y: FLOOR_Y[0], target: null },
    cats, nextId: cats.length,
    nextWish: 4, sneaky: pickSneaky(rnd), floaters: [], dirty: false,
    decor: decorFromSave(save),
  };
}
export const toSave = (m) => ({
  hearts: m.hearts, cats: m.cats.map((c) => ({ b: c.breed, n: c.name, ...(c.acc && c.acc !== 'none' ? { a: c.acc } : {}) })), found: m.found, help: !!m.seenHelp,
  decor: decorToSave(m.decor),
});

function makeCat(id, breed, name, rnd) {
  const rooms = Object.keys(ROOMS);
  const room = rooms[Math.floor(rnd() * rooms.length)];
  const r = ROOMS[room];
  const x = r.x0 + 30 + rnd() * (r.x1 - r.x0 - 60);
  return { id, breed, name, room, x, tx: x, wish: null, wishT: 0, happy: 0, petT: 0, idle: rnd() * 4, poof: 0, acc: 'none', use: null };
}
function pickSneaky(rnd, not) {
  let s;
  do { s = SNEAKY_SPOTS[Math.floor(rnd() * SNEAKY_SPOTS.length)]; } while (not && s[0] === not);
  return { room: s[0], x: s[1], spot: s[2], found: 0 };
}

// ---------------- the girl walks and rides ----------------
export function goTo(m, floor, x) {
  const gl = m.girl;
  const path = [];
  // already in the elevator: just ride on to the new floor (even if it's the one she started from)
  if (gl.riding) path.push({ ride: floor }, { walk: x, floor });
  else if (floor !== gl.floor) path.push({ walk: ELEV_X, floor: gl.floor }, { ride: floor }, { walk: x, floor });
  else path.push({ walk: x, floor });
  gl.path = path;
}
export const goToRoom = (m, id, x) => goTo(m, ROOMS[id].floor, x ?? roomMid(id));
export const arrived = (m) => m.girl.path.length === 0;
export const girlRoom = (m) => roomAt(m.girl.floor, m.girl.x);

function moveGirl(m, dt, ev) {
  const gl = m.girl; const el = m.elev;
  const leg = gl.path[0];
  if (!leg) { gl.walking = false; return; }
  if (leg.walk != null) {
    // only walk when standing on a floor; if she's somehow between floors, finish the ride first
    if (Math.abs(gl.y - FLOOR_Y[gl.floor]) > 1) {
      if (gl.riding) { gl.path.unshift({ ride: leg.floor }); return; }
      gl.y = FLOOR_Y[gl.floor];
    }
    if (leg.floor !== gl.floor) { gl.path.unshift({ walk: ELEV_X, floor: gl.floor }, { ride: leg.floor }); return; }
    const d = leg.walk - gl.x;
    gl.walking = Math.abs(d) > 1;
    if (Math.abs(d) <= WALK * dt) { gl.x = leg.walk; gl.path.shift(); } else { gl.x += Math.sign(d) * WALK * dt; gl.facing = Math.sign(d); }
    return;
  }
  // ride: call the elevator, step in, go, step out
  gl.walking = false;
  if (Math.abs(el.y - FLOOR_Y[gl.floor]) > 1 && !gl.riding) { el.target = gl.floor; return; }
  gl.riding = true;
  el.target = leg.ride;
  gl.y = el.y;
  if (Math.abs(el.y - FLOOR_Y[leg.ride]) <= 1) {
    gl.floor = leg.ride; gl.y = FLOOR_Y[leg.ride]; gl.riding = false; gl.path.shift(); ev.push('ding');
  }
}
function moveElevator(m, dt) {
  const el = m.elev;
  if (el.target == null) return;
  const to = FLOOR_Y[el.target];
  const d = to - el.y;
  if (Math.abs(d) <= ELEV_SPEED * dt) { el.y = to; el.target = null; } else el.y += Math.sign(d) * ELEV_SPEED * dt;
}

// ---------------- cats ----------------
export const readyWishes = () => Object.keys(WISHES).filter((k) => WISHES[k].ready);

function giveWish(m) {
  const free = m.cats.filter((c) => !c.wish && c.happy <= 0);
  const wishing = m.cats.filter((c) => c.wish).length;
  if (!free.length || wishing >= 2) return;
  const c = free[Math.floor(m.rnd() * free.length)];
  const list = readyWishes();
  c.wish = list[Math.floor(m.rnd() * list.length)];
  c.wishT = 0;
}

export function moveCatTo(c, room, x, rnd = Math.random) {
  const r = ROOMS[room];
  c.room = room;
  c.x = x ?? r.x0 + 30 + rnd() * (r.x1 - r.x0 - 60);
  c.tx = c.x;
  c.poof = 0.4;
  c.use = null;
}

function wanderCats(m, dt) {
  for (const c of m.cats) {
    c.happy = Math.max(0, c.happy - dt);
    c.petT = Math.max(0, c.petT - dt);
    c.poof = Math.max(0, c.poof - dt);
    if (c.wish) c.wishT += dt;
    c.idle -= dt;
    const r = ROOMS[c.room];
    if (c.use && Math.abs(c.tx - c.x) <= 1) c.use.t -= dt;
    if (c.use && c.use.t <= 0) c.use = null;
    if (c.idle <= 0) {
      c.idle = 3 + m.rnd() * 5;
      const spots = m.decor ? catSpots(m.decor, c.room) : [];
      const rooms = Object.keys(ROOMS);
      // cats love their beds and toys
      if (!c.wish && spots.length && m.rnd() < 0.5) {
        const sp = spots[Math.floor(m.rnd() * spots.length)];
        c.tx = sp.x; c.use = { kind: sp.use, t: sp.use === 'bed' ? 9 : 6 };
        c.idle = c.use.t + 1;
      } else if (!c.wish && m.rnd() < 0.18) {
        // now and then a cat moves to a room with cat stuff (or anywhere)
        const comfy = rooms.filter((id) => m.decor && catSpots(m.decor, id).length);
        const pool = comfy.length && m.rnd() < 0.6 ? comfy : rooms;
        moveCatTo(c, pool[Math.floor(m.rnd() * pool.length)], null, m.rnd);
      } else { c.use = null; c.tx = Math.max(r.x0 + 24, Math.min(r.x1 - 24, c.x + (m.rnd() - 0.5) * 120)); }
    }
    const d = c.tx - c.x;
    if (Math.abs(d) > 1) { c.x += Math.sign(d) * Math.min(Math.abs(d), 40 * dt); c.facing = Math.sign(d); }
  }
}

// ---------------- hearts ----------------
export function addHearts(m, n, x, y) {
  m.hearts = Math.min(MAX_HEARTS, m.hearts + n);
  m.earned += n;
  m.floaters.push({ x, y, text: `+${n} ❤️`, t: 1.2 });
  m.dirty = true;
}

// Tap a cat: with a wish, the girl heads to that room; without one, a pet.
export function petCat(m, c) {
  if (c.petT > 0) return false;
  c.petT = 8;
  c.happy = Math.max(c.happy, 2);
  addHearts(m, 1, c.x, FLOOR_Y[ROOMS[c.room].floor] - 50);
  return true;
}

// Wish granted: the cat is happy for a while and you get hearts.
export function grant(m, c) {
  if (!c.wish) return 0;
  const bonus = c.wishT < 20 ? 2 : 0;
  c.wish = null;
  c.happy = 25;
  const n = 3 + bonus;
  addHearts(m, n, c.x, FLOOR_Y[ROOMS[c.room].floor] - 60);
  return n;
}

export function findSneaky(m) {
  const s = m.sneaky;
  if (s.found > 0) return false;
  s.found = 2.5;
  m.found += 1;
  addHearts(m, 5, s.x, FLOOR_Y[ROOMS[s.room].floor] - 40);
  return true;
}

export const adoptCost = (m, breed) => BREEDS[breed].cost + m.cats.length * 2;
export function adopt(m, breed, name) {
  const cost = adoptCost(m, breed);
  if (!BREEDS[breed] || m.cats.length >= MAX_CATS || m.hearts < cost || !NAMES.includes(name)) return null;
  m.hearts -= cost;
  const c = makeCat(m.nextId++, breed, name, m.rnd);
  moveCatTo(c, girlRoom(m) || 'kitchen', null, m.rnd);
  m.cats.push(c);
  m.dirty = true;
  return c;
}

export function step(m, dt) {
  const ev = [];
  m.t += dt;
  moveGirl(m, dt, ev);
  moveElevator(m, dt);
  wanderCats(m, dt);
  m.nextWish -= dt;
  if (m.nextWish <= 0) { m.nextWish = 10 + m.rnd() * 10; giveWish(m); }
  if (m.sneaky.found > 0) {
    m.sneaky.found -= dt;
    if (m.sneaky.found <= 0) m.sneaky = pickSneaky(m.rnd, m.sneaky.room);
  }
  m.floaters = m.floaters.filter((f) => (f.t -= dt) > 0);
  return ev;
}
