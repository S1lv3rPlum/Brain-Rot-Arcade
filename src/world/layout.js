// The world map: a circle with the plaza in the middle.
//   Ring 1: shops
//   Game rings: cut into 6 pie slices, one per decade (1970s ... 2020s).
//     The inner game ring has one headline game per decade (under a big
//     decade arch); the rest of that decade fills the two outer rings.
//   Outer ring: houses
// Ring roads run between the rings, and 4 straight paths (north, east,
// south, west) run from the plaza to the edge.
import { GAMES } from '../config/games.js';
import { SHOPS } from '../config/shops.js';

export const PLAZA = { r: 8 };
export const SHOP_RING = 17;
export const HEADLINE_RING = 33;
export const GAME_RINGS = [{ r: 49 }, { r: 65 }];
export const HOUSE_RING = 81;
export const WORLD_RADIUS = 87;
export const PATH_WIDTH = 3;
export const ROADS = [
  { r: 25, width: 3.2 },
  { r: 41, width: 3.2 },
  { r: 57, width: 3.2 },
  { r: 73, width: 3.2 },
];
export const HOUSES_PER_QUADRANT = 12;
export const MAX_LOTS = HOUSES_PER_QUADRANT * 4;
export const LOT_GAP = 10.5; // space between game lots along a ring

// Decades, clockwise. 2020s sits right in front of where kids spawn.
export const DECADES = [
  { id: 1970, name: '1970s', color: '#ff9f43', ground: '#e8a050', headline: 'sus-invaders' },
  { id: 1980, name: '1980s', color: '#ff4fd8', ground: '#6a3a9a', headline: 'fanum-tax' },
  { id: 1990, name: '1990s', color: '#3cf0e0', ground: '#3aa0a0', headline: 'nugget-kart' },
  { id: 2000, name: '2000s', color: '#c9c4d6', ground: '#8a90a8', headline: 'garden-rot' },
  { id: 2010, name: '2010s', color: '#ffb3d9', ground: '#9fd8b0', headline: 'flappy-nugget' },
  { id: 2020, name: '2020s', color: '#7a5cff', ground: '#5a7aff', headline: 'aura-army' },
];
export const decadeOf = (year) => DECADES.find((d) => year >= d.id && year < d.id + 10) || (year < 1970 ? DECADES[0] : DECADES[DECADES.length - 1]);
const ringGames = () => GAMES.filter((g) => g.onRing !== false);

// Spawn just south of the fountain, facing north.
export const SPAWN = { x: 0, z: 4.5, rot: Math.PI };
export const FOUNTAIN = { x: 0, z: 0, r: 2.3 };

const TAU = Math.PI * 2;
const at = (radius, angle) => ({ x: Math.sin(angle) * radius, z: -Math.cos(angle) * radius });

// Spread n items around a ring, a few per quarter, never on the 4 straight paths.
export function ringAngles(n) {
  const perQuarter = [0, 1, 2, 3].map((q) => Math.floor(n / 4) + (q < n % 4 ? 1 : 0));
  const angles = [];
  perQuarter.forEach((count, q) => {
    for (let j = 0; j < count; j++) angles.push((q + (j + 0.5) / count) * (TAU / 4));
  });
  return angles;
}

// rot turns each building so its door faces the plaza.
const place = (radius, angle, extra) => ({ ...at(radius, angle), angle, rot: -angle, ...extra });

// How wide each decade's slice is: by how many games it has, plus room to grow.
export function decadeSlices() {
  const counts = DECADES.map((d) => ringGames().filter((g) => decadeOf(g.year) === d).length);
  const weight = counts.map((c) => Math.max(c, 4) + 2);
  const total = weight.reduce((a, b) => a + b, 0);
  // the 2020s slice is centered on angle 0 (straight ahead from spawn)
  const last = DECADES.length - 1;
  let start = -((weight[last] / total) * TAU) / 2 - TAU * (1 - weight[last] / total);
  return DECADES.map((d, i) => {
    const width = (weight[i] / total) * TAU;
    const slice = { ...d, start, end: start + width, mid: start + width / 2, games: counts[i] };
    start += width;
    return slice;
  });
}

