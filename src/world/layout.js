// The world map: a circle with the plaza in the middle and four rings.
//   Ring 1: shops   Rings 2 and 3: games (fixed slots)   Ring 4: houses
// Ring roads run between the rings, and 4 straight paths (north, east,
// south, west) run from the plaza to the edge. Every game has a fixed spot,
// so buildings never move when new games arrive.
import { GAMES } from '../config/games.js';
import { SHOPS } from '../config/shops.js';

export const PLAZA = { r: 8 };
export const SHOP_RING = 17;
// Two games rings. Slots number clockwise: inner ring first, then outer.
export const GAME_RINGS = [{ r: 33, perQuarter: 4 }, { r: 49, perQuarter: 5 }];
export const GAME_SLOTS = GAME_RINGS.reduce((n, g) => n + g.perQuarter * 4, 0);
export const HOUSE_RING = 65;
export const WORLD_RADIUS = 71;
export const PATH_WIDTH = 3;
export const ROADS = [
  { r: 25, width: 3.2 },
  { r: 41, width: 3.2 },
  { r: 57, width: 3.2 },
];
export const HOUSES_PER_QUADRANT = 10;
export const MAX_LOTS = HOUSES_PER_QUADRANT * 4;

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

export function shopSpots() {
  const angles = ringAngles(SHOPS.length);
  return SHOPS.map((shop, i) => place(SHOP_RING, angles[i], { id: shop.id, kind: 'shop', shop, r: 3.4 }));
}

// Slot number -> position on one of the games rings.
export function slotSpot(slot) {
  let s = slot;
  for (const ring of GAME_RINGS) {
    const n = ring.perQuarter * 4;
    if (s < n) return place(ring.r, ringAngles(n)[s], { slot, kind: 'game', r: 3.2 });
    s -= n;
  }
  return null;
}

// Every game slot: games in their slots, and empty "Future game" lots.
export function gameSpots() {
  const bySlot = new Map(GAMES.filter((g) => g.onRing !== false && Number.isInteger(g.slot)).map((g) => [g.slot, g]));
  return Array.from({ length: GAME_SLOTS }, (_, slot) => {
    const game = bySlot.get(slot) || null;
    return { ...slotSpot(slot), id: game ? game.id : `future-${slot}`, game };
  });
}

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
