// TEMPORARY layout until Renee's map arrives: the plaza in the middle and
// every visible building in a ring around it. When the map is ready, replace
// BUILDING_SPOTS with real positions and add paths, the Neighborhood, etc.
import { GAMES } from '../config/games.js';

export const WORLD_RADIUS = 34;
export const RING_RADIUS = 20;
export const PLAZA = { x: 0, z: 0, r: 6 };

export function getBuildings() {
  const visible = GAMES.filter((g) => g.status !== 'hidden');
  return visible.map((g, i) => {
    const a = (i / visible.length) * Math.PI * 2;
    return { game: g, x: Math.sin(a) * RING_RADIUS, z: -Math.cos(a) * RING_RADIUS, rot: -a, r: 3.2 };
  });
}

// Spawn on the plaza, facing the first building.
export const SPAWN = { x: 0, z: 3, rot: Math.PI };
