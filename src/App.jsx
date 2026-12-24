import { useEffect, useState } from 'react';
import { watchSession, startDeviceSession, watchKids, watchConfig } from './lib/api.js';
import { DEMO } from './lib/firebase.js';
import { load, save } from './lib/storage.js';
import { isOpenNow } from './lib/hours.js';
import Splash from './screens/Splash.jsx';
import Pairing from './screens/Pairing.jsx';
import WhoIsPlaying from './screens/WhoIsPlaying.jsx';
import CharacterBuilder from './screens/CharacterBuilder.jsx';
import World from './world/World.jsx';
import GameHost from './games/GameHost.jsx';
import DuelHost from './games/duel/DuelHost.jsx';
import ShopScreen from './screens/ShopScreen.jsx';
import HallOfFame from './screens/HallOfFame.jsx';
import MultiplayerHost from './games/multiplayer/MultiplayerHost.jsx';
import HomeShop from './screens/HomeShop.jsx';
import YardEditor from './house/YardEditor.jsx';
import GearShop from './screens/GearShop.jsx';
import { STUFF_SHOPS } from './config/stuff.js';
import { activeHoliday } from './config/holidays.js';
import HouseScreen from './house/HouseScreen.jsx';
import { gameById } from './config/games.js';
import { setOnline } from './lib/online.js';

export default function App() {
  const [started, setStarted] = useState(false);
  const [session, setSession] = useState(undefined);
  const [kids, setKids] = useState(null);
  const [kidId, setKidId] = useState(() => load('bra.kidId', null));
  const [editing, setEditing] = useState(false);
  const [gameId, setGameId] = useState(null);
  const [shopId, setShopId] = useState(null);
  const [houseId, setHouseId] = useState(null);
  const [config, setConfig] = useState(null);
  const [worldSpot, setWorldSpot] = useState('');
  const [duel, setDuel] = useState(null); // { gameId, room, friend, mode }

  useEffect(() => watchSession(setSession), []);
  useEffect(() => {
    if (started && session === null) startDeviceSession().catch(() => {});
  }, [started, session]);
  useEffect(() => (session?.household ? watchKids(session.household, setKids) : undefined), [session?.household]);
  useEffect(() => (session?.household ? watchConfig(setConfig) : undefined), [session?.household]);

  const kid = kids?.find((k) => k.id === kidId) || null;
  const pickKid = (id) => { setKidId(id); save('bra.kidId', id); };
  // Who's online: where this kid is right now (in a game, a house, a shop, or a decade of the world)
  const where = houseId ? `house:${houseId}` : duel ? `game:${duel.gameId}` : gameId ? `game:${gameId}` : shopId ? `shop:${shopId}` : `world:${worldSpot}`;
  const onlineId = kid?.character?.done ? kid.id : null;
  const hh = session?.household;
  useEffect(() => (onlineId && hh ? setOnline(onlineId, hh, where) : undefined), [onlineId, hh, where]);

  if (!started) return <Splash onStart={() => setStarted(true)} />;
  if (session === undefined || (session === null && !DEMO)) return <div className="screen"><h2>Loading…</h2></div>;
  if (!session.household) return <Pairing />;
  if (!kids || !config) return <div className="screen"><h2>Loading…</h2></div>;
  if (!isOpenNow(config.openHours)) {
    return (
      <div className="screen">
        <h1>Arcade closed</h1>
        <p className="muted">The arcade is closed right now. Come back during open hours!</p>
      </div>
    );
  }
  if (!kid) return <WhoIsPlaying kids={kids} household={session.household} onPick={pickKid} />;
  if (!kid.character?.done || editing) {
    return <CharacterBuilder kid={kid} household={session.household} onDone={() => setEditing(false)} />;
  }
  if (houseId) return <HouseScreen ownerId={houseId} kid={kid} household={session.household} onExit={() => setHouseId(null)} />;
  if (shopId === 'yard') return <YardEditor kid={kid} household={session.household} onExit={() => setShopId(null)} />;
  if (shopId === 'home-shop') return <HomeShop kid={kid} household={session.household} onExit={() => setShopId(null)} />;
  if (STUFF_SHOPS[shopId]) return <GearShop shopId={shopId} kid={kid} household={session.household} onExit={() => setShopId(null)} />;
  if (shopId === 'hall-of-fame') return <HallOfFame kid={kid} onExit={() => setShopId(null)} />;
  if (shopId) {
    return <ShopScreen shopId={shopId} kid={kid} household={session.household} onExit={() => setShopId(null)} holiday={activeHoliday(config?.holiday || 'auto')} />;
  }
  if (duel) {
    return <DuelHost key={duel.room} gameId={duel.gameId} room={duel.room} friend={duel.friend} mode={duel.mode} kid={kid} household={session.household}
      onExit={() => setDuel(null)} onSolo={() => { const g = duel.gameId; setDuel(null); setGameId(g); }} />;
  }
  if (gameId && gameById(gameId)?.multiplayer) {
    return <MultiplayerHost gameId={gameId} kid={kid} household={session.household} onExit={() => setGameId(null)} />;
  }
  if (gameId) {
    return <GameHost gameId={gameId} kid={kid} household={session.household} onExit={() => setGameId(null)}
      onDuel={(room, friend, mode) => { setDuel({ gameId, room, friend, mode }); setGameId(null); }} />;
  }
  return (
    <World
      kid={kid}
      household={session.household}
      config={config}
      onPlay={(id, live) => (live?.room ? setDuel({ gameId: id, room: live.room, friend: live.friend }) : setGameId(id))}
      onEnterShop={setShopId}
      onEnterHouse={setHouseId}
      onEditCharacter={() => setEditing(true)}
      onSwitchPlayer={() => pickKid(null)}
      onWhere={setWorldSpot}
    />
  );
}
