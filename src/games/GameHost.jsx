import { useCallback, useEffect, useRef, useState } from 'react';
import { gameById } from '../config/games.js';
import { submitScore, topScores } from '../lib/api.js';
import FlappyNugget from './flappy-nugget/FlappyNugget.jsx';
import PlaceIcon from '../icons/PlaceIcon.jsx';
import FanumTax from './fanum-tax/FanumTax.jsx';
import AuraMaze from './aura-maze/AuraMaze.jsx';
import SigmaSnake from './sigma-snake/SigmaSnake.jsx';
import BlockRot from './block-rot/BlockRot.jsx';
import RizzReflex from './rizz-reflex/RizzReflex.jsx';
import MewingMemory from './mewing-memory/MewingMemory.jsx';
import GlowUpSalon from './glow-up-salon/GlowUpSalon.jsx';
import OhioDodge from './ohio-dodge/OhioDodge.jsx';
import SusInvaders from './sus-invaders/SusInvaders.jsx';
import OhioCrossing from './ohio-crossing/OhioCrossing.jsx';
import AuraFarmer from './aura-farmer/AuraFarmer.jsx';
import BarrelBrainrot from './barrel-brainrot/BarrelBrainrot.jsx';
import PopDefense from './pop-defense/PopDefense.jsx';
import TowerTakeover from './tower-takeover/TowerTakeover.jsx';
import SplatArt from './splat-art/SplatArt.jsx';
import TurfRizz from './turf-rizz/TurfRizz.jsx';

// Each game is a component with props { look, onEnd(score) }.
const GAME_COMPONENTS = {
  'flappy-nugget': FlappyNugget,
  'fanum-tax': FanumTax,
  'aura-maze': AuraMaze,
  'sigma-snake': SigmaSnake,
  'block-rot': BlockRot,
  'rizz-reflex': RizzReflex,
  'mewing-memory': MewingMemory,
  'glow-up-salon': GlowUpSalon,
  'ohio-dodge': OhioDodge,
  'sus-invaders': SusInvaders,
  'ohio-crossing': OhioCrossing,
  'aura-farmer': AuraFarmer,
  'barrel-brainrot': BarrelBrainrot,
  'pop-defense': PopDefense,
  'tower-takeover': TowerTakeover,
  'splat-art': SplatArt,
  'turf-rizz': TurfRizz,
};

const PERIODS = [['week', 'This week'], ['month', 'This month'], ['all', 'All time']];

function Results({ game, kid, score, onAgain, onExit }) {
  const [reward, setReward] = useState(null);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('week');
  const [board, setBoard] = useState([]);

  const sent = useRef(false);
  useEffect(() => {
    // Submit exactly once per round, even as the kid's profile updates.
    if (sent.current) return;
    sent.current = true;
    submitScore(kid.household, kid, game.id, score)
      .then(setReward)
      .catch((e) => setError(e.message));
  }, [game.id, kid, score]);
  useEffect(() => { if (reward || error) topScores(game.id, period).then(setBoard).catch(() => setBoard([])); }, [game.id, period, reward, error]);

  return (
    <div className="screen">
      <PlaceIcon id={game.id} size={72} />
      <h2>{score > 0 ? 'W run!' : 'Skill issue!'}</h2>
      <div className="code" style={{ fontSize: 56 }}>{score}</div>
      {reward?.tickets > 0 && <p className="pill" style={{ background: 'var(--mint)', color: '#003322' }}>+{reward.tickets} tickets</p>}
      {error && <p className="error">{error}</p>}
      <div className="panel">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h3>{game.status === 'in-test' ? 'Test leaderboard' : 'Leaderboard'}</h3>
        </div>
        <div className="row" role="tablist" style={{ margin: '10px 0' }}>
          {PERIODS.map(([id, label]) => (
            <button key={id} role="tab" aria-selected={period === id} className={`chip ${period === id ? 'on' : ''}`} onClick={() => setPeriod(id)}>{label}</button>
          ))}
        </div>
        <ol>{board.map((r, i) => <li key={i}>{r.nickname}: {r.score}</li>)}</ol>
        {board.length === 0 && <p className="muted">No scores yet. Be the first!</p>}
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button onClick={onAgain}>Play again</button>
        <button className="secondary" onClick={onExit}>Back to world</button>
      </div>
    </div>
  );
}

export default function GameHost({ gameId, kid, household, onExit }) {
  const game = gameById(gameId);
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(null);
  const onEnd = useCallback((s) => setScore(s), []);
  const Comp = GAME_COMPONENTS[gameId];

  if (!game || !Comp) {
    return (
      <div className="screen">
        {game && <PlaceIcon id={game.id} size={96} />}
        <h2>{game?.name || 'This game'} is still being built!</h2>
        <button onClick={onExit}>Back to world</button>
      </div>
    );
  }
  if (score != null) {
    return <Results game={game} kid={{ ...kid, household }} score={score}
      onAgain={() => { setScore(null); setRound((r) => r + 1); }} onExit={onExit} />;
  }
  return (
    <>
      <Comp key={round} look={kid.character} onEnd={onEnd} />
      <button className="ghost small" style={{ position: 'fixed', top: 12, left: 12 }} onClick={onExit}>Exit</button>
    </>
  );
}
