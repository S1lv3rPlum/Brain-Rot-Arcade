// Freeze Dance: hold DANCE while the music plays, let go when it stops.
// Not dancing when the music stops, or still dancing after a short grace
// period, puts you out. Last one dancing wins.
export const meta = { min: 2, max: 8, title: 'Freeze Dance' };
export const GRACE_MS = 1000;
export const FREEZE_MS = 3000;
export const POINTS = { play: 10, perRound: 5, win: 15, max: 60 };

const musicLength = (rand) => 3000 + Math.floor(rand() * 4500);

export function start(players, now = Date.now(), rand = Math.random) {
  return {
    game: `fd-${now}`,
    phase: 'music',
    round: 1,
    until: now + 2500 + musicLength(rand),
    in: players.map((p) => p.id),
    out: {},
    winners: null,
  };
}

const dancing = (inputs, id, game) => inputs?.[id]?.game === game && !!inputs[id].dancing;

export function hostTick(state, inputs, now = Date.now(), rand = Math.random) {
  if (state.phase === 'done') return null;
  if (state.phase === 'music') {
    if (now < state.until) return null;
    // The music stops: anyone not dancing right now is out.
    const out = { ...state.out };
    for (const id of state.in) if (!dancing(inputs, id, state.game)) out[id] = state.round;
    return settle({ ...state, phase: 'freeze', freezeAt: now, until: now + FREEZE_MS, out });
  }
  // Freeze: after the grace period, anyone still dancing is out.
  let changed = false;
  const out = { ...state.out };
  if (now - state.freezeAt > GRACE_MS) {
    for (const id of state.in) {
      if (!out[id] && dancing(inputs, id, state.game)) { out[id] = state.round; changed = true; }
    }
  }
  if (now >= state.until) {
    return settle({ ...state, out, phase: 'music', round: state.round + 1, until: now + musicLength(rand) });
  }
  return changed ? settle({ ...state, out }) : null;
}

// End the game when one (or nobody) is left.
function settle(state) {
  const left = state.in.filter((id) => !state.out[id]);
  if (left.length <= 1) {
    // If everyone went out together, the ones who lasted longest share the win.
    const best = left.length ? left : state.in.filter((id) => state.out[id] === Math.max(...state.in.map((x) => state.out[x])));
    return { ...state, phase: 'done', winners: best };
  }
  return state;
}

export function points(state, meId) {
  if (!state.in.includes(meId)) return 0;
  const lasted = state.out[meId] ? state.out[meId] - 1 : state.round;
  const won = state.winners?.includes(meId);
  return Math.min(POINTS.max, POINTS.play + lasted * POINTS.perRound + (won ? POINTS.win : 0));
}
