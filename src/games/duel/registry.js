// Games you can play live, 1 vs 1, against a friend.
import * as turf from './turf.js';
import * as tower from './tower.js';
import { TurfDuelView, TowerDuelView, BallDuelView } from './views.jsx';
import * as ball from './ball.js';
import { decode as turfDecode } from './turf.js';
import { percent } from '../turf-rizz/engine.js';
import { RACES, makeRace } from './race.jsx';
import * as ohio from './ohio.js';
import * as goat from './goat.js';
import * as mech from './mech.js';
import * as mow from './mow.js';
import MowLiveView from './MowLiveView.jsx';
import MechLiveView from './MechLiveView.jsx';
import GoatLiveView from './GoatLiveView.jsx';
import OhioCoopView from './OhioCoopView.jsx';
import * as golf from './golf.js';
import GolfLiveView from './GolfLiveView.jsx';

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

DUELS['rizz-ball'] = {
  ...ball,
  View: BallDuelView,
  // two ways to play: shown as separate buttons at the building
  modes: [
    { id: 'vs', label: 'Play a friend live', emoji: '🆚' },
    { id: 'team', label: 'Team up vs the computer', emoji: '🤝' },
  ],
};

// Ohio Survivors: team up and survive together
DUELS['ohio-survivors'] = {
  ...ohio,
  View: OhioCoopView,
  modes: [{ id: 'team', label: 'Team up with a friend', emoji: '🤝' }],
};

// Goat Town: two goats, one town
DUELS['goat-town'] = {
  ...goat,
  View: GoatLiveView,
  modes: [{ id: 'team', label: 'Goat around with a friend', emoji: '🐐' }],
};

// Mech Mayhem: mech vs mech, or team up against the robots
DUELS['mech-mayhem'] = {
  ...mech,
  View: MechLiveView,
  modes: [{ id: 'vs', label: '1v1 mech battle', emoji: '⚔️' }, { id: 'team', label: 'Team up vs robots', emoji: '🤝' }],
};

// Mow Town: two mowers, one lawn (pick which lawn)
DUELS['mow-town'] = { ...mow, View: MowLiveView, modes: mow.MODES };

// Race mode: same puzzle on both devices, live scores.
for (const id of Object.keys(RACES)) DUELS[id] = makeRace(id);

export const canDuel = (gameId) => !!DUELS[gameId];

// Sugar Rush Mini Golf: take turns on the same 9 holes
DUELS['mini-golf'] = {
  ...golf,
  View: GolfLiveView,
  modes: [{ id: 'vs', label: 'Putt with a friend live', emoji: '⛳' }],
};
