// Drip Check: 3 rounds. Each round has a theme and a timer: put together a
// look, then three Brain Rot judges score you against three computer
// models. Points for matching the theme, theme colors, and a look that goes
// together.
export const ROUNDS = 3;
export const ROUND_SECONDS = 75;
export const SLOTS = ['hat', 'top', 'bottom', 'shoes', 'extra'];
export const SLOT_NAMES = { hat: 'Hats', top: 'Tops', bottom: 'Bottoms', shoes: 'Shoes', extra: 'Extras' };

export const COLORS = {
  red: '#e8402f', orange: '#ff8a3d', yellow: '#ffd23d', green: '#3cbf3c', aqua: '#3cd8d0', blue: '#3d6bff',
  purple: '#8a4fe0', pink: '#ff7ad8', black: '#2a2433', white: '#f4f2f8', gold: '#e8b830', silver: '#b8c0cc',
};

export const THEMES = [
  { id: 'beach', name: 'Beach Day', emoji: '🏖️', tags: ['beach', 'sporty'], colors: ['yellow', 'aqua', 'orange', 'pink'] },
  { id: 'space', name: 'Space Prom', emoji: '🚀', tags: ['space', 'fancy'], colors: ['purple', 'silver', 'black', 'blue'] },
  { id: 'spooky', name: 'Spooky Night', emoji: '🎃', tags: ['spooky'], colors: ['black', 'purple', 'orange'] },
  { id: 'royal', name: 'Royal Ball', emoji: '👑', tags: ['royal', 'fancy'], colors: ['gold', 'red', 'purple', 'white'] },
  { id: 'cozy', name: 'Cozy Winter', emoji: '❄️', tags: ['cozy'], colors: ['white', 'red', 'green', 'silver'] },
  { id: 'sports', name: 'Sports Day', emoji: '🏆', tags: ['sporty'], colors: ['blue', 'red', 'white', 'yellow'] },
  { id: 'rockstar', name: 'Rockstar', emoji: '🎸', tags: ['party', 'cool'], colors: ['black', 'red', 'silver'] },
  { id: 'garden', name: 'Garden Party', emoji: '🌸', tags: ['garden', 'fancy'], colors: ['pink', 'green', 'white', 'yellow'] },
];

export const ITEMS = [
  { id: 'cap', slot: 'hat', name: 'Cap', tags: ['sporty', 'cool'] },
  { id: 'crown', slot: 'hat', name: 'Crown', tags: ['royal', 'fancy'] },
  { id: 'beanie', slot: 'hat', name: 'Beanie', tags: ['cozy'] },
  { id: 'sunhat', slot: 'hat', name: 'Sun hat', tags: ['beach', 'garden'] },
  { id: 'helmet', slot: 'hat', name: 'Space helmet', tags: ['space'] },
  { id: 'witch', slot: 'hat', name: 'Witch hat', tags: ['spooky'] },
  { id: 'headphones', slot: 'hat', name: 'Headphones', tags: ['party', 'cool'] },
  { id: 'flowers', slot: 'hat', name: 'Flower crown', tags: ['garden'] },
  { id: 'tee', slot: 'top', name: 'T-shirt', tags: ['sporty', 'beach'] },
  { id: 'hoodie', slot: 'top', name: 'Hoodie', tags: ['cozy', 'cool'] },
  { id: 'jersey', slot: 'top', name: 'Jersey', tags: ['sporty'] },
  { id: 'sweater', slot: 'top', name: 'Puffy sweater', tags: ['cozy'] },
  { id: 'jacket', slot: 'top', name: 'Leather jacket', tags: ['party', 'cool', 'spooky'] },
  { id: 'suit', slot: 'top', name: 'Space suit', tags: ['space'] },
  { id: 'gown', slot: 'top', name: 'Ball gown', tags: ['royal', 'fancy', 'garden'], full: true },
  { id: 'tux', slot: 'top', name: 'Tuxedo', tags: ['fancy', 'royal'] },
  { id: 'shorts', slot: 'bottom', name: 'Shorts', tags: ['beach', 'sporty'] },
  { id: 'jeans', slot: 'bottom', name: 'Jeans', tags: ['cool', 'party'] },
  { id: 'skirt', slot: 'bottom', name: 'Skirt', tags: ['fancy', 'garden', 'party'] },
  { id: 'sweats', slot: 'bottom', name: 'Sweatpants', tags: ['cozy', 'sporty'] },
  { id: 'spacepants', slot: 'bottom', name: 'Moon pants', tags: ['space'] },
  { id: 'tutu', slot: 'bottom', name: 'Tutu', tags: ['party', 'garden', 'spooky'] },
  { id: 'sneakers', slot: 'shoes', name: 'Sneakers', tags: ['sporty', 'cool'] },
  { id: 'flipflops', slot: 'shoes', name: 'Flip-flops', tags: ['beach'] },
  { id: 'boots', slot: 'shoes', name: 'Boots', tags: ['cozy', 'spooky', 'party'] },
  { id: 'heels', slot: 'shoes', name: 'Fancy shoes', tags: ['fancy', 'royal', 'garden'] },
  { id: 'moonboots', slot: 'shoes', name: 'Moon boots', tags: ['space', 'cozy'] },
  { id: 'shades', slot: 'extra', name: 'Sunglasses', tags: ['beach', 'cool', 'party'] },
  { id: 'scarf', slot: 'extra', name: 'Scarf', tags: ['cozy'] },
  { id: 'wand', slot: 'extra', name: 'Magic wand', tags: ['spooky', 'royal'] },
  { id: 'bag', slot: 'extra', name: 'Handbag', tags: ['fancy', 'garden'] },
  { id: 'wings', slot: 'extra', name: 'Wings', tags: ['garden', 'fancy', 'space'] },
  { id: 'guitar', slot: 'extra', name: 'Guitar', tags: ['party', 'cool'] },
  { id: 'cape', slot: 'extra', name: 'Cape', tags: ['royal', 'spooky'] },
  { id: 'trophy', slot: 'extra', name: 'Trophy', tags: ['sporty'] },
];
export const itemById = (id) => ITEMS.find((i) => i.id === id) || null;