// Angles where lots can go on a ring within [a0, a1]: evenly spaced, kept
// off the 4 straight paths.
function lotAngles(r, a0, a1) {
  const gap = LOT_GAP / r;
  const clear = 4.2 / r; // keep this far (in angle) from a straight path
  const out = [];
  for (let a = a0 + gap / 2; a <= a1 - gap / 2 + 1e-9; a += gap) {
    const norm = ((a % (TAU / 4)) + TAU / 4) % (TAU / 4);
    if (norm < clear || TAU / 4 - norm < clear) continue;
    out.push(a);
  }
  return out;
}

export function shopSpots() {
  const angles = ringAngles(SHOPS.length);
  return SHOPS.map((shop, i) => place(SHOP_RING, angles[i], { id: shop.id, kind: 'shop', shop, r: 3.4 }));
}

// Every game spot. Headline games sit on the inner ring in the middle of
// their decade; the rest fill the decade's slice on the outer game rings
// (oldest first). Leftover lots are empty "Future game" lots.
export function gameSpots() {
  const spots = [];
  for (const sl of decadeSlices()) {
    const games = ringGames().filter((g) => decadeOf(g.year).id === sl.id).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
    const head = games.find((g) => g.id === sl.headline) || games[0] || null;
    // the headline spot is nudged off a straight path if it lands on one
    let mid = sl.mid;
    const norm = ((mid % (TAU / 4)) + TAU / 4) % (TAU / 4);
    if (norm < 0.12) mid += 0.12 - norm; else if (TAU / 4 - norm < 0.12) mid -= 0.12 - (TAU / 4 - norm);
    spots.push(place(HEADLINE_RING, mid, { kind: 'game', r: 3.2, decade: sl.id, headline: true, id: head ? head.id : `future-${sl.id}-h`, game: head }));
    const rest = games.filter((g) => g !== head);
    const lots = GAME_RINGS.flatMap((ring) => lotAngles(ring.r, sl.start, sl.end).map((a) => ({ r: ring.r, a })));
    lots.forEach((lot, i) => {
      const game = rest[i] || null;
      spots.push(place(lot.r, lot.a, { kind: 'game', r: 3.2, decade: sl.id, id: game ? game.id : `future-${sl.id}-${i}`, game }));
    });
    if (rest.length > lots.length) console.warn(`Not enough lots in the ${sl.name}`);
  }
  return spots;
}

// The big decade arch over the path into each slice, and where the bus drops you.
export function decadeArches() {
  return decadeSlices().map((sl) => {
    const head = gameSpots().find((s) => s.headline && s.decade === sl.id);
    return { ...place(27.5, head.angle, { kind: 'arch', r: 0.6 }), decade: sl, id: `arch-${sl.id}` };
  });
}

// Bus stop in the plaza: tap it to ride to any decade's arch.
export const BUS_STOP = { x: -4.2, z: 2.6 };
export const busDrop = (decadeId) => {
  const arch = decadeArches().find((a) => a.decade.id === decadeId);
  // just inside the arch, facing out toward the decade
  return { x: Math.sin(arch.angle) * 24, z: -Math.cos(arch.angle) * 24, rot: Math.PI - arch.angle };
};

// Lot number -> position. Lots fill clockwise, a quarter at a time.
export function lotSpot(lot) {
  const q = Math.floor(lot / HOUSES_PER_QUADRANT) % 4;
  const j = lot % HOUSES_PER_QUADRANT;
  const angle = (q + (j + 0.5) / HOUSES_PER_QUADRANT) * (TAU / 4);
  return place(HOUSE_RING, angle, { kind: 'house', lot, r: 2.4 });
}

// players: [{ id, nickname, lot? }]. Players without a lot get the next free ones.
export function houseSpots(players) {
  const taken = new Set(players.filter((p) => Number.isInteger(p.lot)).map((p) => p.lot));
  let next = 0;
  const spots = [];
  for (const p of [...players].sort((a, b) => (a.lot ?? 1e9) - (b.lot ?? 1e9) || a.id.localeCompare(b.id))) {
    let lot = p.lot;
    if (!Number.isInteger(lot)) {
      while (taken.has(next)) next++;
      lot = next;
      taken.add(lot);
    }
    if (lot >= MAX_LOTS) continue;
    spots.push({ ...lotSpot(lot), id: `house-${p.id}`, owner: p });
  }
  return spots;
}

