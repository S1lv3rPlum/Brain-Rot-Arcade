// Multiplayer games: game logic plus the screen each player sees.
import * as rizzFour from '../rizz-four/engine.js';
import RizzFourView from '../rizz-four/RizzFour.jsx';
import * as quiz from '../quiz-party/engine.js';
import QuizPartyView from '../quiz-party/QuizParty.jsx';
import * as freeze from '../freeze-dance/engine.js';
import FreezeDanceView from '../freeze-dance/FreezeDance.jsx';
import * as sus from '../whos-sus/engine.js';
import WhosSusView from '../whos-sus/WhosSus.jsx';

export const MULTIPLAYER = {
  'rizz-four': {
    ...rizzFour,
    View: RizzFourView,
    isPlayer: (s, id) => s.seats?.includes(id),
    won: (s, id) => s.winner === id,
  },
  'brain-rot-quiz': {
    ...quiz,
    View: QuizPartyView,
    isPlayer: (s, id) => id in (s.scores || {}),
    won: (s, id) => !!s.winners?.includes(id),
  },
  'freeze-dance': {
    ...freeze,
    View: FreezeDanceView,
    isPlayer: (s, id) => !!s.in?.includes(id),
    won: (s, id) => !!s.winners?.includes(id),
  },
  'whos-sus': {
    ...sus,
    View: WhosSusView,
    isPlayer: (s, id) => !!s.in?.includes(id),
    won: (s, id) => !!s.winners?.includes(id),
  },
};