export const JUDGES = [
  { name: 'Sigma Seal', likes: 'colors', quote: ['Those colors though!', 'Hmm, colors are a bit off.', 'The palette is mid.'] },
  { name: 'Gyatt Goat', likes: 'theme', quote: ['Totally on theme!', 'Kinda on theme.', 'What theme was that?'] },
  { name: 'Mewing Owl', likes: 'match', quote: ['It all goes together!', 'Pretty put together.', 'Too many things going on.'] },
];
export const MODELS = ['Skibidi Snail', 'Rizz Raccoon', 'Fry Frog'];

// look = { hat: { id, color }, top: ..., ... }
export function breakdown(look, theme) {
  const worn = SLOTS.map((s) => look[s]).filter(Boolean);
  const gown = look.top && itemById(look.top.id)?.full;
  let themePts = 0;
  let colorPts = 0;
  for (const w of worn) {
    const it = itemById(w.id);
    if (it && it.tags.some((t) => theme.tags.includes(t))) themePts += 2;
    if (theme.colors.includes(w.color)) colorPts += 1;
  }
  const colors = new Set(worn.map((w) => w.color));
  let match = 0;
  if (worn.length >= 3 && colors.size <= 3) match += 3;
  else if (colors.size <= 4) match += 1;
  if (colors.size >= 5) match -= 2;
  // missing pieces (a ball gown counts as top and bottom)
  const missing = ['hat', 'top', 'bottom', 'shoes'].filter((s) => !look[s] && !(s === 'bottom' && gown)).length;
  return { theme: themePts - missing, colors: colorPts - missing, match: match - missing };
}

// Each judge gives 1-10, leaning on what they care about.
export function judge(look, theme, rnd = Math.random) {
  const b = breakdown(look, theme);
  const total = b.theme + b.colors + b.match; // about -12 .. 18
  return JUDGES.map((j) => {
    const fav = j.likes === 'colors' ? b.colors / 5 : j.likes === 'theme' ? b.theme / 10 : b.match / 3;
    const base = 1 + (Math.max(0, total) / 18) * 6 + Math.max(0, fav) * 3;
    const score = Math.max(1, Math.min(10, Math.round(base + (rnd() - 0.5) * 1.4)));
    const quote = j.quote[score >= 8 ? 0 : score >= 5 ? 1 : 2];
    return { judge: j.name, score, quote };
  });
}

// A computer model's look: skill 0..1 is how often they pick on-theme.
export function computerLook(theme, rnd, skill) {
  const look = {};
  const palette = rnd() < skill ? theme.colors : Object.keys(COLORS);
  for (const slot of SLOTS) {
    if (slot === 'bottom' && look.top && itemById(look.top.id)?.full) continue;
    if (slot === 'extra' && rnd() < 0.3) continue;
    const pool = ITEMS.filter((i) => i.slot === slot);
    const good = pool.filter((i) => i.tags.some((t) => theme.tags.includes(t)));
    const from = rnd() < skill && good.length ? good : pool;
    const pick = from[Math.floor(rnd() * from.length)];
    const list = rnd() < skill ? palette : Object.keys(COLORS);
    look[slot] = { id: pick.id, color: list[Math.floor(rnd() * list.length)] };
  }
  return look;
}

export function newGame(rnd = Math.random) {
  const order = [...THEMES].sort(() => rnd() - 0.5).slice(0, ROUNDS);
  return { rnd, round: 0, themes: order, look: {}, results: [], total: 0, over: false, score: 0 };
}

// Finish a round: judge you and the three models, rank, and add points.
export function scoreRound(g) {
  const theme = g.themes[g.round];
  const skills = [0.35 + g.round * 0.1, 0.55 + g.round * 0.08, 0.7 + g.round * 0.06];
  const entries = [
    { name: 'You', me: true, look: g.look },
    ...MODELS.map((name, i) => ({ name, look: computerLook(theme, g.rnd, Math.min(0.95, skills[i])) })),
  ].map((e) => {
    const scores = judge(e.look, theme, g.rnd);
    return { ...e, scores, total: scores.reduce((n, s) => n + s.score, 0) };
  });
  const ranked = [...entries].sort((a, b) => b.total - a.total || (a.me ? -1 : 1));
  const place = ranked.findIndex((e) => e.me);
  const pts = entries[0].total * 10 + [60, 30, 10, 0][place];
  g.total += pts;
  g.results.push({ theme, entries, ranked, place, pts });
  return g.results[g.results.length - 1];
}

export function nextRound(g) {
  g.round += 1;
  g.look = {};
  if (g.round >= ROUNDS) { g.over = true; g.score = g.total; }
}
