import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { gameById } from '../config/games.js';
import { submitScore, topScores } from '../lib/api.js';
import PlaceIcon from '../icons/PlaceIcon.jsx';

// Games load only when a kid opens one, so the arcade starts faster.
const FlappyNugget = lazy(() => import('./flappy-nugget/FlappyNugget.jsx'));
const FanumTax = lazy(() => import('./fanum-tax/FanumTax.jsx'));
const AuraMaze = lazy(() => import('./aura-maze/AuraMaze.jsx'));
const SigmaSnake = lazy(() => import('./sigma-snake/SigmaSnake.jsx'));
const BlockRot = lazy(() => import('./block-rot/BlockRot.jsx'));
const RizzReflex = lazy(() => import('./rizz-reflex/RizzReflex.jsx'));
const MewingMemory = lazy(() => import('./mewing-memory/MewingMemory.jsx'));
const GlowUpSalon = lazy(() => import('./glow-up-salon/GlowUpSalon.jsx'));
const OhioDodge = lazy(() => import('./ohio-dodge/OhioDodge.jsx'));
const SusInvaders = lazy(() => import('./sus-invaders/SusInvaders.jsx'));
const OhioCrossing = lazy(() => import('./ohio-crossing/OhioCrossing.jsx'));
const AuraFarmer = lazy(() => import('./aura-farmer/AuraFarmer.jsx'));
const BarrelBrainrot = lazy(() => import('./barrel-brainrot/BarrelBrainrot.jsx'));
const PopDefense = lazy(() => import('./pop-defense/PopDefense.jsx'));
const TowerTakeover = lazy(() => import('./tower-takeover/TowerTakeover.jsx'));
const SplatArt = lazy(() => import('./splat-art/SplatArt.jsx'));
const TurfRizz = lazy(() => import('./turf-rizz/TurfRizz.jsx'));
const BlackHoleRizz = lazy(() => import('./black-hole-rizz/BlackHoleRizz.jsx'));
const AuraArmy = lazy(() => import('./aura-army/AuraArmy.jsx'));
const BrainRotSandbox = lazy(() => import('./brain-rot-sandbox/BrainRotSandbox.jsx'));
const CatBurglar = lazy(() => import('./cat-burglar/CatBurglar.jsx'));
const BrainRotSnap = lazy(() => import('./brain-rot-snap/BrainRotSnap.jsx'));
const NuggetKart = lazy(() => import('./nugget-kart/NuggetKart.jsx'));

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
  'black-hole-rizz': BlackHoleRizz,
  'aura-army': AuraArmy,
  'brain-rot-sandbox': BrainRotSandbox,
  'cat-burglar': CatBurglar,
  'brain-rot-snap': BrainRotSnap,
  'nugget-kart': NuggetKart,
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
      <Suspense fallback={<div className="screen"><PlaceIcon id={game.id} size={96} /><h2>Loading {game.name}…</h2></div>}>
        <Comp key={round} look={kid.character} onEnd={onEnd} />
      </Suspense>
      <button className="ghost small" style={{ position: 'fixed', top: 12, left: 12 }} onClick={onExit}>Exit</button>
    </>
  );
}