// ---------- Event Stage ----------
// The stage is a half-circle platform (radius 3.2, 0.8 high) on the plaza side
// of the Event Stage spot. Kids can walk onto it.
export const STAGE_RADIUS = 3.1;
export const STAGE_HEIGHT = 0.8;
export const stageSpot = () => shopSpots().find((s) => s.shop.id === 'event-stage');

export function onStage(x, z, stage = stageSpot()) {
  const dx = x - stage.x;
  const dz = z - stage.z;
  // How far toward the plaza (the stage's front) this point is.
  const front = dx * Math.sin(stage.rot) + dz * Math.cos(stage.rot);
  return Math.hypot(dx, dz) < STAGE_RADIUS && front > -0.2;
}

// Teleporters: one on each straight path (north, east, south, west) in the
// outer game ring. Stand on one, pick "other side" or "back to spawn",
// wait for it to charge, then zap. Each kid's teleporter rests a minute after.
// just outside the outer game lots, before the road to the houses
export const TELE_RING = GAME_RINGS[GAME_RINGS.length - 1].r + 5;
export const TELE_CHARGE = 3; // seconds
export const TELE_COOLDOWN = 60; // seconds
const TELE_NAMES = ['North', 'East', 'South', 'West'];
export const TELEPORTERS = TELE_NAMES.map((name, i) => {
  const angle = (i * Math.PI) / 2;
  return { id: `tele-${name.toLowerCase()}`, kind: 'tele', name, angle, x: Math.sin(angle) * TELE_RING, z: -Math.cos(angle) * TELE_RING, rot: -angle, r: 0.05, state: 'open' };
});
// Where you land: just inside the other pad (so you aren't standing on it),
// facing back toward the middle. Or the spawn point.
export function teleDrop(pad, where) {
  if (where === 'spawn') return { x: SPAWN.x, z: SPAWN.z, rot: SPAWN.rot };
  const a = pad.angle + Math.PI;
  const r = TELE_RING - 3.2;
  return { x: Math.sin(a) * r, z: -Math.cos(a) * r, rot: -a };
}
export const oppositePad = (pad) => TELEPORTERS[(TELEPORTERS.indexOf(pad) + 2) % 4];

// Places to sit in the plaza: the fountain's edge, and four benches.
export const PLAZA_BENCHES = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].map((a, i) => {
  const r = 7.2;
  // the bench faces the fountain
  return { id: `bench-${i}`, x: Math.sin(a) * r, z: -Math.cos(a) * r, rot: -a };
});
export function plazaSeats() {
  const seats = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8; // not on the paths
    seats.push({ id: `fountain-${i}`, x: FOUNTAIN.x + Math.sin(a) * 1.95, z: FOUNTAIN.z - Math.cos(a) * 1.95, rot: Math.PI - a, h: 0.78 });
  }
  for (const b of PLAZA_BENCHES) {
    for (const dx of [-0.45, 0.45]) {
      seats.push({ id: `${b.id}-${dx > 0 ? 'r' : 'l'}`, x: b.x + Math.cos(b.rot) * dx, z: b.z - Math.sin(b.rot) * dx, rot: b.rot, h: 0.4 });
    }
  }
  return seats;
}
// Seats on ornaments in a house's yard, in world coordinates.
// spot: the house's {x, z, rot}; seatsFor(id) gives the piece's seats.
export function yardSeats(spot, lawn, seatsFor, centerOf, ownerId) {
  const out = [];
  const c = Math.cos(spot.rot); const s = Math.sin(spot.rot);
  (lawn || []).forEach((p, k) => {
    const [px, pz] = centerOf(p);
    const pr = (p.r || 0) * (Math.PI / 2);
    const pc = Math.cos(pr); const ps = Math.sin(pr);
    (seatsFor(p.id) || []).forEach((st, j) => {
      // piece -> house: rotate by the piece's turn
      const hx = px + st.x * pc + st.z * ps;
      const hz = pz - st.x * ps + st.z * pc;
      out.push({
        id: `yard-${ownerId}-${k}-${j}`, x: spot.x + hx * c + hz * s, z: spot.z - hx * s + hz * c,
        rot: spot.rot + pr + (st.rot || 0), h: st.h, swing: !!st.swing,
      });
    });
  });
  return out;
}
