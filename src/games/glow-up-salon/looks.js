// Glow Up Salon: every makeover choice, scoring for each mode, and the themes.
// Each option can have tags that Style Challenge themes look for.

export const PARTS = [
  {
    id: 'hair', name: 'Hair', options: [
      { id: 'bob', name: 'Bob', tags: ['sporty', 'royal'] },
      { id: 'long', name: 'Long', tags: ['beach', 'royal'] },
      { id: 'curly', name: 'Curly', tags: ['party', 'beach'] },
      { id: 'ponytail', name: 'Ponytail', tags: ['sporty'] },
      { id: 'pigtails', name: 'Pigtails', tags: ['party'] },
      { id: 'buns', name: 'Space Buns', tags: ['party', 'rock'] },
      { id: 'mohawk', name: 'Mohawk', tags: ['rock', 'spooky'] },
      { id: 'short', name: 'Short', tags: ['sporty', 'winter'] },
    ],
  },
  {
    id: 'hairColor', name: 'Hair Color', options: [
      { id: '#3b2416', name: 'Brown', tags: ['winter'] },
      { id: '#111018', name: 'Black', tags: ['spooky', 'rock'] },
      { id: '#f2c95c', name: 'Blonde', tags: ['beach', 'royal'] },
      { id: '#c8552b', name: 'Ginger', tags: ['winter'] },
      { id: '#ff6fb5', name: 'Pink', tags: ['party'] },
      { id: '#7a5cff', name: 'Purple', tags: ['spooky', 'party'] },
      { id: '#3ad1ff', name: 'Blue', tags: ['winter', 'beach'] },
      { id: '#3cbf8a', name: 'Green', tags: ['spooky', 'sporty'] },
      { id: '#f4f1ea', name: 'Silver', tags: ['winter', 'royal'] },
    ],
  },
  {
    id: 'eyes', name: 'Eyes', options: [
      { id: 'round', name: 'Round', tags: ['sporty'] },
      { id: 'sparkle', name: 'Sparkle', tags: ['party', 'royal'] },
      { id: 'sleepy', name: 'Sleepy', tags: ['winter', 'beach'] },
      { id: 'wink', name: 'Wink', tags: ['rock', 'party'] },
    ],
  },
  {
    id: 'shadow', name: 'Eyeshadow', options: [
      { id: 'none', name: 'None', tags: ['sporty'] },
      { id: '#ff8ad8', name: 'Pink', tags: ['party', 'royal'] },
      { id: '#7a5cff', name: 'Purple', tags: ['spooky', 'party'] },
      { id: '#3ad1ff', name: 'Blue', tags: ['winter', 'beach'] },
      { id: '#ffcc33', name: 'Gold', tags: ['royal'] },
      { id: '#3cbf8a', name: 'Green', tags: ['spooky'] },
      { id: '#1b1622', name: 'Smoky', tags: ['rock', 'spooky'] },
    ],
  },
  {
    id: 'lips', name: 'Lips', options: [
      { id: 'none', name: 'Natural', tags: ['sporty', 'winter'] },
      { id: '#ff4f7b', name: 'Pink', tags: ['party'] },
      { id: '#d7261e', name: 'Red', tags: ['royal', 'rock'] },
      { id: '#ff9f43', name: 'Coral', tags: ['beach'] },
      { id: '#7a1f3d', name: 'Berry', tags: ['spooky', 'winter'] },
      { id: '#1b1622', name: 'Black', tags: ['spooky', 'rock'] },
    ],
  },
  {
    id: 'blush', name: 'Blush', options: [
      { id: 'none', name: 'None', tags: ['spooky', 'rock'] },
      { id: 'pink', name: 'Pink', tags: ['party', 'winter'] },
      { id: 'peach', name: 'Peach', tags: ['beach', 'sporty'] },
      { id: 'hearts', name: 'Hearts', tags: ['party', 'royal'] },
    ],
  },
  {
    id: 'paint', name: 'Face Art', options: [
      { id: 'none', name: 'None', tags: ['royal'] },
      { id: 'freckles', name: 'Freckles', tags: ['beach', 'sporty'] },
      { id: 'stars', name: 'Stars', tags: ['party', 'rock'] },
      { id: 'rainbow', name: 'Rainbow', tags: ['party'] },
      { id: 'snowflake', name: 'Snowflake', tags: ['winter'] },
      { id: 'bat', name: 'Bat', tags: ['spooky'] },
      { id: 'stripes', name: 'Team Stripes', tags: ['sporty'] },
    ],
  },
  {
    id: 'glasses', name: 'Glasses', options: [
      { id: 'none', name: 'None', tags: ['royal', 'winter'] },
      { id: 'round', name: 'Round', tags: ['winter'] },
      { id: 'shades', name: 'Shades', tags: ['beach', 'rock'] },
      { id: 'hearts', name: 'Hearts', tags: ['party'] },
      { id: 'stars', name: 'Stars', tags: ['party', 'rock'] },
      { id: 'goggles', name: 'Goggles', tags: ['sporty'] },
    ],
  },
  {
    id: 'earrings', name: 'Earrings', options: [
      { id: 'none', name: 'None', tags: ['sporty'] },
      { id: 'hoops', name: 'Hoops', tags: ['beach', 'rock'] },
      { id: 'pearls', name: 'Pearls', tags: ['royal'] },
      { id: 'stars', name: 'Stars', tags: ['party'] },
      { id: 'skulls', name: 'Skulls', tags: ['spooky', 'rock'] },
    ],
  },
  {
    id: 'hat', name: 'Topper', options: [
      { id: 'none', name: 'None', tags: ['beach'] },
      { id: 'bow', name: 'Big Bow', tags: ['party'] },
      { id: 'crown', name: 'Crown', tags: ['royal'] },
      { id: 'flowers', name: 'Flower Crown', tags: ['beach', 'party'] },
      { id: 'beanie', name: 'Beanie', tags: ['winter'] },
      { id: 'witch', name: 'Witch Hat', tags: ['spooky'] },
      { id: 'headband', name: 'Sweatband', tags: ['sporty'] },
      { id: 'cat', name: 'Cat Ears', tags: ['party', 'spooky'] },
    ],
  },
  {
    id: 'bg', name: 'Backdrop', options: [
      { id: 'salon', name: 'Salon', tags: [] },
      { id: 'beach', name: 'Beach', tags: ['beach'] },
      { id: 'night', name: 'Spooky Night', tags: ['spooky'] },
      { id: 'snow', name: 'Snow', tags: ['winter'] },
      { id: 'castle', name: 'Castle', tags: ['royal'] },
      { id: 'stage', name: 'Concert', tags: ['rock', 'party'] },
      { id: 'field', name: 'Sports Field', tags: ['sporty'] },
    ],
  },
];

