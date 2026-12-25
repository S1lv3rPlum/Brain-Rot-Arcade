// Pet Shop, Toy Box, and Garage: pick something to see it with your
// character, buy it, then take it out (one pet, one toy, one mount at a time).
import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import Character from '../world/Character.jsx';
import Pet from '../world/Pet.jsx';
import Mount from '../world/Mount.jsx';
import { HeldToy, ToyFX, fxLife } from '../world/Toy.jsx';
import { SHOPS } from '../config/shops.js';
import { STUFF_SHOPS, TOY_TIER_NAMES, PET_NAME_MAX, stuffKey, stuffItem, checkStuffBuy, petLevel } from '../config/stuff.js';
import { setPetAccessory } from '../lib/petcare.js';
import { buyStuff, setGear, namePet, authMessage } from '../lib/api.js';
import { sfx } from '../lib/sound.js';
import PlaceIcon from '../icons/PlaceIcon.jsx';

const fmt = (n) => n.toLocaleString('en-US');

// A little room for each shop.
function Room({ shopId, color }) {
  return (
    <group position={[0, -0.6, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[3.2, 40]} /><meshStandardMaterial color={shopId === 'garage' ? '#6a6680' : '#f3e2c0'} /></mesh>
      <mesh position={[0, 1.6, -2.4]}><boxGeometry args={[7, 3.4, 0.1]} /><meshStandardMaterial color={color} /></mesh>
      {shopId === 'pet-shop' && (
        <group>
          {[-1.9, 1.9].map((x) => <mesh key={x} position={[x, 0.08, -1.4]}><cylinderGeometry args={[0.5, 0.55, 0.16, 16]} /><meshStandardMaterial color="#ff5c8a" /></mesh>)}
          <mesh position={[-2.2, 1.2, -2.3]}><boxGeometry args={[1, 0.8, 0.2]} /><meshStandardMaterial color="#8fe0ff" transparent opacity={0.7} /></mesh>
          <mesh position={[2.2, 0.4, -1.9]}><cylinderGeometry args={[0.25, 0.3, 0.3, 10]} /><meshStandardMaterial color="#3d9bff" /></mesh>
        </group>
      )}
      {shopId === 'toy-box' && (
        <group>
          {[0.6, 1.4, 2.2].map((y) => <mesh key={y} position={[0, y, -2.25]}><boxGeometry args={[6, 0.08, 0.4]} /><meshStandardMaterial color="#a5683a" /></mesh>)}
          {[-2.4, -1.5, -0.6, 0.6, 1.5, 2.4].map((x, i) => (
            <mesh key={x} position={[x, 0.85 + (i % 3) * 0.8, -2.2]}>
              {i % 2 ? <sphereGeometry args={[0.18, 10, 8]} /> : <boxGeometry args={[0.3, 0.3, 0.3]} />}
              <meshStandardMaterial color={['#ff5c8a', '#ffcc33', '#3cbf8a', '#3d9bff', '#b07cff', '#ff7a1a'][i]} />
            </mesh>
          ))}
        </group>
      )}
      {shopId === 'garage' && (
        <group>
          {[0, 0.25, 0.5].map((y) => <mesh key={y} position={[-2.3, 0.12 + y, -1.5]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.32, 0.12, 6, 14]} /><meshStandardMaterial color="#1b1622" /></mesh>)}
          <mesh position={[2.2, 1.4, -2.3]}><boxGeometry args={[1.4, 1, 0.08]} /><meshStandardMaterial color="#3a3450" /></mesh>
          {[-0.4, 0, 0.4].map((x) => <mesh key={x} position={[2.2 + x, 1.4, -2.24]}><boxGeometry args={[0.08, 0.6, 0.04]} /><meshStandardMaterial color="#c9c4d6" /></mesh>)}
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.5, 1.6, 40]} /><meshBasicMaterial color="#ffd23d" /></mesh>
        </group>
      )}
    </group>
  );
}

// Plays the picked toy's effect over and over in the shop.
function ToyDemo({ toyId }) {
  const fx = useRef({ toy: toyId, x: 0, z: 0, rot: 0, seed: 0.37, age: 0 });
  const [, force] = useState(0);
  fx.current.toy = toyId;
  useFrame((_, dt) => {
    fx.current.age += dt;
    if (fx.current.age > fxLife(stuffItem(stuffKey('toy', toyId))?.fx) + 0.5) { fx.current = { ...fx.current, age: 0, seed: Math.random() }; force((n) => n + 1); }
  });
  return <group position={[0, -0.6, -1]} scale={0.5}><ToyFX fx={fx.current} key={fx.current.seed} /></group>;
}

function LookAt({ y }) {
  const { camera } = useThree();
  useFrame(() => camera.lookAt(0, y, 0));
  return null;
}

