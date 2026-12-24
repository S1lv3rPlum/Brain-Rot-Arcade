// Decorate your yard: place lawn ornaments on the grid in front of your house.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import HouseExterior from './HouseExterior.jsx';
import {
  LAWN, YARD_W, YARD_D, YARD_X0, YARD_Z0, fullHouse, lawnFootprint, canPlaceLawn, yardBlocked, lawnOwned, lawnPlaced,
} from '../config/home.js';
import { watchPlayer, updateKid } from '../lib/api.js';
import { sfx } from '../lib/sound.js';
import UiIcon from '../icons/UiIcon.jsx';

function Tiles({ house, placing, selected, onTile }) {
  const blocked = yardBlocked(house);
  const sel = selected != null ? new Set(lawnFootprint(house.lawn[selected]).map(([i, j]) => `${i},${j}`)) : new Set();
  const tiles = [];
  for (let i = 0; i < YARD_W; i++) {
    for (let j = 0; j < YARD_D; j++) {
      const k = `${i},${j}`;
      const path = i === 4;
      const ok = placing && canPlaceLawn(house, { ...placing, x: i, z: j });
      let color = '#ffffff'; let opacity = 0.12;
      if (path) { color = '#b89a6a'; opacity = 0.0; }
      else if (sel.has(k)) { color = '#ffd23d'; opacity = 0.55; }
      else if (placing) { color = ok ? '#eaffb0' : '#ff5c5c'; opacity = ok ? 0.75 : (blocked.has(k) ? 0.0 : 0.3); }
      tiles.push(
        <mesh key={k} position={[YARD_X0 + i, 0.03, YARD_Z0 + j]} rotation={[-Math.PI / 2, 0, 0]}
          onClick={(e) => { e.stopPropagation(); onTile(i, j); }}>
          <planeGeometry args={[0.94, 0.94]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
        </mesh>,
      );
    }
  }
  return <group>{tiles}</group>;
}

export default function YardEditor({ kid, household, onExit }) {
  const [house, setHouse] = useState(() => fullHouse(kid.house));
  const [statue, setStatue] = useState(null);
  const [placing, setPlacing] = useState(null); // { id, r }
  const [selected, setSelected] = useState(null); // index into house.lawn
  const [msg, setMsg] = useState('');
  const owned = kid.lawn || {};
  const mineIds = LAWN.filter((x) => lawnOwned(owned, x.id) > 0);
  useEffect(() => watchPlayer(kid.id, (p) => setStatue(p?.statue || null)), [kid.id]);

  // save a moment after the last change
  const timer = useRef(null);
  const save = (next) => {
    setHouse(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => updateKid(household, kid.id, { house: next }).catch(() => setMsg('Could not save. Try again.')), 500);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const left = (id) => lawnOwned(owned, id) - lawnPlaced(house, id);
  const onTile = (i, j) => {
    const at = house.lawn.findIndex((p) => lawnFootprint(p).some(([x, z]) => x === i && z === j));
    if (placing) {
      const piece = { id: placing.id, x: i, z: j, r: placing.r };
      if (!canPlaceLawn(house, piece)) { sfx.tap(); setMsg("It doesn't fit there. Try a green spot!"); return; }
      sfx.win();
      const next = { ...house, lawn: [...house.lawn, piece] };
      save(next);
      setMsg('');
      if (lawnOwned(owned, placing.id) - lawnPlaced(next, placing.id) <= 0) setPlacing(null);
      return;
    }
    sfx.tap();
    setSelected(at >= 0 ? at : null);
  };
  const turn = () => {
    const p = house.lawn[selected];
    const turned = { ...p, r: ((p.r || 0) + 1) % 4 };
    if (!canPlaceLawn(house, turned, selected)) { setMsg('No room to turn it here.'); return; }
    sfx.tap();
    save({ ...house, lawn: house.lawn.map((x, k) => (k === selected ? turned : x)) });
  };
  const remove = () => {
    sfx.tap();
    save({ ...house, lawn: house.lawn.filter((_, k) => k !== selected) });
    setSelected(null);
  };
  const move = () => {
    const p = house.lawn[selected];
    save({ ...house, lawn: house.lawn.filter((_, k) => k !== selected) });
    setSelected(null);
    setPlacing({ id: p.id, r: p.r || 0 });
  };
  const preview = useMemo(() => house, [house]);
  const selItem = selected != null ? LAWN.find((x) => x.id === house.lawn[selected]?.id) : null;

  return (
    <div className="builder">
      <div className="stage">
        <Canvas camera={{ position: [0, 9.5, 11], fov: 42 }} shadows onCreated={({ camera }) => camera.lookAt(0, 0, 2.4)}
          onPointerMissed={() => { setSelected(null); }}>
          <color attach="background" args={['#3cbf8a']} />
          <ambientLight intensity={0.85} />
          <directionalLight position={[4, 9, 6]} intensity={1.3} castShadow />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 1.5]} receiveShadow><planeGeometry args={[11, 9]} /><meshStandardMaterial color="#6cc24a" /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, YARD_Z0 + 1.5]}><planeGeometry args={[0.9, 4]} /><meshStandardMaterial color="#b89a6a" /></mesh>
          <HouseExterior house={preview} color={kid.character?.color} statue={statue} />
          <Tiles house={house} placing={placing} selected={selected} onTile={onTile} />
        </Canvas>
        <button className="ghost small" style={{ position: 'absolute', top: 12, left: 12, background: 'rgba(27,11,58,.6)' }} onClick={onExit}>Done</button>
      </div>
      <div className="controls">
        <h2 style={{ margin: '0 0 8px' }}>🌳 My yard</h2>
        {selItem && (
          <div className="row" style={{ gap: 6, marginBottom: 10 }}>
            <b style={{ alignSelf: 'center' }}>{selItem.name}</b>
            <button className="chip" onClick={turn}>↻ Turn</button>
            <button className="chip" onClick={move}>✋ Move</button>
            <button className="chip" onClick={remove}><UiIcon name="close" size={18} /> Put away</button>
          </div>
        )}
        {placing && (
          <div className="row" style={{ gap: 6, marginBottom: 10 }}>
            <b style={{ alignSelf: 'center' }}>Tap a green spot for the {LAWN.find((x) => x.id === placing.id)?.name}</b>
            <button className="chip" onClick={() => setPlacing({ ...placing, r: (placing.r + 1) % 4 })}>↻ Turn</button>
            <button className="chip" onClick={() => setPlacing(null)}>Cancel</button>
          </div>
        )}
        {mineIds.length === 0
          ? <p className="muted">You don&apos;t have any lawn ornaments yet. Get gnomes, chairs, a grill and more at the Home Shop (Lawn tab)!</p>
          : (
            <div className="grid">
              {mineIds.map((x) => {
                const n = left(x.id);
                return (
                  <button key={x.id} className={`chip ${placing?.id === x.id ? 'on' : ''}`} disabled={n <= 0}
                    style={{ minHeight: 56, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, textAlign: 'left' }}
                    onClick={() => { sfx.tap(); setSelected(null); setMsg(''); setPlacing({ id: x.id, r: 0 }); }}>
                    <span>{x.name}</span><span className="small" style={{ opacity: 0.85 }}>{n > 0 ? `${n} to place` : 'All placed'}</span>
                  </button>
                );
              })}
            </div>
          )}
        <p className="muted small" style={{ marginTop: 10 }}>Tap an ornament, then a green spot to put it out. Tap one in your yard to turn, move or put it away.</p>
        {msg && <p role="status">{msg}</p>}
      </div>
    </div>
  );
}
