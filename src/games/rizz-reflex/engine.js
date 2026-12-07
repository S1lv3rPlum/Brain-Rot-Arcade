// Rizz Reflex: wait for the flash, then tap as fast as you can. Five rounds;
// your score is your average time in milliseconds (lower is better).
// Tapping too early is a "skill issue" and counts as a slow round.
export const W = 480;
export const H = 720;
export const ROUNDS = 5;
export const EARLY_MS = 1000; // what an early tap counts as
export const SLOWEST_MS = 1000; // waiting longer than this counts as this

export function newGame(rnd = Math.random) {
  const g = { round: 0, times: [], phase: 'ready', wait: 0, t: 0, phaseT: 0, over: false, score: 0, rnd, last: null };
  return g;
}

function arm(g) {
  g.phase = 'wait';
  g.phaseT = 0;
  g.wait = 1.2 + g.rnd() * 2.6;
}

export function step(g, dt) {
  const ev = [];
  if (g.over) return ev;
  g.t += dt;
  g.phaseT += dt;
  if (g.phase === 'wait' && g.phaseT >= g.wait) {
    g.phase = 'go';
    g.phaseT = 0;
    ev.push('hop');
  } else if (g.phase === 'go' && g.phaseT * 1000 >= SLOWEST_MS) {
    record(g, SLOWEST_MS, 'slow');
  } else if (g.phase === 'result' && g.phaseT > 1.1) {
    if (g.round >= ROUNDS) finish(g); else arm(g);
  }
  return ev;
}

function record(g, ms, kind) {
  g.times.push(Math.round(ms));
  g.last = { ms: Math.round(ms), kind };
  g.round += 1;
  g.phase = 'result';
  g.phaseT = 0;
}

function finish(g) {
  g.score = Math.round(g.times.reduce((a, b) => a + b, 0) / g.times.length);
  g.over = true;
}

// Returns a sound name.
export function tap(g) {
  if (g.over) return null;
  if (g.phase === 'ready') { arm(g); return 'tap'; }
  if (g.phase === 'wait') { record(g, EARLY_MS, 'early'); return 'bonk'; }
  if (g.phase === 'go') { record(g, g.phaseT * 1000, 'ok'); return 'point'; }
  return null;
}

export function rating(ms) {
  if (ms < 220) return 'SIGMA SPEED';
  if (ms < 300) return 'W REFLEXES';
  if (ms < 400) return 'MID';
  return 'NPC MOVES';
}
