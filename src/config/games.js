// The games list. Change a game's `status` here, merge the pull request,
// and the deploy updates the world:
//   'coming-soon' -> construction site for everyone
//   'in-test'     -> open for beta testers only (test leaderboard)
//   'released'    -> open for everyone
//   'hidden'      -> not shown at all (future ideas)
//
// `maxScore` is a sanity cap the server uses to reject impossible scores.
// `ticketsPerPoint` turns a score into tickets.
// `year`: sets the game's fixed spot in the games ring (oldest to newest, clockwise).
// `multiplayer`: played in a room with friends. `boards: false`: no leaderboard
// (multiplayer points are for playing and winning). `onRing: false`: no building.
// `scoreOrder`: 'high' = bigger is better, 'low' = smaller is better (reaction time).

export const GAMES = [
  { id: 'flappy-nugget', year: 2013, name: 'Flappy Nugget', era: '2013 mobile', building: 'Tower of french fry pipes', color: '#f5b83d', status: 'in-test', maxScore: 500, ticketsPerPoint: 2, scoreOrder: 'high' },
  { id: 'aura-maze', year: 1980, name: 'Aura Maze', era: '1980 arcade', building: 'Glowing arcade cabinet', color: '#3d6bff', status: 'in-test', maxScore: 200000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'aura-army', year: 2021, name: 'Aura Army', era: '2020s mobile 3D', building: 'Castle gate', color: '#ff5c8a', status: 'coming-soon', maxScore: 100000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'fanum-tax', year: 1985, name: 'Fanum Tax', era: '1980s 8-bit', building: 'Giant fry box', color: '#e8402f', status: 'in-test', maxScore: 5000, ticketsPerPoint: 1, scoreOrder: 'high' },
  { id: 'splat-art', year: 2003, name: 'Splat Art', era: '2000s Flash game', building: 'Paint-splattered studio', color: '#9b5cff', status: 'coming-soon', maxScore: 100, ticketsPerPoint: 3, scoreOrder: 'high' },
  { id: 'black-hole-rizz', year: 2024, name: 'Black Hole Rizz', era: 'Modern 3D', building: 'Giant hole with a warning sign', color: '#222244', status: 'coming-soon', maxScore: 100000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'nugget-kart', year: 1997, name: 'Nugget Kart', era: '1990s PlayStation', building: 'Racetrack stadium', color: '#2fbf71', status: 'coming-soon', maxScore: 10000, ticketsPerPoint: 0.2, scoreOrder: 'high' },
  { id: 'rizz-reflex', year: 1972, name: 'Rizz Reflex', era: '1970s Pong', building: 'Stage with a spotlight', color: '#ffffff', status: 'hidden', maxScore: 2000, ticketsPerPoint: 0, scoreOrder: 'low' },
  { id: 'sus-invaders', year: 1978, name: 'Sus Invaders', era: '1978 arcade', building: 'Flying saucer', color: '#3cff6a', status: 'hidden', maxScore: 100000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'ohio-crossing', year: 1981, name: 'Ohio Crossing', era: 'Atari 2600', building: 'Giant crosswalk sign', color: '#ffcc00', status: 'hidden', maxScore: 10000, ticketsPerPoint: 0.2, scoreOrder: 'high' },
  { id: 'barrel-brainrot', year: 1983, name: 'Barrel Brainrot', era: '1980s home computer', building: 'Construction tower', color: '#c06a2b', status: 'hidden', maxScore: 100000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'ohio-dodge', year: 1982, name: 'Ohio Dodge', era: '1980s neon vector', building: 'Wobbly skyscraper', color: '#00e5ff', status: 'hidden', maxScore: 10000, ticketsPerPoint: 0.2, scoreOrder: 'high' },
  { id: 'block-rot', year: 1989, name: 'Block Rot', era: '1989 Game Boy', building: 'Tower of stacked blocks', color: '#8bac0f', status: 'hidden', maxScore: 100000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'mewing-memory', year: 1991, name: 'Mewing Memory', era: '1990s 16-bit', building: 'Mirror house', color: '#ff8ad8', status: 'hidden', maxScore: 10000, ticketsPerPoint: 0.2, scoreOrder: 'high' },
  { id: 'aura-farmer', year: 1998, name: 'Aura Farmer', era: 'Game Boy Color', building: 'Glowing barn', color: '#ffd166', status: 'hidden', maxScore: 1000000, ticketsPerPoint: 0.002, scoreOrder: 'high' },
  { id: 'brain-rot-quiz', year: 1995, name: 'Quiz Party', era: 'Windows 95 game show', building: 'Game show studio', color: '#008080', status: 'in-test', maxScore: 50, ticketsPerPoint: 1, scoreOrder: 'high', multiplayer: true, boards: false },
  { id: 'sigma-snake', year: 1999, name: 'Sigma Snake', era: 'Nokia phone', building: 'Snake tower', color: '#9bbc0f', status: 'hidden', maxScore: 1000, ticketsPerPoint: 1, scoreOrder: 'high' },
  // Makeover game: Free Style (small capped reward), Copy the Look, Style Challenge.
  { id: 'glow-up-salon', year: 2012, name: 'Glow Up Salon', era: '2010s mobile makeover', building: 'Sparkly salon with a giant hair dryer', color: '#ff8ad8', status: 'coming-soon', maxScore: 100, ticketsPerPoint: 1, scoreOrder: 'high' },
  // Balloon tower defense. Score = waves survived.
  { id: 'pop-defense', year: 2007, name: 'Pop Defense', era: '2000s Flash game', building: 'Balloon-covered fort', color: '#ff5c5c', status: 'coming-soon', maxScore: 100, ticketsPerPoint: 3, scoreOrder: 'high' },
  // Draw lines to send your team to capture towers. Solo vs computer, or 1-vs-1.
  { id: 'tower-takeover', year: 2014, name: 'Tower Takeover', era: '2010s mobile strategy', building: 'Three towers with flags', color: '#3d9bff', status: 'coming-soon', maxScore: 100, ticketsPerPoint: 2, scoreOrder: 'high', multiplayer: true },
  // Social deduction, 4-8 players, multiplayer only. Score = tasks done + win bonus.
  { id: 'whos-sus', year: 2018, name: "Who's Sus?", era: '2018 social deduction', building: 'Fanum Fry Factory', color: '#d7261e', status: 'coming-soon', maxScore: 40, ticketsPerPoint: 5, scoreOrder: 'high', multiplayer: true, boards: false },
  // Sandbox: no fail state; tickets come from fun challenges (score = challenges done).
  { id: 'brain-rot-sandbox', year: 2022, name: 'Brain Rot Sandbox', era: '2020s physics sandbox', building: 'Giant toy box with a trampoline', color: '#3cbf8a', status: 'coming-soon', maxScore: 50, ticketsPerPoint: 20, scoreOrder: 'high' },
  // Multiplayer, up to 6 (or solo against computer players). Score = % of the map.
  { id: 'turf-rizz', year: 2016, name: 'Turf Rizz', era: '2010s .io game', building: 'Patchwork turf tower', color: '#ff7a5c', status: 'coming-soon', maxScore: 100, ticketsPerPoint: 2, scoreOrder: 'high', multiplayer: true },
  // Multiplayer, 2 players.
  { id: 'rizz-four', year: 1974, name: 'Rizz Four', era: '1970s board game', building: 'Giant game board', color: '#2f4bff', status: 'in-test', maxScore: 25, ticketsPerPoint: 1, scoreOrder: 'high', multiplayer: true, boards: false },
  // Multiplayer on the Event Stage (no building of its own).
  { id: 'freeze-dance', year: 2026, name: 'Freeze Dance', era: 'Event Stage', building: 'Event Stage', color: '#b07cff', status: 'in-test', maxScore: 60, ticketsPerPoint: 1, scoreOrder: 'high', multiplayer: true, boards: false, onRing: false },
];

export const gameById = (id) => GAMES.find((g) => g.id === id);

// What a given player can do with a building.
export function buildingState(game, { isBeta = false } = {}) {
  if (!game || game.status === 'hidden') return 'none';
  if (game.status === 'released') return 'open';
  if (game.status === 'in-test') return isBeta ? 'test' : 'construction';
  return 'construction';
}

// Which leaderboard a score goes to: in-test games use a separate test board.
export const boardKind = (game) => (game.status === 'in-test' ? 'test' : 'live');

export function ticketsForScore(game, score) {
  if (!game || !Number.isFinite(score) || score <= 0) return 0;
  const capped = Math.min(score, game.maxScore);
  return Math.max(1, Math.floor(capped * game.ticketsPerPoint));
}
