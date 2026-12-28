// The games list. Change a game's `status` here, merge the pull request,
// and the deploy updates the world:
//   'coming-soon' -> construction site for everyone
//   'in-test'     -> open for beta testers only (test leaderboard)
//   'released'    -> open for everyone
//   'hidden'      -> not shown at all (future ideas)
//
// `maxScore` is a sanity cap the server uses to reject impossible scores.
// `ticketsPerPoint` turns a score into tickets.
// `slot`: the game's fixed spot. Slots 0-15 are the inner games ring, 16-35 the
// outer one, both clockwise from north. New games take a free slot (empty slots
// show as "Future game" lots). `year` is the era the game is styled after.
// `multiplayer`: played in a room with friends. `boards: false`: no leaderboard
// (multiplayer points are for playing and winning). `onRing: false`: no building.
// `link`: opens another website in a new tab instead of a game here.
// `scoreOrder`: 'high' = bigger is better, 'low' = smaller is better (reaction time).

export const GAMES = [
  // Renee's own game on its own website: the building opens it in a new tab.
  { id: 'mega-ninja', slot: 17, year: 1990, name: 'Mega-Ninja', era: "Leroy's Ninja Adventure", building: 'Ninja dojo', color: '#2b2d42', status: 'released', link: 'https://s1lv3rplum.github.io/Mega-Ninja/', boards: false, maxScore: 0, ticketsPerPoint: 0, scoreOrder: 'high' },
  { id: 'flappy-nugget', slot: 13, year: 2013, name: 'Flappy Nugget', era: '2013 mobile', building: 'Tower of french fry pipes', color: '#f5b83d', status: 'released', maxScore: 500, ticketsPerPoint: 2, scoreOrder: 'high' },
  { id: 'aura-maze', slot: 3, year: 1980, name: 'Aura Maze', era: '1980 arcade', building: 'Glowing arcade cabinet', color: '#3d6bff', status: 'released', maxScore: 200000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'aura-army', slot: 29, year: 2021, name: 'Aura Army', era: '2020s mobile 3D', building: 'Castle gate', color: '#ff5c8a', status: 'released', maxScore: 3000, ticketsPerPoint: 0.1, scoreOrder: 'high' , levels: 10, levelNames: ['Aura Academy', 'Rizz Road', 'Gyatt Gorge', 'Sigma Summit', 'Ohio Outskirts', 'Skibidi Speedway', 'Fanum Fields', 'Mewing Mountains', 'Brain Rot Boulevard', 'Final Aura'] },
  { id: 'fanum-tax', slot: 6, year: 1985, name: 'Fanum Tax', era: '1980s 8-bit', building: 'Giant fry box', color: '#e8402f', status: 'released', maxScore: 5000, ticketsPerPoint: 1, scoreOrder: 'high' },
  { id: 'splat-art', slot: 15, year: 2003, name: 'Splat Art', era: '2000s Flash game', building: 'Paint-splattered studio', color: '#9b5cff', status: 'released', maxScore: 100, ticketsPerPoint: 1.5, scoreOrder: 'high' },
  { id: 'black-hole-rizz', slot: 34, year: 2024, name: 'Black Hole Rizz', era: 'Modern 3D', building: 'Giant hole with a warning sign', color: '#222244', status: 'released', maxScore: 20000, ticketsPerPoint: 0.12, scoreOrder: 'high' , levels: 6, levelNames: ['Tiny Town', 'Snack City', 'Rival Rush', 'Skyscraper Strip', 'Ohio Metro', 'Galaxy City'] },
  { id: 'nugget-kart', slot: 11, year: 1997, name: 'Nugget Kart', era: '1990s PlayStation', building: 'Racetrack stadium', color: '#2fbf71', status: 'released', maxScore: 10000, ticketsPerPoint: 0.3, scoreOrder: 'high' , levels: 8, levelNames: ['Ohio Highway', 'Cafeteria Chaos', 'Mall Rush', 'Nugget Factory', 'Skibidi Sewers', 'Rainbow Rizz Road', 'Galaxy Brain Speedway', 'Ohio Volcano'] },
  { id: 'rizz-reflex', slot: 1, year: 1972, name: 'Rizz Reflex', era: '1970s Pong', building: 'Stage with a spotlight', color: '#ffffff', status: 'released', maxScore: 1000, ticketsPerPoint: 0.2, scoreOrder: 'low' },
  { id: 'sus-invaders', slot: 2, year: 1978, name: 'Sus Invaders', era: '1978 arcade', building: 'Flying saucer', color: '#3cff6a', status: 'released', maxScore: 100000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'ohio-crossing', slot: 4, year: 1981, name: 'Ohio Crossing', era: 'Atari 2600', building: 'Giant crosswalk sign', color: '#ffcc00', status: 'released', maxScore: 10000, ticketsPerPoint: 0.2, scoreOrder: 'high' },
  { id: 'barrel-brainrot', slot: 7, year: 1983, name: 'Barrel Brainrot', era: '1980s home computer', building: 'Construction tower', color: '#c06a2b', status: 'released', maxScore: 100000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'ohio-dodge', slot: 5, year: 1982, name: 'Ohio Dodge', era: '1980s neon vector', building: 'Wobbly skyscraper', color: '#00e5ff', status: 'released', maxScore: 10000, ticketsPerPoint: 0.2, scoreOrder: 'high' },
  { id: 'block-rot', slot: 8, year: 1989, name: 'Block Rot', era: '1989 Game Boy', building: 'Tower of stacked blocks', color: '#8bac0f', status: 'released', maxScore: 100000, ticketsPerPoint: 0.02, scoreOrder: 'high' },
  { id: 'mewing-memory', slot: 9, year: 1991, name: 'Mewing Memory', era: '1990s 16-bit', building: 'Mirror house', color: '#ff8ad8', status: 'released', maxScore: 10000, ticketsPerPoint: 0.08, scoreOrder: 'high' },
  { id: 'aura-farmer', slot: 12, year: 1998, name: 'Aura Farmer', era: 'Game Boy Color', building: 'Glowing barn', color: '#ffd166', status: 'released', maxScore: 200000, ticketsPerPoint: 0.012, scoreOrder: 'high' },
  { id: 'brain-rot-quiz', slot: 10, year: 1995, name: 'Quiz Party', era: 'Windows 95 game show', building: 'Game show studio', color: '#008080', status: 'released', maxScore: 50, ticketsPerPoint: 1, scoreOrder: 'high', multiplayer: true, boards: false },
  { id: 'sigma-snake', slot: 14, year: 1999, name: 'Sigma Snake', era: 'Nokia phone', building: 'Snake tower', color: '#9bbc0f', status: 'released', maxScore: 1000, ticketsPerPoint: 1, scoreOrder: 'high' },
  // Makeover game: Free Style (small capped reward), Copy the Look, Style Challenge.
  { id: 'glow-up-salon', slot: 19, year: 2012, name: 'Glow Up Salon', era: '2010s mobile makeover', building: 'Sparkly salon with a giant hair dryer', color: '#ff8ad8', status: 'released', maxScore: 100, ticketsPerPoint: 1, scoreOrder: 'high' },
  // Balloon tower defense. Score = layers popped + 50 a wave.
  { id: 'pop-defense', slot: 16, year: 2007, name: 'Pop Defense', era: '2000s Flash game', building: 'Balloon-covered fort', color: '#ff5c5c', status: 'released', maxScore: 20000, ticketsPerPoint: 0.1, scoreOrder: 'high' },
  // Drag to send your team to capture towers. Solo vs computer (1-vs-1 later).
  { id: 'tower-takeover', slot: 21, year: 2014, name: 'Tower Takeover', era: '2010s mobile strategy', building: 'Three towers with flags', color: '#3d9bff', status: 'released', maxScore: 1000, ticketsPerPoint: 0.3, scoreOrder: 'high', levels: 8, levelNames: ['First Flags', 'Side Roads', 'Two Rivals', 'Twin Bridges', 'Three Kings', 'The Ring', 'Crossroads', 'Final Fortress'] },
  // Social deduction, 4-8 players, multiplayer only. Score = tasks done + win bonus.
  { id: 'whos-sus', slot: 26, year: 2018, name: "Who's Sus?", era: '2018 social deduction', building: 'Fanum Fry Factory', color: '#d7261e', status: 'released', maxScore: 40, ticketsPerPoint: 5, scoreOrder: 'high', multiplayer: true, boards: false },
  // Original cat hero platformer (Game Boy Color style). 3 levels, Big Dog boss.
  // Original lawn defense: plant defenders, pop the Brain Rots. 3 worlds x 5 levels, unlocked one by one.
  { id: 'garden-rot', slot: 22, year: 2009, name: 'Garden Rot', era: '2009 lawn defense', building: 'Garden shed with a giant sunflower', color: '#5bd15b', status: 'released', maxScore: 3000, ticketsPerPoint: 0.1, scoreOrder: 'high', levels: 15, levelNames: ['Backyard', 'Night Park', 'Pool Party'].flatMap((w) => [1, 2, 3, 4, 5].map((n) => `${w} ${n}`)) },
  { id: 'cat-burglar', slot: 18, year: 1999, name: 'Cat Burglar', era: 'Game Boy Color', building: 'Moonlit rooftop with a cat flag', color: '#7a5cff', status: 'released', maxScore: 10000, ticketsPerPoint: 0.1, scoreOrder: 'high', levels: 8, levelNames: ['Rooftop Run', 'Chimney Hop', 'Clock Tower', "Big Dog's Roof", 'Laundry Lines', 'Skylight Sneak', 'Neon Billboard', 'Big Dog Returns'] },
  // Photo safari: snap the Brain Rot Buddies (late-90s console style).
  { id: 'brain-rot-snap', slot: 20, year: 1999, name: 'Brain Rot Snap', era: 'Late-90s console', building: 'Safari jeep with a giant camera', color: '#3cbf8a', status: 'released', maxScore: 20000, ticketsPerPoint: 0.04, scoreOrder: 'high' , levels: 6, levelNames: ['First Ride', 'Buddy Collector', 'River Rush', 'Silly Season', 'Night Safari', 'Full Album'] },
  // Sandbox: no fail state; 10 points per challenge done (5 challenges).
  { id: 'brain-rot-sandbox', slot: 31, year: 2022, name: 'Brain Rot Sandbox', era: '2020s physics sandbox', building: 'Giant toy box with a trampoline', color: '#3cbf8a', status: 'released', maxScore: 50, ticketsPerPoint: 2, scoreOrder: 'high' },
  // Solo against computer players for now. Score = most % of the map owned.
  { id: 'turf-rizz', slot: 24, year: 2016, name: 'Turf Rizz', era: '2010s .io game', building: 'Patchwork turf tower', color: '#ff7a5c', status: 'released', maxScore: 100, ticketsPerPoint: 3, scoreOrder: 'high' },
  // 2020s batch 1 (in test first).
  { id: 'brain-rot-drop', year: 2023, name: 'Brain Rot Drop', era: '2020s merge game', building: 'Giant glass jar full of balls', color: '#ff7ad8', status: 'released', maxScore: 6000, ticketsPerPoint: 0.05, scoreOrder: 'high' },
  { id: 'rizz-lemonade', year: 2024, name: 'Rizz Lemonade', era: '2020s cozy tycoon', building: 'Striped lemonade stand', color: '#ffd23d', status: 'released', maxScore: 2000, ticketsPerPoint: 0.15, scoreOrder: 'high' },
  { id: 'drip-check', year: 2024, name: 'Drip Check', era: '2020s dress-up contest', building: 'Runway with a spotlight', color: '#c9a0ff', status: 'released', maxScore: 1000, ticketsPerPoint: 0.3, scoreOrder: 'high' },
  // 2020s batch 2 (in test first).
  { id: 'block-blitz', year: 2023, name: 'Block Blitz', era: '2020s block puzzle', building: 'Stack of glossy jelly blocks', color: '#5a7cff', status: 'released', maxScore: 4000, ticketsPerPoint: 0.06, scoreOrder: 'high' },
  { id: 'wobble-run', year: 2020, name: 'Wobble Run', era: '2020 party royale', building: 'Bouncy obstacle tower', color: '#ff9fe0', status: 'released', maxScore: 1000, ticketsPerPoint: 0.25, scoreOrder: 'high' },
  { id: 'rizz-ball', year: 2021, name: 'Rizz Ball', era: '2020s car soccer', building: 'Neon stadium with a giant ball', color: '#3cb4ff', status: 'released', maxScore: 1200, ticketsPerPoint: 0.2, scoreOrder: 'high', levels: 6, levelNames: ['Sleepy Sloth', 'Fanum Fox', 'Ohio Owl', 'Gyatt Gator', 'Sigma Shark', 'Skibidi Supreme'] },
  // 2020s batch 3 (in test first).
  { id: 'daily-rot', year: 2021, name: 'Daily Rot', era: '2021 daily word puzzle', building: 'Newspaper stand with letter tiles', color: '#3cbf6a', status: 'released', maxScore: 1050, ticketsPerPoint: 0.2, scoreOrder: 'high' },
  { id: 'munch-math', year: 2024, name: 'Munch Math', era: '2020s learning app', building: 'Snack truck with a hungry buddy', color: '#8a6cff', status: 'released', maxScore: 300, ticketsPerPoint: 0.8, scoreOrder: 'high', levels: 12, levelNames: ['Add to 5', 'Add to 10', 'Take away in 10', 'Plus & minus to 10', 'Add to 20', 'Take away in 20', 'Plus & minus to 20', 'Adding tens', 'Big numbers', 'Times 2, 5, 10', 'Times to 5 × 5', 'Sharing (÷)'] },
  { id: 'ohio-survivors', year: 2022, name: 'Ohio Survivors', era: '2022 survivor roguelite', building: 'Spooky Ohio farmhouse', color: '#4be07a', status: 'released', maxScore: 3000, ticketsPerPoint: 0.1, scoreOrder: 'high' },
  { id: 'i-spy', year: 2022, name: 'I Spy Rot', era: '2020s hidden-object app', building: 'Giant magnifying glass', color: '#ffb02e', status: 'released', maxScore: 240, ticketsPerPoint: 1, scoreOrder: 'high', levels: 9, levelNames: ['Toy Pile', 'Beach Day', 'Snack Pile', 'Space Trip', 'Kitchen Chaos', 'Brain Rot Pile', 'Arcade Park', 'Mega Pile', 'Night Park'] },
  { id: 'kitty-dollhouse', year: 2025, name: 'Kitty Dollhouse', era: '2020s cozy dollhouse app', building: 'Pink dollhouse with a cat-ear roof', color: '#ff9fc8', status: 'released', maxScore: 100, ticketsPerPoint: 1, scoreOrder: 'high' },
  { id: 'mow-town', year: 2019, name: 'Mow Town', era: 'Lawn mowing simulator', building: 'Garden shed with a riding mower out front', color: '#6fc24a', status: 'released', maxScore: 2000, ticketsPerPoint: 0.1, scoreOrder: 'high' },
  { id: 'mech-mayhem', year: 2026, name: 'Mech Mayhem', era: 'Mech battles vs robots and kaiju', building: 'Hangar with a giant mech peeking out', color: '#5a6476', status: 'released', maxScore: 3000, ticketsPerPoint: 0.1, scoreOrder: 'high' },
  { id: 'mini-golf', year: 1998, name: 'Sugar Rush Mini Golf', era: '1998 candy mini golf', building: 'Candy castle with a giant lollipop flag', color: '#ff8ad8', status: 'released', maxScore: 90, ticketsPerPoint: 1, scoreOrder: 'high' },
  { id: 'monster-island', year: 2012, name: 'Monster Melody Island', era: '2012 singing monster island', building: 'Island stage with a giant music note', color: '#7ad8ff', status: 'in-test', maxScore: 200, ticketsPerPoint: 0.5, scoreOrder: 'high' },
  { id: 'goat-town', year: 2014, name: 'Goat Town', era: '2014 goat chaos simulator', building: 'Giant wooden goat with a hay roof', color: '#d8c8a0', status: 'released', maxScore: 6000, ticketsPerPoint: 0.05, scoreOrder: 'high' },
  { id: 'fanum-farm', year: 2009, name: 'Fanum Farm', era: '2009 social farm + idle tycoon', building: 'Red barn with a giant fry silo', color: '#e8402f', status: 'released', maxScore: 80, ticketsPerPoint: 1, scoreOrder: 'high' },
  // Multiplayer, 2 players.
  { id: 'rizz-four', slot: 0, year: 1974, name: 'Rizz Four', era: '1970s board game', building: 'Giant game board', color: '#2f4bff', status: 'released', maxScore: 25, ticketsPerPoint: 1, scoreOrder: 'high', multiplayer: true, boards: false },
  // Multiplayer on the Event Stage (no building of its own).
  { id: 'freeze-dance', year: 2026, name: 'Freeze Dance', era: 'Event Stage', building: 'Event Stage', color: '#b07cff', status: 'released', maxScore: 60, ticketsPerPoint: 1, scoreOrder: 'high', multiplayer: true, boards: false, onRing: false },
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
  // Lower-is-better games (reaction time) pay more the further under the cap you are.
  const points = game.scoreOrder === 'low' ? game.maxScore - capped : capped;
  return Math.max(1, Math.floor(points * game.ticketsPerPoint));
}
