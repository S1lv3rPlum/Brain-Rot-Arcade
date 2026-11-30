// Character parts, prizes, trophies, quick-chat, and default slang.
// Prices and levels are starting values to tune after playtesting.

export const BODIES = [
  { id: 'nugget', name: 'Nugget', color: '#e0a043' },
  { id: 'potato', name: 'Potato', color: '#b98a55' },
  { id: 'bean', name: 'Jelly bean', color: '#ff6fa8' },
  { id: 'egg', name: 'Dino egg', color: '#9fe08a' },
  { id: 'toast', name: 'Toast', color: '#e8b874' },
];

export const FACES = [
  { id: 'googly', name: 'Googly eyes' },
  { id: 'shades', name: 'Sunglasses' },
  { id: 'mewing', name: 'Mewing jawline' },
  { id: 'grin', name: 'Silly grin' },
];

export const SAUCES = [
  { id: 'none', name: 'No sauce', color: null },
  { id: 'ketchup', name: 'Ketchup', color: '#d7261e' },
  { id: 'ranch', name: 'Ranch', color: '#f3f0e2' },
  { id: 'bbq', name: 'BBQ', color: '#6b2a12' },
];

export const STARTER_HATS = [
  { id: 'none', name: 'No hat' },
  { id: 'cap', name: 'Backwards cap' },
  { id: 'beanie', name: 'Beanie' },
];

export const DEFAULT_CHARACTER = { body: 'nugget', face: 'googly', color: '#e0a043', sauce: 'none', hat: 'cap' };

export const STARTER_TICKETS = 100;

// unlock: { tickets: n } is bought; { aura: n } unlocks at an Aura Level.
export const PRIZES = [
  { id: 'crown', name: 'Crown', slot: 'hat', unlock: { tickets: 500 } },
  { id: 'chain', name: 'Drip chain', slot: 'neck', unlock: { tickets: 1000 } },
  { id: 'cape', name: 'Cape', slot: 'back', unlock: { tickets: 2500 } },
  { id: 'pixel-shades', name: 'Pixel sunglasses', slot: 'face', unlock: { tickets: 750 } },
  { id: 'trucker', name: '2000s trucker hat', slot: 'hat', unlock: { tickets: 600 } },
  { id: 'rainbow-sneakers', name: 'Rainbow sneakers', slot: 'feet', unlock: { aura: 10 } },
  { id: 'golden-nugget', name: 'Golden nugget body', slot: 'body', unlock: { aura: 20 } },
];

// Aura Level rises with lifetime tickets earned and never drops.
export const auraLevel = (lifetimeTickets) => Math.floor(Math.sqrt(Math.max(0, lifetimeTickets) / 100));

export const TROPHIES = [
  { id: 'new-kid', name: 'New Kid', how: 'Finish the starter quests' },
  { id: 'beta-tester', name: 'Beta Tester', how: 'Test a game before release' },
  { id: 'weekly-champ', name: 'Weekly Champion', how: '#1 on a weekly board' },
  { id: 'monthly-champ', name: 'Monthly Champion', how: '#1 on a monthly board' },
  { id: 'aura-10', name: 'Aura 10', how: 'Reach Aura Level 10' },
  { id: 'explorer', name: 'Explorer', how: 'Play every released game' },
];

export const DEFAULT_QUICK_CHAT = [
  'W!', 'GG', 'Follow me!', "Let's play!", 'Over here!', 'That\'s so Ohio', 'Skill issue', 'Brb, dinner', 'Nice outfit!', 'Race you!',
];

export const EMOTES = ['wave', 'dance', 'high-five', 'griddy', 'mewing', 'laugh'];

// Starting slang list. Renee turns phrases on or off in the admin dashboard.
export const DEFAULT_SLANG = [
  { phrase: 'W', on: true },
  { phrase: 'L', on: true },
  { phrase: 'rizz', on: true },
  { phrase: 'sigma', on: true },
  { phrase: 'aura', on: true },
  { phrase: 'Ohio', on: true },
  { phrase: 'mewing', on: true },
  { phrase: 'skill issue', on: true },
  { phrase: 'mid', on: true },
  { phrase: 'sus', on: true },
  { phrase: 'Fanum tax', on: true },
  { phrase: 'NPC', on: true },
  { phrase: '6-7', on: false },
];
