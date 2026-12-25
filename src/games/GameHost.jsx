import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { gameById } from '../config/games.js';
import { submitScore, topScores, updateKid } from '../lib/api.js';
import { canDuel, DUELS } from './duel/registry.js';
import FriendPicker from './duel/FriendPicker.jsx';
import PlaceIcon from '../icons/PlaceIcon.jsx';
import { EventGains } from '../screens/Events.jsx';
import { givePetXp } from '../lib/petcare.js';
import { petById } from '../config/stuff.js';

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
const GardenRot = lazy(() => import('./garden-rot/GardenRot.jsx'));
const BrainRotDrop = lazy(() => import('./brain-rot-drop/BrainRotDrop.jsx'));
const RizzLemonade = lazy(() => import('./rizz-lemonade/RizzLemonade.jsx'));
const DripCheck = lazy(() => import('./drip-check/DripCheck.jsx'));
const BlockBlitz = lazy(() => import('./block-blitz/BlockBlitz.jsx'));
const WobbleRun = lazy(() => import('./wobble-run/WobbleRun.jsx'));
const RizzBall = lazy(() => import('./rizz-ball/RizzBall.jsx'));
const DailyRot = lazy(() => import('./daily-rot/DailyRot.jsx'));
const MunchMath = lazy(() => import('./munch-math/MunchMath.jsx'));
const ISpy = lazy(() => import('./i-spy/ISpy.jsx'));
const OhioSurvivors = lazy(() => import('./ohio-survivors/OhioSurvivors.jsx'));
const KittyDollhouse = lazy(() => import('./kitty-dollhouse/KittyDollhouse.jsx'));
const FanumFarm = lazy(() => import('./fanum-farm/FanumFarm.jsx'));
const GoatTown = lazy(() => import('./goat-town/GoatTown.jsx'));
const MiniGolf = lazy(() => import('./mini-golf/MiniGolf.jsx'));
const MonsterIsland = lazy(() => import('./monster-island/MonsterIsland.jsx'));
const MechMayhem = lazy(() => import('./mech-mayhem/MechMayhem.jsx'));
const MowTown = lazy(() => import('./mow-town/MowTown.jsx'));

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
  'garden-rot': GardenRot,
  'brain-rot-drop': BrainRotDrop,
  'rizz-lemonade': RizzLemonade,
  'drip-check': DripCheck,
  'block-blitz': BlockBlitz,
  'wobble-run': WobbleRun,
  'rizz-ball': RizzBall,
  'daily-rot': DailyRot,
  'munch-math': MunchMath,
  'i-spy': ISpy,
  'ohio-survivors': OhioSurvivors,
  'kitty-dollhouse': KittyDollhouse,
  'fanum-farm': FanumFarm,
  'goat-town': GoatTown,
  'mini-golf': MiniGolf,
  'monster-island': MonsterIsland,
  'mech-mayhem': MechMayhem,
  'mow-town': MowTown,
};

const PERIODS = [['week', 'This week'], ['month', 'This month'], ['all', 'All time']];

function Results({ game, kid, score, onAgain, onExit, extra }) {
  const [reward, setReward] = useState(null);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('week');
  const [board, setBoard] = useState([]);
  const [petNote, setPetNote] = useState(null);

  const sent = useRef(false);
  useEffect(() => {
    // Submit exactly once per round, even as the kid's profile updates.
    if (sent.current) return;
    sent.current = true;
    submitScore(kid.household, kid, game.id, score)
      .then(setReward)
      .catch((e) => setError(e.message));
    // your pet earns XP for playing with you
    const pet = kid.gear?.pet;
    if (pet) {
      givePetXp(kid.household, kid, pet, 'game', kid.petXp).then((r) => {
        if (r.gained) setPetNote({ name: kid.petNames?.[pet] || petById(pet)?.name, gained: r.gained, levelUp: r.levelUp });
      });
    }
  }, [game.id, kid, score]);
  useEffect(() => { if (reward || error) topScores(game.id, period).then(setBoard).catch(() => setBoard([])); }, [game.id, period, reward, error]);

  return (
    <div className="screen">
      <PlaceIcon id={game.id} size={72} />
      <h2>{score > 0 ? 'W run!' : 'Skill issue!'}</h2>
      <div className="code" style={{ fontSize: 56 }}>{score}</div>
      {reward?.tickets > 0 && <p className="pill" style={{ background: 'var(--mint)', color: '#003322' }}>+{reward.tickets} tickets</p>}
      {reward?.petBonus > 0 && <p className="pill" style={{ background: '#ffe9b0', color: '#3a2a00' }}>🐾 +{reward.petBonus} buddy bonus</p>}
      {petNote && <p className="pill" style={{ background: '#e8dcff', color: '#2a1050' }}>🐾 {petNote.name} +{petNote.gained} XP{petNote.levelUp ? ` · LEVEL ${petNote.levelUp.lv}! New trick: ${petNote.levelUp.trick?.emoji} ${petNote.levelUp.trick?.name}` : ''}</p>}
      <EventGains events={reward?.events} />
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
      {extra && <div className="row" style={{ justifyContent: 'center' }}>{extra}</div>}
      <div className="row" style={{ justifyContent: 'center' }}>
        <button onClick={onAgain}>Play again</button>
        <button className="secondary" onClick={onExit}>Back to world</button>
      </div>
    </div>
  );
}

