// The Home Shop: furniture, wallpaper and floors, house styles, and floor
// upgrades. Outside styles preview on your own house.
import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import HouseExterior from '../house/HouseExterior.jsx';
import { Piece } from '../house/Furniture.jsx';
import { LawnPiece } from '../house/Lawn.jsx';
import { wallpaperTexture, floorTexture } from '../house/textures.js';
import {
  HOME_CATEGORIES, homeKey, homeItem, checkHomeBuy, ownsHome, piecesOwned, fullHouse, floorsOwned, lawnOwned,
} from '../config/home.js';
import { auraLevel } from '../config/catalog.js';
import { buyHomeItem, updateKid, authMessage } from '../lib/api.js';
import { sfx } from '../lib/sound.js';
import PlaceIcon from '../icons/PlaceIcon.jsx';

const GROUPS = [
  { id: 'inside', name: 'Inside', cats: ['furniture', 'wallpaper', 'floor'] },
  { id: 'outside', name: 'Outside', cats: ['layout', 'roof', 'wall', 'paint', 'door', 'yard'] },
  { id: 'lawn', name: 'Lawn', cats: ['lawn'] },
  { id: 'upgrade', name: 'Bigger house', cats: ['upgrade'] },
];

function Spin({ children, speed = 0.5 }) {
  const g = useRef();
  useFrame((_, dt) => { if (g.current) g.current.rotation.y += dt * speed; });
  return <group ref={g}>{children}</group>;
}

// Pulls back for taller houses.
function HouseCamera({ floors }) {
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }) => {
    target.set(0, 3.6 + floors * 1.3, 8.5 + floors * 1.6);
    camera.position.lerp(target, 0.08);
    camera.lookAt(0, 0.6 + floors * 0.9, 0);
  });
  return null;
}