export const SKINS = ['#ffdcc2', '#f1c09a', '#d79a6b', '#a8693f', '#7a4a2a', '#4f2e1b'];

export const THEMES = [
  { id: 'beach', name: 'Beach Day', emoji: '🏖️' },
  { id: 'spooky', name: 'Spooky Night', emoji: '🦇' },
  { id: 'royal', name: 'Royal Ball', emoji: '👑' },
  { id: 'party', name: 'Birthday Party', emoji: '🎉' },
  { id: 'winter', name: 'Snow Day', emoji: '❄️' },
  { id: 'rock', name: 'Rock Star', emoji: '🎸' },
  { id: 'sporty', name: 'Game Day', emoji: '🏆' },
];

export const CLIENTS = ['Bella', 'Zoe', 'Max', 'Luna', 'Kai', 'Ruby', 'Leo', 'Ivy', 'Milo', 'Nova'];

export const FREE_STYLE_SCORE = 20; // Free Style always pays a small, fixed amount

export const partById = (id) => PARTS.find((p) => p.id === id);

export function startLook(rnd = Math.random) {
  return {
    skin: SKINS[Math.floor(rnd() * SKINS.length)],
    hair: 'bob', hairColor: '#3b2416', eyes: 'round', shadow: 'none', lips: 'none', blush: 'none',
    paint: 'none', glasses: 'none', earrings: 'none', hat: 'none', bg: 'salon',
  };
}

export function randomLook(rnd = Math.random) {
  const look = startLook(rnd);
  for (const p of PARTS) look[p.id] = p.options[Math.floor(rnd() * p.options.length)].id;
  return look;
}

// Copy the Look: percent of parts that match the target (skin isn't counted).
export function copyScore(look, target) {
  const hits = PARTS.filter((p) => look[p.id] === target[p.id]).length;
  return Math.round((hits / PARTS.length) * 100);
}

// Style Challenge: how many parts fit the theme, out of the parts that could.
export function themeScore(look, themeId) {
  const able = PARTS.filter((p) => p.options.some((o) => o.tags.includes(themeId)));
  const hits = able.filter((p) => p.options.find((o) => o.id === look[p.id])?.tags.includes(themeId)).length;
  return Math.round((hits / able.length) * 100);
}

export const stars = (score) => (score >= 90 ? 5 : score >= 70 ? 4 : score >= 50 ? 3 : score >= 30 ? 2 : 1);
