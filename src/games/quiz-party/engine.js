// Brain Rot Quiz Party: everyone answers the same question at once.
// Right answers score more the faster they come in.
import { QUESTIONS } from './questions.js';

export const meta = { min: 2, max: 6, title: 'Quiz Party' };
export const ROUNDS = 8;
export const ANSWER_MS = 15000;
export const REVEAL_MS = 3500;
export const POINTS = { play: 10, perCorrect: 3, win: 10, max: 50 };

export function start(players, now = Date.now(), rand = Math.random) {
  const order = QUESTIONS.map((_, i) => i).sort(() => rand() - 0.5).slice(0, ROUNDS);
  const scores = Object.fromEntries(players.map((p) => [p.id, 0]));
  const correct = Object.fromEntries(players.map((p) => [p.id, 0]));
  return { game: `qp-${now}`, phase: 'question', i: 0, order, askedAt: now + 1500, until: now + 1500 + ANSWER_MS, scores, correct, picks: null, winners: null };
}

const answerFor = (inputs, id, state) => {
  const a = inputs?.[id];
  return a && a.game === state.game && a.i === state.i ? a : null;
};

export function hostTick(state, inputs, now = Date.now()) {
  const ids = Object.keys(state.scores);
  if (state.phase === 'question') {
    const allIn = ids.every((id) => answerFor(inputs, id, state));
    if (now < state.until && !allIn) return null;
    const q = QUESTIONS[state.order[state.i]];
    const scores = { ...state.scores };
    const correct = { ...state.correct };
    const picks = {};
    for (const id of ids) {
      const a = answerFor(inputs, id, state);
      picks[id] = a ? a.choice : -1;
      if (a && a.choice === q.answer) {
        const left = Math.max(0, state.until - (a.t || state.until));
        scores[id] += 100 + Math.round((left / ANSWER_MS) * 100);
        correct[id] += 1;
      }
    }
    return { ...state, phase: 'reveal', scores, correct, picks, until: now + REVEAL_MS };
  }
  if (state.phase === 'reveal' && now >= state.until) {
    if (state.i + 1 >= state.order.length) {
      const top = Math.max(...ids.map((id) => state.scores[id]));
      return { ...state, phase: 'done', winners: ids.filter((id) => state.scores[id] === top && top > 0) };
    }
    return { ...state, phase: 'question', i: state.i + 1, picks: null, askedAt: now, until: now + ANSWER_MS };
  }
  return null;
}

export function points(state, meId) {
  if (!(meId in state.scores)) return 0;
  const won = state.winners?.includes(meId);
  return Math.min(POINTS.max, POINTS.play + state.correct[meId] * POINTS.perCorrect + (won ? POINTS.win : 0));
}