function Preview({ kid, shopId, item, gear, petTrick, acc }) {
  const g = useRef();
  useFrame(() => { if (g.current) g.current.rotation.y = Math.sin(performance.now() / 1600) * 0.7; });
  const pet = shopId === 'pet-shop' ? item?.id || gear.pet || (acc ? 'nugget-pup' : null) : gear.pet;
  const petXp = kid.petXp?.[pet];
  const mount = shopId === 'garage' ? item?.id : null;
  const toy = shopId === 'toy-box' ? item?.id : null;
  const body = (
    <group>
      <Character look={kid.character} outfit={kid.outfit || {}} />
      {toy && <HeldToy id={toy} use={petTrick} />}
    </group>
  );
  return (
    <group ref={g} position={[0, -0.6, 0]}>
      {mount ? <Mount id={mount} trick={petTrick}>{body}</Mount> : body}
      {pet && <Pet id={pet} trick={petTrick} position={[1.1, 0, 0.9]} rotation={[0, -0.5, 0]} lv={petLevel(petXp?.xp)} acc={acc !== undefined ? acc : petXp?.acc} />}
    </group>
  );
}

export default function GearShop({ shopId, kid, household, onExit }) {
  const shop = SHOPS.find((s) => s.id === shopId);
  const conf = STUFF_SHOPS[shopId];
  const inventory = useMemo(() => kid.inventory || [], [kid.inventory]);
  const [gear, setLocalGear] = useState(kid.gear || {});
  const [pick, setPick] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [trick, setTrick] = useState(0);
  const [petName, setPetName] = useState('');
  const [accPick, setAccPick] = useState(null); // a pet accessory being looked at
  const acc = accPick ? stuffItem(stuffKey('petacc', accPick)) : null;
  const accOwned = acc && inventory.includes(acc.key);
  const tickets = kid.tickets || 0;
  const item = pick ? stuffItem(stuffKey(conf.cat, pick)) : null;
  const owned = item && inventory.includes(item.key);
  const out = item && gear[conf.cat] === item.id;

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
  const takeOut = (id) => run(async () => {
    const r = await setGear(household, kid, { [conf.cat]: id });
    setLocalGear(r?.gear || { ...gear, [conf.cat]: id });
  }, id ? (conf.cat === 'pet' ? `${item.name} is coming with you!` : conf.cat === 'toy' ? `You're holding the ${item.name}!` : `Your ${item.name} is ready! Tap RIDE in the world.`) : 'Put away');
  const buy = () => run(async () => {
    await buyStuff(household, kid, item.key);
    const r = await setGear(household, kid, { [conf.cat]: item.id });
    setLocalGear(r?.gear || { ...gear, [conf.cat]: item.id });
  }, `You got the ${item.name}!`);

  const groups = conf.tiers
    ? conf.tiers.map((t) => ({ name: conf.cat === 'toy' ? TOY_TIER_NAMES[t] : `${t} pets`, items: conf.list.filter((x) => (conf.cat === 'toy' ? x.kind : x.tier) === t) }))
    : [{ name: 'Mounts', items: conf.list }];

  const detail = (x) => {
    if (conf.cat === 'mount') return `${x.speed}× speed${x.seats > 1 ? ' · 2 seats' : ''}${x.fly ? ' · flies' : ''}`;
    if (conf.cat === 'pet') return kid.petNames?.[x.id] ? `"${kid.petNames[x.id]}"` : x.tier;
    return TOY_TIER_NAMES[x.kind];
  };

  let action = null;
  if (item) {
    if (owned) {
      action = (
        <div className="row">
          {out
            ? <button className="secondary" disabled={busy} onClick={() => takeOut(null)}>{conf.cat === 'pet' ? 'Send home' : 'Put away'}</button>
            : <button disabled={busy} onClick={() => takeOut(item.id)}>{conf.cat === 'pet' ? 'Take for a walk' : conf.cat === 'toy' ? 'Hold it' : 'Use this mount'}</button>}
          <button className="ghost" onClick={() => { sfx.hop?.(); setTrick((n) => n + 1); }}>{conf.cat === 'toy' ? 'Try it' : 'Trick!'}</button>
        </div>
      );
    } else {
      const v = checkStuffBuy(item, { tickets, inventory });
      action = (
        <div className="row">
          {v.ok ? <button disabled={busy} onClick={buy}>Buy for {fmt(v.cost)} tickets</button> : <button className="secondary" disabled>{v.reason}</button>}
          <button className="ghost" onClick={() => setTrick((n) => n + 1)}>{conf.cat === 'toy' ? 'Try it' : 'Trick!'}</button>
        </div>
      );
    }
  }

  return (
    <div className="builder">
      <div className="stage">
        <Canvas camera={{ position: [0, 2.4, 6.2], fov: 42 }} shadows>
          <LookAt y={conf.cat === 'toy' && trick > 0 ? 1.4 : 0.4} />
          <color attach="background" args={['#1b0b3a']} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[3, 5, 4]} intensity={1.3} castShadow />
          <Room shopId={shopId} color={shop?.color || '#2c1460'} />
          <Preview kid={kid} shopId={shopId} item={item} gear={gear} petTrick={trick} acc={acc ? acc.id : undefined} />
          {conf.cat === 'toy' && item && trick > 0 && <ToyDemo toyId={item.id} key={trick} />}
        </Canvas>
        <button className="ghost small" style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(27,11,58,.6)' }} onClick={onExit}>Leave shop</button>
      </div>
      <div className="controls">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 className="icon-label"><PlaceIcon id={shopId} size={40} />{shop?.name}</h2>
          <span className="pill">Tickets {fmt(tickets)}</span>
        </div>
        <p className="small muted" style={{ margin: '6px 0 0' }}>
          {conf.cat === 'pet' && 'One pet follows you at a time. All your pets hang out in your house.'}
          {conf.cat === 'toy' && 'Hold one toy at a time and tap USE in the world. Just for fun: nobody gets hit.'}
          {conf.cat === 'mount' && 'Tap RIDE in the world to hop on. 2-seat mounts can carry a friend (you say yes first).'}
        </p>
        {groups.map((grp) => (
          <div key={grp.name}>
            <h3 style={{ margin: '14px 0 8px' }}>{grp.name}</h3>
            <div className="grid">
              {grp.items.map((x) => {
                const mine = inventory.includes(stuffKey(conf.cat, x.id));
                const using = gear[conf.cat] === x.id;
                const tag = using ? (conf.cat === 'pet' ? 'With you' : 'Using') : mine ? 'Owned' : `${fmt(x.price)} tickets`;
                return (
                  <button key={x.id} className={`chip ${pick === x.id ? 'on' : ''}`} aria-pressed={pick === x.id}
                    style={{ minHeight: 76, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, textAlign: 'left' }}
                    onClick={() => { sfx.tap(); setPick(x.id); setAccPick(null); setMsg(''); setPetName(kid.petNames?.[x.id] || ''); }}>
                    <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span style={{ width: 14, height: 14, borderRadius: 7, background: x.color || x.look?.color, border: '2px solid rgba(255,255,255,.5)', flex: 'none' }} />
                      {x.name}
                    </span>
                    <span className="small" style={{ opacity: 0.85 }}>{tag} · {detail(x)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        {conf.extra && (
          <div>
            <h3 style={{ margin: '14px 0 8px' }}>{conf.extra.name}</h3>
            <div className="grid">
              {conf.extra.list.map((x) => {
                const mine = inventory.includes(stuffKey(conf.extra.cat, x.id));
                const wearing = gear.pet && kid.petXp?.[gear.pet]?.acc === x.id;
                return (
                  <button key={x.id} className={`chip ${accPick === x.id ? 'on' : ''}`} aria-pressed={accPick === x.id}
                    style={{ minHeight: 64, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, textAlign: 'left' }}
                    onClick={() => { sfx.tap(); setAccPick(x.id); setPick(null); setMsg(''); }}>
                    <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span style={{ width: 14, height: 14, borderRadius: 7, background: x.color, border: '2px solid rgba(255,255,255,.5)', flex: 'none' }} />{x.name}
                    </span>
                    <span className="small" style={{ opacity: 0.85 }}>{wearing ? 'Wearing' : mine ? 'Owned' : `${fmt(x.price)} tickets`}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div style={{ marginTop: 16, minHeight: 56 }}>
          {acc && (
            <div className="row">
              {accOwned
                ? (gear.pet
                  ? (kid.petXp?.[gear.pet]?.acc === acc.id
                    ? <button className="secondary" disabled={busy} onClick={() => run(() => setPetAccessory(household, kid, gear.pet, null, kid.petXp), 'Taken off')}>Take it off</button>
                    : <button disabled={busy} onClick={() => run(() => setPetAccessory(household, kid, gear.pet, acc.id, kid.petXp), `Looking good!`)}>Put it on your pet</button>)
                  : <p className="muted small">Take a pet for a walk to dress it up.</p>)
                : (() => {
                  const v = checkStuffBuy(acc, { tickets, inventory });
                  return v.ok
                    ? <button disabled={busy} onClick={() => run(async () => { await buyStuff(household, kid, acc.key); if (gear.pet) await setPetAccessory(household, kid, gear.pet, acc.id, kid.petXp); }, `You got the ${acc.name}!`)}>Buy for {fmt(v.cost)} tickets</button>
                    : <button className="secondary" disabled>{v.reason}</button>;
                })()}
            </div>
          )}
          {!acc && (action || <p className="muted">Tap something to see it.</p>)}
          {item && owned && conf.cat === 'pet' && (
            <form className="row" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); run(() => namePet(household, kid, item.id, petName), petName ? `Say hi to ${petName}!` : 'Name cleared'); }}>
              <input value={petName} maxLength={PET_NAME_MAX} placeholder={`Name your ${item.name}`} onChange={(e) => setPetName(e.target.value)} aria-label="Pet name" style={{ flex: 1 }} />
              <button className="small" disabled={busy}>Save name</button>
            </form>
          )}
          {msg && <p role="status" style={{ marginTop: 10 }}>{msg}</p>}
        </div>
      </div>
    </div>
  );
}
