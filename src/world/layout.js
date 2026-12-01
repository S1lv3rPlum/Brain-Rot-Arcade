// The world map: a circle with the plaza in the middle and three rings.
//   Ring 1: shops   Ring 2: games (era order, clockwise)   Ring 3: houses
// Ring roads run between the rings, and 4 straight paths (north, east,
// south, west) run from the plaza to the edge. Every game has a fixed spot,
// so buildings never move when new games arrive.
import { GAMES } from '../config/games.js';
import { SHOPS } from '../config/shops.js';

export const PLAZA = { r: 8 };
export const SHOP_RING = 17;
export const GAME_RING = 33;
export const HOUSE_RING = 50;
export const WORLD_RADIUS = 56;
export const PATH_WIDTH = 3;
export const ROADS = [
  { r: 25, width: 3.2 },
  { r: 41.5, width: 3.2 },
];
export const HOUSES_PER_QUADRANT = 8;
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

export function gameSpots() {
  const ordered = GAMES.filter((g) => g.onRing !== false).sort((a, b) => a.year - b.year);
  const angles = ringAngles(ordered.length);
  return ordered.map((game, i) => place(GAME_RING, angles[i], { id: game.id, kind: 'game', game, r: 3.2 }));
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
