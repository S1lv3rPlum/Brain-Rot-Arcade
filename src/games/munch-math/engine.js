// Munch Math: feed Chompy the snack with the right answer. No timer.
// 12 levels from "add to 5" up to sharing (dividing). Inside a level the
// numbers quietly get bigger when a kid is doing well and smaller when
// they miss. A level is 15 snacks; 10 right unlocks the next level.
export const PER_LEVEL = 15;
export const TO_PASS = 10;

export const LEVELS = [
  { name: 'Add to 5', ops: ['+'], top: [3, 5] },
  { name: 'Add to 10', ops: ['+'], top: [6, 10] },
  { name: 'Take away in 10', ops: ['-'], top: [5, 10] },
  { name: 'Plus & minus to 10', ops: ['+', '-'], top: [6, 10] },
  { name: 'Add to 20', ops: ['+'], top: [12, 20] },
  { name: 'Take away in 20', ops: ['-'], top: [12, 20] },
  { name: 'Plus & minus to 20', ops: ['+', '-'], top: [14, 20] },
  { name: 'Adding tens', ops: ['+10s'], top: [50, 99] },
  { name: 'Big numbers', ops: ['++', '--'], top: [40, 99] },
  { name: 'Times 2, 5, 10', ops: ['x2510'], top: [5, 10] },
  { name: 'Times to 5 × 5', ops: ['x'], top: [3, 5] },
  { name: 'Sharing (÷)', ops: ['÷'], top: [4, 10] },
];

const BANNED = [67, 69];
const SNACKS = ['🍪', '🍩', '🍎', '🧁', '🍕', '🍓', '🍌', '🥨', '🍉', '🌮'];
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));

// Make one problem for a level at difficulty d (0 = easiest, 1 = hardest).
export function makeProblem(level, d, rnd = Math.random) {
  const L = LEVELS[level];
  const top = Math.round(L.top[0] + (L.top[1] - L.top[0]) * d);
  const op = L.ops[Math.floor(rnd() * L.ops.length)];
  let a; let b; let sym; let ans;
  if (op === '+') { ans = ri(rnd, Math.max(2, Math.round(top * 0.4)), top); a = ri(rnd, 1, ans - 1); b = ans - a; sym = '+'; }
  else if (op === '-') { a = ri(rnd, Math.max(3, Math.round(top * 0.5)), top); b = ri(rnd, 1, a - 1); ans = a - b; sym = '−'; }
  else if (op === '+10s') {
    if (d < 0.5) { a = ri(rnd, 1, 5) * 10; b = ri(rnd, 1, Math.max(1, Math.floor((top - a) / 10))) * 10; }
    else { a = ri(rnd, 1, 8) * 10 + ri(rnd, 0, 4); b = ri(rnd, 1, 9 - (a % 10)); }
    ans = a + b; sym = '+';
  } else if (op === '++') {
    a = ri(rnd, 10, top - 10); b = ri(rnd, 10, Math.max(10, top - a));
    if (d < 0.6 && (a % 10) + (b % 10) >= 10) b -= (a % 10) + (b % 10) - 9; // no carrying yet
    ans = a + b; sym = '+';
  } else if (op === '--') {
    a = ri(rnd, 20, top); b = ri(rnd, 10, a - 5);
    if (d < 0.6 && (b % 10) > (a % 10)) b -= (b % 10) - (a % 10); // no borrowing yet
    ans = a - b; sym = '−';
  } else if (op === 'x2510') {
    const f = (d < 0.4 ? [2, 10] : [2, 5, 10])[Math.floor(rnd() * (d < 0.4 ? 2 : 3))];
    a = ri(rnd, 1, top); b = f; if (rnd() < 0.5) [a, b] = [b, a];
    ans = a * b; sym = '×';
  } else if (op === 'x') { a = ri(rnd, 1, top); b = ri(rnd, 1, top); ans = a * b; sym = '×'; }
  else { b = d < 0.4 ? [2, 10][Math.floor(rnd() * 2)] : ri(rnd, 2, 5); ans = ri(rnd, 1, Math.max(2, Math.round(top * 0.6))); a = ans * b; sym = '÷'; }
  if ([a, b, ans].some((n) => BANNED.includes(n) || n < 0)) return makeProblem(level, d, rnd);
  return { a, b, sym, ans, text: `${a} ${sym} ${b}` };
}

export function choicesFor(p, rnd = Math.random) {
  const near = p.ans >= 20 ? [1, -1, 10, -10, 2, -2] : [1, -1, 2, -2, 3];
  const opts = new Set([p.ans]);
  // the classic mix-up: adding when it said take away (and the other way)
  const swap = p.sym === '+' ? Math.abs(p.a - p.b) : p.sym === '−' ? p.a + p.b : p.sym === '×' ? p.a + p.b : null;
  if (swap != null && swap !== p.ans) opts.add(swap);
  let guard = 0;
  while (opts.size < 4 && guard++ < 50) {
    const v = p.ans + near[Math.floor(rnd() * near.length)];
    if (v >= 0 && !BANNED.includes(v)) opts.add(v);
  }
  for (let v = p.ans + 4; opts.size < 4; v++) if (!BANNED.includes(v)) opts.add(v);
  const list = [...opts].slice(0, 4);
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list.map((v, i) => ({ v, snack: SNACKS[(p.a + i * 3) % SNACKS.length] }));
}

export function newGame(level = 0, rnd = Math.random) {
  const g = { rnd, level, d: 0.2, n: 0, correct: 0, streak: 0, best: 0, score: 0, phase: 'ask', over: false, won: false, log: [] };
  ask(g);
  return g;
}

function ask(g) {
  g.prob = makeProblem(g.level, g.d, g.rnd);
  g.choices = choicesFor(g.prob, g.rnd);
  g.picked = null;
  g.phase = 'ask';
}

export function answer(g, v) {
  if (g.phase !== 'ask') return null;
  g.picked = v;
  const right = v === g.prob.ans;
  g.log.push({ text: g.prob.text, ans: g.prob.ans, picked: v, right });
  if (right) {
    g.correct += 1;
    g.streak += 1;
    g.best = Math.max(g.best, g.streak);
    g.score += 10 + Math.min(g.streak - 1, 5) * 2;
    g.d = Math.min(1, g.d + 0.12);
    g.phase = 'yum';
    return 'yum';
  }
  g.streak = 0;
  g.d = Math.max(0, g.d - 0.2);
  g.phase = 'oops';
  return 'oops';
}

export function advance(g) {
  g.n += 1;
  if (g.n >= PER_LEVEL) { finish(g); return; }
  ask(g);
}

// Ends the level now (the "Done for now" button) and keeps the score.
export function finish(g) {
  g.over = true;
  g.phase = 'done';
  g.won = g.correct >= TO_PASS;
}
