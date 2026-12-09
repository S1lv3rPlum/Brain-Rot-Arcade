// Pure scoring helpers (no Firebase), so they're easy to test.
import { gameById, boardKind, ticketsForScore } from './shared/games.js';
import { periodKeys } from './shared/periods.js';

export const MIN_SECONDS_BETWEEN_SCORES = 5;

// Returns { ok, reason?, game, score, tickets, boards } for a score submission.
// A score above the game's maxScore counts as maxScore (full tickets) instead
// of being turned away: a great run should never end with no tickets.
export function judgeScore({ gameId, score, kid, now = new Date() }) {
  const game = gameById(gameId);
  if (!game || game.status === 'hidden' || game.status === 'coming-soon') return { ok: false, reason: 'Game is not open' };
  if (game.status === 'in-test' && !kid.beta) return { ok: false, reason: 'Game is in test' };
  if (!Number.isFinite(score) || score < 0) return { ok: false, reason: 'Score out of range' };
  const counted = Math.min(score, game.maxScore);
  const last = kid.lastScoreAt ? kid.lastScoreAt.toMillis?.() ?? +kid.lastScoreAt : 0;
  if (now.getTime() - last < MIN_SECONDS_BETWEEN_SCORES * 1000) return { ok: false, reason: 'Too fast' };

  const kind = boardKind(game);
  const keys = periodKeys(now);
  const boards = Object.values(keys).map((p) => `${game.id}__${kind}__${p}`);
  return { ok: true, game, score: counted, tickets: ticketsForScore(game, counted), boards };
}

export const isBetter = (game, next, prev) =>
  prev == null || (game.scoreOrder === 'low' ? next < prev : next > prev);
