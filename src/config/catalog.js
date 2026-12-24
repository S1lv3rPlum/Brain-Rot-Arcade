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

export const STARTER_TICKETS = 1000;

// Aura Level rises with lifetime tickets earned and never drops.
export const auraLevel = (lifetimeTickets) => Math.floor(Math.sqrt(Math.max(0, lifetimeTickets) / 100));

export const TROPHIES = [
  { id: 'new-kid', name: 'New Kid', how: 'Finish the starter quests' },
  { id: 'beta-tester', name: 'Beta Tester', how: 'Test a game before release' },
  { id: 'weekly-champ', name: 'Weekly Champion', how: '#1 on a weekly board' },
  { id: 'monthly-champ', name: 'Monthly Champion', how: '#1 on a monthly board' },
  { id: 'aura-10', name: 'Aura 10', how: 'Reach Aura Level 10' },
  { id: 'explorer', name: 'Explorer', how: 'Play every released game' },
  { id: 'party-animal', name: 'Party Animal', how: 'Dance on stage during a dance party' },
  { id: 'set-knight', name: 'Knight', how: 'Collect the whole Knight set' },
  // Holiday hunts: find all 5 hidden things while the theme is on
  { id: 'holiday-newyear', name: 'New Year Popper', how: "Find 5 party poppers on New Year's" },
  { id: 'holiday-winter', name: 'Gingerbread Finder', how: 'Find 5 gingerbread men in winter' },
  { id: 'holiday-lunar', name: 'Lucky Envelope', how: 'Find 5 red envelopes for Lunar New Year' },
  { id: 'holiday-valentine', name: 'Sweet Heart', how: "Find 5 love letters on Valentine's" },
  { id: 'holiday-stpatrick', name: 'Lucky Charm', how: "Find 5 pots of gold on St. Patrick's" },
  { id: 'holiday-spring', name: 'Egg Hunter', how: 'Find 5 golden eggs in spring' },
  { id: 'holiday-july4', name: 'Star Spangled', how: 'Find 5 sparkler stars on the 4th of July' },
  { id: 'holiday-halloween', name: 'Candy Collector', how: 'Find 5 candy buckets on Halloween' },
  { id: 'holiday-fall', name: 'Turkey Tracker', how: 'Find 5 turkeys in the fall' },
];

// Dance parties: tickets for dancing on stage during one (once per party),
// and how long you need to be up there.
export const PARTY_REWARD = 25;
export const PARTY_DANCE_SECONDS = 10;

// Parties kids start from the stage: shorter, smaller reward, one per kid per
// day, and a rest hour after any party ends. Renee can switch them off.
export const KID_PARTY = { minutes: 10, reward: 10, restMinutes: 60 };

// Why a kid can't start a party right now (or null if they can).
// cfg: config/main; kid: the kid doc; today: New York date key, e.g. '2026-12-05'.
export function kidPartyBlock(cfg, kid, today, now = Date.now()) {
  if (cfg?.kidParties === false) return { why: 'off', text: 'Kid parties are off' };
  const p = cfg?.party;
  if (p?.endsAt > now) return { why: 'live', text: 'A party is on now!' };
  if (kid?.partyStartedOn === today) return { why: 'used', text: 'You started one today. Try tomorrow!' };
  const restEnds = (p?.endsAt || 0) + KID_PARTY.restMinutes * 60000;
  if (restEnds > now) {
    const min = Math.ceil((restEnds - now) / 60000);
    return { why: 'rest', text: `Next party in ${min} min` };
  }
  return null;
}

export const DEFAULT_QUICK_CHAT = [
  'W!', 'GG', 'Follow me!', "Let's play!", 'Over here!', 'That\'s so Ohio', 'Skill issue', 'Brb, dinner', 'Nice outfit!', 'Race you!',
];

export const EMOTES = ['wave', 'dance', 'high-five', 'griddy', 'mewing', 'laugh', 'floss', 'spin', 'robot', 'clap', 'cry', 'heart', 'sleep', 'jumping jacks'];
export const EMOTE_EMOJI = ['👋', '💃', '🙌', '🕺', '🤫', '😂', '🧵', '🌀', '🤖', '👏', '😭', '🫶', '😴', '⭐'];
// Big stickers that pop over your head (no typing, so they're always safe).
export const STICKERS = ['😂', '🔥', '❤️', '👋', '😎', '🤯', '😭', '🥳', '👻', '🍕', '⭐', '💯', 'GG', 'W', '🐐', '🫶', '🍗', '🎉'];
export const STICKER_MS = 3500;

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
