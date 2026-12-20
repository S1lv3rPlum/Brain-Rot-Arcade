// Mech Mayhem: the parts you build a mech from, upgrades, and paint.
// Buy parts with coins you earn in battle; upgrade each part up to level 5.

export const LEGS = {
  walker: { name: 'Walker Legs', emoji: '🦿', cost: 0, speed: 7, armor: 20, about: 'Good all-around legs' },
  treads: { name: 'Tank Treads', emoji: '🛞', cost: 300, speed: 5.5, armor: 70, about: 'Slow but super tough' },
  hover: { name: 'Hover Jets', emoji: '🛸', cost: 400, speed: 9.5, armor: 0, about: 'Zoom around fast' },
  spider: { name: 'Spider Legs', emoji: '🕷️', cost: 500, speed: 8, armor: 35, about: 'Quick and sturdy' },
};
export const BODIES = {
  scout: { name: 'Scout Body', emoji: '🔹', cost: 150, hp: 120, slow: 0, about: 'Light and nimble' },
  brawler: { name: 'Brawler Body', emoji: '🔶', cost: 0, hp: 180, slow: 0, about: 'Medium armor' },
  titan: { name: 'Titan Body', emoji: '🟥', cost: 450, hp: 270, slow: 0.12, about: 'Huge health, a bit slower' },
};
// cd: seconds between shots. range in meters.
export const WEAPONS = {
  blaster: { name: 'Blaster', emoji: '🔫', cost: 0, kind: 'bolt', dmg: 7, cd: 0.16, range: 24, speed: 45, about: 'Rapid-fire zaps' },
  rockets: { name: 'Rocket Barrage', emoji: '🚀', cost: 0, kind: 'rocket', dmg: 12, cd: 1.6, range: 26, speed: 26, shots: 4, splash: 2.2, about: '4 rockets that go boom' },
  laser: { name: 'Laser Beam', emoji: '🔦', cost: 350, kind: 'beam', dmg: 34, cd: 0, range: 18, about: 'Hold to melt robots' },
  plasma: { name: 'Plasma Cannon', emoji: '🟣', cost: 450, kind: 'plasma', dmg: 45, cd: 1.1, range: 28, speed: 22, splash: 3.2, about: 'Big slow blob, big boom' },
  homing: { name: 'Homing Missiles', emoji: '🎯', cost: 550, kind: 'homing', dmg: 20, cd: 1.5, range: 34, speed: 20, shots: 2, splash: 1.8, about: 'They chase the robots' },
};
export const GADGETS = {
  shield: { name: 'Energy Shield', emoji: '🛡️', cost: 0, cd: 12, time: 4, about: 'Blocks all damage for a few seconds' },
  jets: { name: 'Jump Jets', emoji: '🔥', cost: 250, cd: 5, about: 'Leap over stuff and slam down' },
  repair: { name: 'Repair Drone', emoji: '🔧', cost: 400, cd: 15, heal: 0.4, about: 'Fixes 40% of your health' },
};
export const SLOTS = { legs: LEGS, body: BODIES, left: WEAPONS, right: WEAPONS, gadget: GADGETS };
export const PART_TYPES = { legs: LEGS, body: BODIES, weapon: WEAPONS, gadget: GADGETS };
export const typeOfSlot = (slot) => (slot === 'left' || slot === 'right' ? 'weapon' : slot);
export const MAX_LV = 5;
export const upgradeCost = (type, id, lv) => Math.round((80 + (PART_TYPES[type][id]?.cost || 120) * 0.4) * lv);

// ---------------- paint ----------------
export const COLORS = ['#3c7ae0', '#e8402f', '#3cbf6a', '#ffd23d', '#8a4fe0', '#ff7ad8', '#2a2433', '#f4f4f8', '#ff8a2a', '#5ac8c8'];
export const PATTERNS = {
  plain: { name: 'Plain', cost: 0 },
  stripes: { name: 'Racing Stripes', cost: 60 },
  camo: { name: 'Camo', cost: 80 },
  stars: { name: 'Stars', cost: 80 },
  flames: { name: 'Flames', cost: 120 },
  checks: { name: 'Checkers', cost: 100 },
};
export const DECALS = ['⚡', '🔥', '⭐', '🐉', '🦈', '🌈', '🍕', '🐐', '👾', '🌀', '💎', '🦖'];
export const MECH_NAMES = ['Iron Nugget', 'Sir Stomps-a-Lot', 'Big Chungus Bot', 'Thunder Toast', 'Captain Clank', 'Mega Mewer', 'Sigma Stomper', 'Bolt Buddy', 'Rizz Rocket', 'Turbo Taco', 'Ohio Defender', 'Skibidi Smasher', 'Gyro Gremlin', 'Laser Llama'];

export const DEFAULT_BUILD = {
  legs: 'walker', body: 'brawler', left: 'blaster', right: 'rockets', gadget: 'shield',
  paint: { main: COLORS[0], accent: COLORS[3], pattern: 'plain', decal: '⚡', name: MECH_NAMES[0] },
};