function Swatch({ cat, id }) {
  const isPaper = cat === 'wallpaper';
  const wall = wallpaperTexture(isPaper ? id : 'plain', 2, 1);
  const floor = floorTexture(isPaper ? 'wood' : id, 2, 2);
  return (
    <group position={[0, -0.6, -0.4]} rotation={[0, -0.6, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2.4, 2.4]} /><meshStandardMaterial map={floor} /></mesh>
      <mesh position={[0, 1, -1.2]}><planeGeometry args={[2.4, 2]} /><meshStandardMaterial map={wall} /></mesh>
      <mesh position={[-1.2, 1, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[2.4, 2]} /><meshStandardMaterial map={wall} /></mesh>
    </group>
  );
}

export default function HomeShop({ kid, household, onExit }) {
  const inventory = useMemo(() => kid.inventory || [], [kid.inventory]);
  const house = fullHouse(kid.house);
  const wallet = { tickets: kid.tickets || 0, aura: auraLevel(kid.lifetimeTickets || 0), inventory, furniture: kid.furniture || {}, lawn: kid.lawn || {} };
  const [group, setGroup] = useState('inside');
  const [cat, setCat] = useState('furniture');
  const [pick, setPick] = useState(null); // item key
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const category = HOME_CATEGORIES.find((c) => c.id === cat);
  const selected = pick ? homeItem(pick) : null;
  const outside = GROUPS[1].cats.includes(cat) || cat === 'upgrade';

  // Preview: your house with the picked outside option tried on.
  const preview = useMemo(() => {
    if (!selected) return house;
    if (selected.cat === 'yard') return { ...house, yard: [...new Set([...house.yard, selected.id])] };
    if (selected.cat === 'upgrade') return { ...house, floors: selected.id === 'floors-3' ? 3 : 2 };
    if (category?.field && !category.room) return { ...house, [category.field]: selected.id };
    return house;
  }, [selected, house, category]);

  const run = async (fn, okText) => {
    setBusy(true);
    setMsg('');
    try {
      await fn();
      if (okText) { sfx.win(); setMsg(okText); }
    } catch (e) {
      setMsg(authMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const saveHouse = (next) => updateKid(household, kid.id, { house: next });
  const use = (item) => {
    if (item.cat === 'yard') {
      const on = house.yard.includes(item.id);
      return run(() => saveHouse({ ...house, yard: on ? house.yard.filter((y) => y !== item.id) : [...house.yard, item.id] }), on ? 'Taken out of your yard' : 'Added to your yard!');
    }
    return run(() => saveHouse({ ...house, [category.field]: item.id }), `Your house has the ${item.name} now!`);
  };
  const buy = (item) => run(async () => {
    await buyHomeItem(household, kid, item.key);
    if (item.cat === 'upgrade') await saveHouse({ ...house, floors: Math.max(house.floors || 1, floorsOwned([...inventory, item.key])) });
    else if (item.cat === 'yard') await saveHouse({ ...house, yard: [...new Set([...house.yard, item.id])] });
    else if (category.field && !category.room) await saveHouse({ ...house, [category.field]: item.id });
  }, item.cat === 'lawn'
    ? `You got the ${item.name}! Walk up to your house and tap 🌳 to put it in your yard.`
    : item.cat === 'furniture'
    ? `You got the ${item.name}! Tap Decorate in your house to put it out.`
    : category?.room ? `You got ${item.name}! Pick it while decorating your house.` : `You got the ${item.name}!`);

  let action = null;
  if (selected) {
    const isFurniture = selected.cat === 'furniture' || selected.cat === 'lawn';
    const owned = isFurniture ? false : ownsHome(selected, inventory);
    const v = checkHomeBuy(selected, wallet);
    if (owned && selected.cat === 'upgrade') action = <button className="secondary" disabled>You have it</button>;
    else if (owned && category.room) action = <p className="muted">You have it. Pick it while decorating your house.</p>;
    else if (owned && selected.cat === 'yard') action = <button disabled={busy} onClick={() => use(selected)}>{house.yard.includes(selected.id) ? 'Take it out of my yard' : 'Put it in my yard'}</button>;
    else if (owned) action = house[category.field] === selected.id
      ? <button className="secondary" disabled>Your house has it</button>
      : <button disabled={busy} onClick={() => use(selected)}>Use it</button>;
    else action = v.ok
      ? <button disabled={busy} onClick={() => buy(selected)}>Buy for {v.cost.toLocaleString('en-US')} tickets{isFurniture ? ` (you have ${selected.cat === 'lawn' ? lawnOwned(wallet.lawn, selected.id) : piecesOwned(wallet.furniture, selected.id)})` : ''}</button>
      : <button className="secondary" disabled>{v.reason}</button>;
  }

  return (
    <div className="builder">
      <div className="stage">
        <Canvas camera={{ position: outside ? [0, 4.5, 9.5] : [0, 1.8, 4], fov: 40 }} shadows key={outside ? 'out' : 'in'}
          onCreated={({ camera }) => camera.lookAt(0, outside ? 1.6 : 0, 0)}>
          <color attach="background" args={['#3cbf8a']} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[4, 8, 6]} intensity={1.3} castShadow />
          {outside && <HouseCamera floors={preview.floors || 1} />}
          {outside && (
            <Spin speed={0.35}>
              <HouseExterior house={preview} color={kid.character?.color} />
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><circleGeometry args={[4.2, 40]} /><meshStandardMaterial color="#6cc24a" /></mesh>
            </Spin>
          )}
          {!outside && selected?.cat === 'furniture' && (
            <Spin><group position={[0, -0.7, 0]} scale={1.1}><Piece id={selected.id} /></group></Spin>
          )}
          {!outside && selected?.cat === 'lawn' && (
            <Spin><group position={[0, -0.7, 0]} scale={['swing-set', 'kiddie-pool', 'hammock', 'picnic-table', 'bench', 'gnome-wheelbarrow'].includes(selected.id) ? 1 : 1.8}><LawnPiece id={selected.id} /></group></Spin>
          )}
          {!outside && selected && selected.cat !== 'furniture' && selected.cat !== 'lawn' && <Swatch cat={selected.cat} id={selected.id} />}
          {!outside && (
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.72, 0]} receiveShadow><circleGeometry args={[1.6, 32]} /><meshStandardMaterial color="#1b0b3a" transparent opacity={0.3} /></mesh>
          )}
        </Canvas>
        <button className="ghost small" style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(27,11,58,.6)' }} onClick={onExit}>Leave shop</button>
      </div>
      <div className="controls">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 className="icon-label"><PlaceIcon id="home-shop" size={40} />Home Shop</h2>
          <span className="pill">Tickets {wallet.tickets.toLocaleString('en-US')}</span>
        </div>
        <div className="row" role="tablist" style={{ margin: '12px 0 6px' }}>
          {GROUPS.map((g) => (
            <button key={g.id} role="tab" aria-selected={group === g.id} className={`chip ${group === g.id ? 'on' : ''}`}
              onClick={() => { sfx.tap(); setGroup(g.id); setCat(g.cats[0]); setPick(null); setMsg(''); }}>{g.name}</button>
          ))}
        </div>
        {GROUPS.find((g) => g.id === group).cats.length > 1 && (
          <div className="row" style={{ marginBottom: 10, gap: 6 }}>
            {GROUPS.find((g) => g.id === group).cats.map((c) => (
              <button key={c} className={`chip small ${cat === c ? 'on' : ''}`} style={{ minHeight: 38, padding: '4px 12px' }}
                onClick={() => { sfx.tap(); setCat(c); setPick(null); setMsg(''); }}>
                {HOME_CATEGORIES.find((x) => x.id === c).name}
              </button>
            ))}
          </div>
        )}
        <div className="grid">
          {category.items.map((raw) => {
            const item = { ...raw, cat, key: homeKey(cat, raw.id) };
            const isFurniture = cat === 'furniture' || cat === 'lawn';
            const owned = !isFurniture && ownsHome(item, inventory);
            const using = owned && (cat === 'yard' ? house.yard.includes(item.id) : category.field && !category.room && house[category.field] === item.id);
            let tag = `${item.price.toLocaleString('en-US')} tickets`;
            if (isFurniture) { const n = cat === 'lawn' ? lawnOwned(wallet.lawn, item.id) : piecesOwned(wallet.furniture, item.id); tag = `${item.price.toLocaleString('en-US')} tickets${n ? ` · have ${n}` : ''}`; }
            else if (using) tag = cat === 'upgrade' ? 'Owned' : 'On your house';
            else if (owned) tag = item.price === 0 ? 'Free' : 'Owned';
            if (!owned && item.aura) tag += ` · Aura Lv ${item.aura}`;
            return (
              <button key={item.key} className={`chip ${pick === item.key ? 'on' : ''}`} aria-pressed={pick === item.key}
                style={{ minHeight: 68, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, textAlign: 'left' }}
                onClick={() => { sfx.tap(); setPick(item.key); setMsg(''); }}>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {item.color && <span style={{ width: 14, height: 14, borderRadius: 7, background: item.color, border: '2px solid rgba(255,255,255,.5)', flex: 'none' }} />}
                  {item.name}
                </span>
                <span className="small" style={{ opacity: 0.85 }}>{tag}</span>
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: 16, minHeight: 56 }}>
          {action || <p className="muted">{outside ? 'Tap a style to see it on your house.' : 'Tap something to take a look.'}</p>}
          {msg && <p role="status" style={{ marginTop: 10 }}>{msg}</p>}
        </div>
      </div>
    </div>
  );
}
