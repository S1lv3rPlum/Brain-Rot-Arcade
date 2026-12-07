// Mewing Memory: flip cards to match silly faces. Four levels: 4, 6, 8, then 10 pairs.
export const W = 480;
export const H = 760;
export const LEVELS = [4, 6, 8, 10];
export const FACES = ['🗿', '😎', '🤪', '😭', '🥶', '🤯', '😏', '🤓', '😵', '😴', '🤠', '👽'];
export const MATCH_POINTS = 50;
export const COLS = 4;

function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function deal(g) {
  const pairs = LEVELS[g.level];
  const faces = shuffle([...FACES], g.rnd).slice(0, pairs);
  g.cards = shuffle([...faces, ...faces], g.rnd).map((face) => ({ face, up: false, matched: false, flip: 0 }));
  g.picks = [];
  g.levelT = 0;
  g.wait = 0;
}

export function newGame(rnd = Math.random) {
  const g = { level: 0, score: 0, t: 0, over: false, rnd, banner: 1.5 };
  deal(g);
  return g;
}

// Card rectangles for the current level.
export function layout(g) {
  const n = g.cards.length;
  const rows = Math.ceil(n / COLS);
  const top = 110;
  const gap = 12;
  const cw = (W - 40 - gap * (COLS - 1)) / COLS;
  const ch = Math.min(cw * 1.25, (H - top - 30 - gap * (rows - 1)) / rows);
  return g.cards.map((_, i) => ({ x: 20 + (i % COLS) * (cw + gap), y: top + Math.floor(i / COLS) * (ch + gap), w: cw, h: ch }));
}

export function tap(g, px, py) {
  if (g.over || g.wait > 0 || g.banner > 0) return null;
  const i = layout(g).findIndex((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
  if (i < 0) return null;
  const card = g.cards[i];
  if (card.up || card.matched) return null;
  card.up = true;
  g.picks.push(i);
  if (g.picks.length < 2) return 'tap';
  const [a, b] = g.picks;
  if (g.cards[a].face === g.cards[b].face) {
    g.cards[a].matched = true;
    g.cards[b].matched = true;
    g.picks = [];
    g.score += MATCH_POINTS;
    if (g.cards.every((c) => c.matched)) {
      // speed bonus: up to 5 points a second under a par time
      const par = LEVELS[g.level] * 8;
      g.score += Math.max(0, Math.round((par - g.levelT) * 5));
      g.wait = 1.2;
      g.clear = true;
      return 'win';
    }
    return 'point';
  }
  g.wait = 0.8;
  return 'tap';
}

export function step(g, dt) {
  g.t += dt;
  if (g.over) return [];
  if (g.banner > 0) { g.banner -= dt; return []; }
  g.levelT += dt;
  for (const c of g.cards) c.flip += ((c.up || c.matched ? 1 : 0) - c.flip) * Math.min(1, dt * 14);
  if (g.wait > 0) {
    g.wait -= dt;
    if (g.wait <= 0) {
      if (g.clear) {
        g.clear = false;
        if (g.level + 1 >= LEVELS.length) { g.over = true; return ['win']; }
        g.level += 1;
        deal(g);
        g.banner = 1.2;
      } else {
        for (const i of g.picks) g.cards[i].up = false;
        g.picks = [];
      }
    }
  }
  return [];
}
