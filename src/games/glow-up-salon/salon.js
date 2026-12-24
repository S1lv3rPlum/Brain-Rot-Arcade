// Run the Salon: customers come in wanting a look; you wash and style their
// hair, paint their nails, do their makeup, then dress them for the runway.
// Each customer scores 0-100 (stars and a tip); a shift is 3 customers.
import { PARTS, SKINS, CLIENTS, partById } from './looks.js';

export const SHIFT = 3;

export const NAIL_COLORS = [
  { id: '#ff4f7b', name: 'Pink' }, { id: '#d7261e', name: 'Red' }, { id: '#ff9f43', name: 'Orange' }, { id: '#ffd23d', name: 'Yellow' },
  { id: '#3cbf8a', name: 'Green' }, { id: '#3ad1ff', name: 'Blue' }, { id: '#7a5cff', name: 'Purple' }, { id: '#1b1622', name: 'Black' }, { id: '#ffffff', name: 'White' },
];
export const NAIL_ART = [
  { id: 'none', name: 'Plain' }, { id: 'stars', name: 'Stars' }, { id: 'hearts', name: 'Hearts' }, { id: 'dots', name: 'Polka dots' }, { id: 'stripes', name: 'Stripes' }, { id: 'tips', name: 'White tips' },
];
export const OUTFITS = [
  { id: 'party', name: 'Party Dress', emoji: '🎉', main: '#ff5c8a', trim: '#ffd23d', kind: 'dress' },
  { id: 'gown', name: 'Princess Gown', emoji: '👑', main: '#c8a0ff', trim: '#ffffff', kind: 'gown' },
  { id: 'sporty', name: 'Sporty', emoji: '🏆', main: '#3d9bff', trim: '#ffffff', kind: 'pants' },
  { id: 'rock', name: 'Rock Star', emoji: '🎸', main: '#1b1622', trim: '#ff2a6a', kind: 'pants' },
  { id: 'cozy', name: 'Cozy Sweater', emoji: '❄️', main: '#3cbf8a', trim: '#f2efe6', kind: 'pants' },
  { id: 'beach', name: 'Beach Day', emoji: '🏖️', main: '#ffb02e', trim: '#3ad1ff', kind: 'dress' },
];
export const MAKEUP = ['shadow', 'lips', 'blush', 'paint'];
export const outfitById = (id) => OUTFITS.find((o) => o.id === id) || OUTFITS[0];
const optionName = (part, id) => partById(part)?.options.find((o) => o.id === id)?.name || id;
const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];

// What a customer wants. Makeup asks for two things.
export function newOrder(rnd = Math.random) {
  const hairOpts = partById('hair').options;
  const colorOpts = partById('hairColor').options;
  const makeup = [...MAKEUP].sort(() => rnd() - 0.5).slice(0, 2);
  const mk = {};
  for (const m of makeup) mk[m] = pick(partById(m).options.filter((o) => o.id !== 'none'), rnd).id;
  return {
    name: pick(CLIENTS, rnd),
    skin: pick(SKINS, rnd),
    hair: pick(hairOpts, rnd).id,
    hairColor: pick(colorOpts, rnd).id,
    nails: { color: pick(NAIL_COLORS, rnd).id, art: pick(NAIL_ART.filter((a) => a.id !== 'none'), rnd).id, gem: rnd() < 0.5 },
    makeup: mk,
    outfit: pick(OUTFITS, rnd).id,
  };
}

// The look you start each customer with (messy hair!)
export function startWork(order) {
  return {
    skin: order.skin, hair: 'short', hairColor: '#3b2416', eyes: 'round', shadow: 'none', lips: 'none', blush: 'none',
    paint: 'none', glasses: 'none', earrings: 'none', hat: 'none', bg: 'salon',
    washed: 0, nails: { color: null, painted: [false, false, false, false, false], art: 'none', gem: false }, outfit: null,
  };
}

// Words for the request bubble.
export function orderLines(o) {
  return {
    hair: `${optionName('hairColor', o.hairColor)} ${optionName('hair', o.hair)}`,
    nails: `${NAIL_COLORS.find((c) => c.id === o.nails.color)?.name} with ${NAIL_ART.find((a) => a.id === o.nails.art)?.name.toLowerCase()}${o.nails.gem ? ' + gems' : ''}`,
    makeup: Object.entries(o.makeup).map(([part, id]) => `${optionName(part, id)} ${partById(part).name.toLowerCase()}`).join(' & '),
    outfit: outfitById(o.outfit).name,
  };
}

// Score a finished customer: up to 100.
export function scoreWork(order, w) {
  const parts = {};
  parts.wash = Math.round(10 * Math.min(1, w.washed));
  parts.hair = (w.hair === order.hair ? 15 : 0) + (w.hairColor === order.hairColor ? 15 : 0);
  const painted = w.nails.painted.filter(Boolean).length / 5;
  parts.nails = Math.round((w.nails.color === order.nails.color ? 10 * painted : 0) + (w.nails.art === order.nails.art ? 10 : 0) + (w.nails.gem === order.nails.gem ? 5 : 0));
  parts.makeup = Object.entries(order.makeup).reduce((s, [part, id]) => s + (w[part] === id ? 10 : 0), 0);
  parts.outfit = w.outfit === order.outfit ? 15 : 0;
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return { total, parts };
}
export const tipFor = (score) => Math.round(score / 10);
export const happyLine = (score) => (score >= 90 ? 'I LOVE it!! 😍' : score >= 70 ? 'So cute, thank you! 💖' : score >= 45 ? "It's nice!" : 'Hmm… not what I asked for. 😕');

// the two makeup parts a customer asked for come first in the makeup station
export const makeupParts = (order) => [...Object.keys(order.makeup), ...MAKEUP.filter((m) => !(m in order.makeup))];
export const MAKEUP_PARTS = PARTS.filter((p) => MAKEUP.includes(p.id));