// Level games: pick a level; beating one opens the next (saved per kid).
function LevelPicker({ game, unlocked, onPick, onExit }) {
  const names = game.levelNames || [];
  return (
    <div className="screen">
      <PlaceIcon id={game.id} size={72} />
      <h2>{game.name}</h2>
      <p className="muted">Beat a level to open the next one.</p>
      <div className="level-grid">
        {Array.from({ length: game.levels }, (_, i) => {
          const open = i <= unlocked;
          return (
            <button key={i} className={`chip level-chip${open ? '' : ' locked'}`} disabled={!open} onClick={() => onPick(i)}>
              <b>{open ? i + 1 : '🔒'}</b>
              {names[i] && <span className="small">{names[i]}</span>}
              {i < unlocked && <span className="small">⭐</span>}
            </button>
          );
        })}
      </div>
      <button className="secondary" onClick={onExit}>Back to world</button>
    </div>
  );
}

// Games with a live mode ask first: the computer, or a friend live?
function ModePicker({ game, onSolo, onLive, onExit }) {
  const modes = DUELS[game.id]?.modes || [{ id: 'vs', label: 'Play a friend live', emoji: '🆚' }];
  return (
    <div className="screen">
      <PlaceIcon id={game.id} size={72} />
      <h2>{game.name}</h2>
      <div className="duel-modes">
        <button onClick={onSolo}><span style={{ fontSize: 40 }}>🤖</span>Play the computer</button>
        {modes.map((m) => <button key={m.id} onClick={() => onLive(m.id)}><span style={{ fontSize: 40 }}>{m.emoji}</span>{m.label}</button>)}
      </div>
      <button className="secondary" onClick={onExit}>Back to world</button>
    </div>
  );
}

export default function GameHost({ gameId, kid, household, onExit, onDuel }) {
  const game = gameById(gameId);
  const [mode, setMode] = useState(canDuel(gameId) && onDuel ? null : 'solo');
  const [round, setRound] = useState(0);
  const [score, setScore] = useState(null);
  const [level, setLevel] = useState(null);
  const [beat, setBeat] = useState(null);
  const onEnd = useCallback((s) => setScore(s), []);
  const Comp = GAME_COMPONENTS[gameId];
  const best = useRef(kid.levels?.[gameId] || 0);
  const exitRef = useRef(null);
  const unlocked = game?.levels ? Math.min(game.levels - 1, Math.max(best.current, kid.levels?.[gameId] || 0)) : 0;
  const onBeat = useCallback((l) => {
    setBeat(l);
    if (l + 1 > best.current) {
      best.current = l + 1;
      updateKid(household, kid.id, { levels: { ...(kid.levels || {}), [gameId]: l + 1 } }).catch(() => {});
    }
  }, [household, kid.id, kid.levels, gameId]);

  if (!game || !Comp) {
    return (
      <div className="screen">
        {game && <PlaceIcon id={game.id} size={96} />}
        <h2>{game?.name || 'This game'} is still being built!</h2>
        <button onClick={onExit}>Back to world</button>
      </div>
    );
  }
  if (mode === null) return <ModePicker game={game} onSolo={() => setMode('solo')} onLive={(m) => setMode(`pick:${m}`)} onExit={onExit} />;
  if (mode?.startsWith('pick:')) return <FriendPicker gameId={gameId} kid={kid} household={household} onPick={(room, friend) => onDuel(room, friend, mode.slice(5))} onBack={() => setMode(null)} />;
  if (game.levels && level == null) {
    return <LevelPicker game={game} unlocked={unlocked} onPick={(l) => { setLevel(l); setBeat(null); setRound((r) => r + 1); }} onExit={onExit} />;
  }
  if (score != null) {
    const canNext = game.levels && beat === level && level + 1 < game.levels;
    return (
      <>
        <Results game={game} kid={{ ...kid, household }} score={score}
          onAgain={() => { setScore(null); setBeat(null); setRound((r) => r + 1); }} onExit={onExit}
          extra={game.levels && (
            <>
              {canNext && <button onClick={() => { setScore(null); setBeat(null); setLevel(level + 1); setRound((r) => r + 1); }}>Next level ▶</button>}
              <button className="secondary" onClick={() => { setScore(null); setLevel(null); }}>Pick a level</button>
            </>
          )} />
      </>
    );
  }
  return (
    <>
      <Suspense fallback={<div className="screen"><PlaceIcon id={game.id} size={96} /><h2>Loading {game.name}…</h2></div>}>
        <Comp key={round} look={kid.character} kidId={kid.id} kid={kid} household={household} onEnd={onEnd} level={level ?? 0} onBeat={onBeat} exitRef={exitRef} />
      </Suspense>
      {/* a game can take over Exit (to save and pay out first) by setting exitRef */}
      <button className="ghost small game-exit" onClick={() => (exitRef.current ? exitRef.current(onExit) : onExit())}>Exit</button>
    </>
  );
}