// ---------------- saving ----------------
const valid = (type, id) => !!PART_TYPES[type]?.[id];
export const ownsPart = (save, type, id) => PART_TYPES[type]?.[id]?.cost === 0 || (save.owned || []).includes(`${type}:${id}`);
export const ownsPattern = (save, id) => PATTERNS[id]?.cost === 0 || (save.owned || []).includes(`pattern:${id}`);

export function garageFromSave(save = {}) {
  const owned = (save.owned || []).filter((k) => { const [t, id] = String(k).split(':'); return t === 'pattern' ? !!PATTERNS[id] : valid(t, id); });
  const s = { owned };
  const b = save.build || {};
  const pick = (slot) => (ownsPart(s, typeOfSlot(slot), b[slot]) ? b[slot] : DEFAULT_BUILD[slot]);
  const p = b.paint || {};
  const levels = {};
  for (const [k, v] of Object.entries(save.levels || {})) { const [t, id] = k.split(':'); if (valid(t, id)) levels[k] = Math.max(1, Math.min(MAX_LV, Math.floor(v) || 1)); }
  return {
    coins: Math.max(0, Math.floor(save.coins || 0)), best: Math.max(0, Math.floor(save.best || 0)), owned, levels,
    build: {
      legs: pick('legs'), body: pick('body'), left: pick('left'), right: pick('right'), gadget: pick('gadget'),
      paint: {
        main: COLORS.includes(p.main) ? p.main : DEFAULT_BUILD.paint.main,
        accent: COLORS.includes(p.accent) ? p.accent : DEFAULT_BUILD.paint.accent,
        pattern: ownsPattern(s, p.pattern) ? p.pattern : 'plain',
        decal: DECALS.includes(p.decal) ? p.decal : DEFAULT_BUILD.paint.decal,
        name: MECH_NAMES.includes(p.name) ? p.name : DEFAULT_BUILD.paint.name,
      },
    },
  };
}
export const garageToSave = (gs) => ({ coins: gs.coins, best: gs.best, owned: gs.owned, levels: gs.levels, build: gs.build });

export const levelOf = (gs, type, id) => gs.levels[`${type}:${id}`] || 1;
export function buyPart(gs, type, id) {
  const P = PART_TYPES[type]?.[id];
  if (!P || ownsPart(gs, type, id) || gs.coins < P.cost) return false;
  gs.coins -= P.cost; gs.owned = [...gs.owned, `${type}:${id}`];
  return true;
}
export function upgradePart(gs, type, id) {
  if (!ownsPart(gs, type, id)) return false;
  const lv = levelOf(gs, type, id);
  if (lv >= MAX_LV) return false;
  const c = upgradeCost(type, id, lv);
  if (gs.coins < c) return false;
  gs.coins -= c; gs.levels = { ...gs.levels, [`${type}:${id}`]: lv + 1 };
  return true;
}
export function equip(gs, slot, id) {
  const type = typeOfSlot(slot);
  if (!SLOTS[slot]?.[id] || !ownsPart(gs, type, id)) return false;
  gs.build = { ...gs.build, [slot]: id };
  return true;
}
export function buyPattern(gs, id) {
  if (!PATTERNS[id]) return false;
  if (!ownsPattern(gs, id)) { if (gs.coins < PATTERNS[id].cost) return false; gs.coins -= PATTERNS[id].cost; gs.owned = [...gs.owned, `pattern:${id}`]; }
  gs.build = { ...gs.build, paint: { ...gs.build.paint, pattern: id } };
  return true;
}
export function paint(gs, key, value) {
  const okv = { main: COLORS, accent: COLORS, decal: DECALS, name: MECH_NAMES }[key];
  if (!okv?.includes(value)) return false;
  gs.build = { ...gs.build, paint: { ...gs.build.paint, [key]: value } };
  return true;
}

// What a build can do, with its upgrade levels
export function statsOf(build, levels = {}) {
  const lv = (type, id) => levels[`${type}:${id}`] || 1;
  const L = LEGS[build.legs]; const B = BODIES[build.body]; const G = GADGETS[build.gadget];
  const wpn = (id) => { const W = WEAPONS[id]; return { id, ...W, dmg: W.dmg * (1 + 0.2 * (lv('weapon', id) - 1)) }; };
  return {
    speed: L.speed * (1 + 0.06 * (lv('legs', build.legs) - 1)) * (1 - B.slow),
    hp: Math.round((B.hp + L.armor) * (1 + 0.15 * (lv('body', build.body) - 1))),
    left: wpn(build.left), right: wpn(build.right),
    gadget: { id: build.gadget, ...G, cd: G.cd * (1 - 0.1 * (lv('gadget', build.gadget) - 1)) },
    hover: build.legs === 'hover',
  };
}
