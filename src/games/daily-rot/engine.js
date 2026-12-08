// Daily Rot: guess the 5-letter word in 6 tries. Green = right letter, right
// spot. Yellow = in the word, wrong spot. Gray = not in it. Every word has
// a category clue, and a hint button shows a letter (for fewer points).
// A play is 3 words: today's word (the same for everyone) and 2 bonus words.
export const LEN = 5;
export const TRIES = 6;
export const WORDS_PER_PLAY = 3;
export const HINT_COST = 40;

export const CATEGORIES = {
  food: 'Food 🍕', animal: 'Animal 🐾', nature: 'Nature 🌳', weather: 'Weather ☁️', home: 'At home 🏠',
  fun: 'Fun stuff 🎉', space: 'Space 🚀', vibe: 'Vibes ✨',
};
const list = (cat, words) => words.split(' ').map((w) => ({ w, cat }));
export const WORDS = [
  ...list('food', 'APPLE BREAD PIZZA PASTA BERRY LEMON MANGO MELON GRAPE PEACH TOAST CANDY JUICE SALAD BACON HONEY DONUT TACOS CHIPS CREAM SUSHI NACHO BAGEL OLIVE ONION'),
  ...list('animal', 'TIGER HORSE ZEBRA KOALA PANDA SHARK WHALE SNAKE MOUSE OTTER CAMEL LLAMA SLOTH EAGLE GOOSE BUNNY PUPPY KITTY SHEEP LEMUR RHINO HIPPO BISON ROBIN SKUNK HYENA'),
  ...list('nature', 'RIVER OCEAN BEACH STONE PLANT GRASS CORAL SHELL FIELD TRAIL SWAMP CREEK'),
  ...list('weather', 'STORM SUNNY RAINY WINDY SNOWY FROST CLOUD FOGGY'),
  ...list('home', 'CHAIR TABLE COUCH CLOCK LIGHT SPOON PLATE TOWEL BRUSH SHELF QUILT FENCE PAINT'),
  ...list('fun', 'GAMES MUSIC DANCE PARTY ROBOT KITES BLOCK SKATE SWING SLIDE MAGIC TRICK JOKES PIANO DRUMS COMIC MOVIE'),
  ...list('space', 'EARTH COMET ORBIT ALIEN SPACE STARS'),
  ...list('vibe', 'CHILL GOOFY SILLY HAPPY FUNNY VIBES SIGMA SPICY SWEET BRAVE PROUD LUCKY SMART'),
];

// Day number in New York time, so "today" flips at midnight Eastern.
export function dayNumber(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return Math.floor(Date.UTC(get('year'), get('month') - 1, get('day')) / 86400000);
}
export const dailyIndex = (day) => (day * 7919 + 13) % WORDS.length;

// Wordle colors, handling repeated letters the usual way.
export function score(guess, answer) {
  const res = Array(LEN).fill('miss');
  const left = {};
  for (let i = 0; i < LEN; i++) {
    if (guess[i] === answer[i]) res[i] = 'hit';
    else left[answer[i]] = (left[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < LEN; i++) {
    if (res[i] === 'hit') continue;
    if (left[guess[i]] > 0) { res[i] = 'near'; left[guess[i]] -= 1; }
  }
  return res;
}

// Best color seen for each key on the keyboard.
export function keyColors(rows) {
  const rank = { miss: 1, near: 2, hit: 3 };
  const out = {};
  for (const r of rows) r.guess.split('').forEach((ch, i) => { if (!out[ch] || rank[r.marks[i]] > rank[out[ch]]) out[ch] = r.marks[i]; });
  return out;
}

export function newGame({ day = dayNumber(), playedDaily = false, rnd = Math.random } = {}) {
  const daily = dailyIndex(day);
  const picks = playedDaily ? [] : [daily];
  while (picks.length < WORDS_PER_PLAY) {
    const i = Math.floor(rnd() * WORDS.length);
    if (!picks.includes(i) && i !== daily) picks.push(i);
  }
  return { picks, n: 0, rows: [], typing: '', hints: [], over: false, score: 0, results: [], phase: 'guess', dailyFirst: !playedDaily, msg: '' };
}

export const current = (g) => WORDS[g.picks[g.n]];

export function type(g, ch) {
  if (g.phase !== 'guess') return;
  if (ch === 'BACK') { g.typing = g.typing.slice(0, -1); return; }
  if (/^[A-Z]$/.test(ch) && g.typing.length < LEN) g.typing += ch;
}

export function submit(g) {
  if (g.phase !== 'guess') return null;
  if (g.typing.length < LEN) { g.msg = 'Not enough letters'; return 'short'; }
  const ans = current(g).w;
  const marks = score(g.typing, ans);
  g.rows.push({ guess: g.typing, marks });
  g.typing = '';
  g.msg = '';
  if (marks.every((m) => m === 'hit')) {
    const pts = Math.max(50, 100 + (TRIES - g.rows.length) * 50 - g.hints.length * HINT_COST);
    g.score += pts;
    g.results.push({ word: ans, cat: current(g).cat, solved: true, tries: g.rows.length, pts, daily: g.dailyFirst && g.n === 0 });
    g.phase = 'solved';
    return 'solved';
  }
  if (g.rows.length >= TRIES) {
    g.results.push({ word: ans, cat: current(g).cat, solved: false, tries: TRIES, pts: 0, daily: g.dailyFirst && g.n === 0 });
    g.phase = 'missed';
    return 'missed';
  }
  return 'guess';
}

// Reveal the next letter you haven't got green yet.
export function hint(g) {
  if (g.phase !== 'guess') return -1;
  const got = new Set(g.hints);
  for (const r of g.rows) r.marks.forEach((m, i) => { if (m === 'hit') got.add(i); });
  const i = [...Array(LEN).keys()].find((k) => !got.has(k));
  if (i == null || g.hints.length >= 2) return -1;
  g.hints.push(i);
  return i;
}

export function next(g) {
  g.n += 1;
  g.rows = [];
  g.typing = '';
  g.hints = [];
  g.msg = '';
  if (g.n >= g.picks.length) { g.over = true; g.phase = 'done'; } else g.phase = 'guess';
}
