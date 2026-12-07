// Brain Rot Sandbox challenges. Each one is worth CHALLENGE_POINTS; the
// sandbox itself has no way to lose.
export const CHALLENGE_POINTS = 10;

export const CHALLENGES = [
  { id: 'bounce', name: 'Bounce buddies on a trampoline 10 times', goal: 10 },
  { id: 'sky', name: 'Launch a buddy up to the sky line', goal: 1 },
  { id: 'crowd', name: 'Have 8 buddies out at once', goal: 8 },
  { id: 'rocket', name: 'Send a rocket to the top', goal: 1 },
  { id: 'pop', name: 'Pop 3 balloons', goal: 3 },
];

export function newProgress() {
  return Object.fromEntries(CHALLENGES.map((c) => [c.id, 0]));
}

// Add to a challenge; returns true the moment it's finished.
export function bump(progress, id, amount = 1) {
  const c = CHALLENGES.find((x) => x.id === id);
  if (!c || progress[id] >= c.goal) return false;
  progress[id] = Math.min(c.goal, progress[id] + amount);
  return progress[id] >= c.goal;
}

// For "at once" challenges, set the current count instead of adding.
export function reach(progress, id, value) {
  const c = CHALLENGES.find((x) => x.id === id);
  if (!c || progress[id] >= c.goal) return false;
  progress[id] = Math.max(progress[id], Math.min(c.goal, value));
  return progress[id] >= c.goal;
}

export const done = (progress) => CHALLENGES.filter((c) => progress[c.id] >= c.goal).length;
export const scoreOf = (progress) => done(progress) * CHALLENGE_POINTS;
