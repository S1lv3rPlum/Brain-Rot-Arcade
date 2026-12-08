// Holiday themes for the world. Shared with Cloud Functions (no imports).
// config.holiday: 'auto' (default: picks by date), 'off', or a holiday id.
// when: [[month, day], [month, day]] in New York time, inclusive. Earlier
// entries win when windows overlap.
export const HOLIDAYS = [
  {
    id: 'newyear', name: "New Year's", emoji: '🎆', when: [[12, 31], [1, 2]],
    sky: '#1b1446', fog: '#2a2060', weather: 'confetti', props: ['party-popper', 'balloon'], centerpiece: 'countdown', fireworks: true,
    find: { name: 'party poppers', prop: 'party-popper' }, trophy: { id: 'holiday-newyear', name: 'New Year Popper' },
  },
  {
    id: 'winter', name: 'Winter Holidays', emoji: '❄️', when: [[12, 1], [12, 30]],
    sky: '#cfe4f7', fog: '#e8f2fb', ground: '#f4f8ff', weather: 'snow', props: ['snowman', 'gingerbread', 'reindeer', 'candy-cane'], centerpiece: 'tree', roofLights: true,
    find: { name: 'gingerbread men', prop: 'gingerbread' }, trophy: { id: 'holiday-winter', name: 'Gingerbread Finder' },
  },
  {
    id: 'lunar', name: 'Lunar New Year', emoji: '🏮', when: [[1, 25], [2, 10]],
    sky: '#ffb08a', fog: '#ffd0b0', weather: 'petals-red', props: ['lantern', 'red-envelope'], centerpiece: 'dragon',
    find: { name: 'red envelopes', prop: 'red-envelope' }, trophy: { id: 'holiday-lunar', name: 'Lucky Envelope' },
  },
  {
    id: 'valentine', name: "Valentine's Day", emoji: '💖', when: [[2, 11], [2, 14]],
    sky: '#ffc8e0', fog: '#ffe0ee', weather: 'hearts', props: ['heart-balloon', 'heart'], centerpiece: 'big-heart',
    find: { name: 'love letters', prop: 'love-letter' }, trophy: { id: 'holiday-valentine', name: 'Sweet Heart' },
  },
  {
    id: 'stpatrick', name: "St. Patrick's Day", emoji: '🍀', when: [[3, 14], [3, 17]],
    sky: '#9be7a8', fog: '#c8f4d0', weather: 'clovers', props: ['clover', 'pot-of-gold'], centerpiece: 'rainbow',
    find: { name: 'pots of gold', prop: 'pot-of-gold' }, trophy: { id: 'holiday-stpatrick', name: 'Lucky Charm' },
  },
  {
    id: 'spring', name: 'Spring / Easter', emoji: '🐣', when: [[3, 25], [4, 20]],
    sky: '#bfe9ff', fog: '#e0f4ff', weather: 'petals', props: ['egg', 'bunny', 'flowers'], centerpiece: 'egg-tower',
    find: { name: 'golden eggs', prop: 'egg' }, trophy: { id: 'holiday-spring', name: 'Egg Hunter' },
  },
  {
    id: 'july4', name: '4th of July', emoji: '🎇', when: [[7, 1], [7, 5]],
    sky: '#2a2a6a', fog: '#3a3a80', weather: 'none', props: ['star', 'balloon'], centerpiece: 'stars', fireworks: true,
    find: { name: 'sparkler stars', prop: 'star' }, trophy: { id: 'holiday-july4', name: 'Star Spangled' },
  },
  {
    id: 'halloween', name: 'Halloween', emoji: '🎃', when: [[10, 15], [10, 31]],
    sky: '#5a3a7a', fog: '#4a2a5a', weather: 'bats', props: ['pumpkin', 'ghost', 'lantern-orange'], centerpiece: 'big-pumpkin', fogClose: true,
    find: { name: 'candy buckets', prop: 'candy-bucket' }, trophy: { id: 'holiday-halloween', name: 'Candy Collector' },
  },
  {
    id: 'fall', name: 'Fall / Thanksgiving', emoji: '🦃', when: [[11, 1], [11, 30]],
    sky: '#ffd8a0', fog: '#ffe6c0', ground: '#d8a050', weather: 'leaves', props: ['hay', 'turkey', 'pumpkin'], centerpiece: 'cornucopia',
    find: { name: 'turkeys', prop: 'turkey' }, trophy: { id: 'holiday-fall', name: 'Turkey Tracker' },
  },
];

export const holidayById = (id) => HOLIDAYS.find((h) => h.id === id) || null;
export const HUNT_COUNT = 5;
export const HUNT_REWARD = 500; // tickets for finding all 5

export function nyMonthDay(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'numeric', day: 'numeric', year: 'numeric' }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { m: get('month'), d: get('day'), y: get('year') };
}

const inWindow = ({ m, d }, [[m1, d1], [m2, d2]]) => {
  const v = m * 100 + d;
  const a = m1 * 100 + d1;
  const b = m2 * 100 + d2;
  return a <= b ? v >= a && v <= b : v >= a || v <= b; // wraps past New Year
};

// The holiday showing right now (or null).
export function activeHoliday(setting = 'auto', date = new Date()) {
  if (setting === 'off') return null;
  if (setting && setting !== 'auto') return holidayById(setting);
  const md = nyMonthDay(date);
  return HOLIDAYS.find((h) => inWindow(md, h.when)) || null;
}

// The hunt key: one hunt per holiday per year (New Year's counts by its December).
export function huntKey(holiday, date = new Date()) {
  const { m, y } = nyMonthDay(date);
  return `${holiday.id}-${holiday.id === 'newyear' && m === 1 ? y - 1 : y}`;
}

// Where the 5 hidden things are this time: spread around the rings,
// different each year. Positions are { x, z } in world units.
export function huntSpots(key) {
  let s = 0;
  for (const ch of key) s = (s * 31 + ch.charCodeAt(0)) % 2147483647;
  const rnd = () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
  const rings = [12, 29, 45, 61, 77];
  return Array.from({ length: HUNT_COUNT }, (_, i) => {
    const a = rnd() * Math.PI * 2;
    // keep them off the 4 straight paths
    const q = a % (Math.PI / 2);
    const ang = q < 0.12 || q > Math.PI / 2 - 0.12 ? a + 0.2 : a;
    const r = rings[i];
    return { id: i, x: Math.round(Math.sin(ang) * r * 10) / 10, z: Math.round(-Math.cos(ang) * r * 10) / 10 };
  });
}
