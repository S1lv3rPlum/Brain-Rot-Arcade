// Games you can play live, 1 vs 1, against a friend.
import * as turf from './turf.js';
import * as tower from './tower.js';
import { TurfDuelView, TowerDuelView } from './views.jsx';
import { decode as turfDecode } from './turf.js';
import { percent } from '../turf-rizz/engine.js';
import { RACES, makeRace } from './race.jsx';

export const DUELS = {
  'turf-rizz': {
    ...turf,
    View: TurfDuelView,
    tie: (s) => s.phase === 'done' && !s.winner,
    forfeit: (s, stay) => {
      const g = turfDecode(s);
      return { ...s, phase: 'done', forfeit: true, winner: stay, pct: s.seats.map((_, i) => Math.round(percent(g, i + 1) * 10) / 10) };
    },
    summary: (s, me, names) => s.pct ? `${names[0]}: ${s.pct[0]}% · ${names[1]}: ${s.pct[1]}% of the map` : '',
  },
  'tower-takeover': {
    ...tower,
    View: TowerDuelView,
    tie: (s) => s.phase === 'done' && !s.winnerKid,
    forfeit: (s, stay) => ({ ...s, phase: 'done', forfeit: true, winnerKid: stay }),
  },
};

// Race mode: same puzzle on both devices, live scores.
for (const id of Object.keys(RACES)) DUELS[id] = makeRace(id);

export const canDuel = (gameId) => !!DUELS[gameId];
