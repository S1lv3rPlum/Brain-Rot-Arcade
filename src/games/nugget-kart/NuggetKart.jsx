// Nugget Kart (1990s PlayStation style): low-poly karts, flat-shaded
// colors, a chase camera, and big chunky buttons.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SAMPLES, TRACK_W, LAPS, ITEM_ICON, newGame, step, fireItem, standings } from './engine.js';
import { SOUNDS } from '../kit.jsx';
import { RiderPet } from '../../world/GamePet.jsx';

const M = ({ c, ...r }) => <meshStandardMaterial color={c} flatShading {...r} />;

function Road({ track, def }) {
  const geo = useMemo(() => {
    const pos = [];
    const edge = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const [x, z] = track[i % SAMPLES];
      const [x2, z2] = track[(i + 1) % SAMPLES];
      const h = Math.atan2(x2 - x, z2 - z);
      const nx = Math.cos(h);
      const nz = -Math.sin(h);
      pos.push(x + nx * TRACK_W / 2, 0.02, z + nz * TRACK_W / 2, x - nx * TRACK_W / 2, 0.02, z - nz * TRACK_W / 2);
      edge.push([x + nx * (TRACK_W / 2 + 0.4), z + nz * (TRACK_W / 2 + 0.4)], [x - nx * (TRACK_W / 2 + 0.4), z - nz * (TRACK_W / 2 + 0.4)]);
    }
    const idx = [];
    for (let i = 0; i < SAMPLES; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return { road: g, edge };
  }, [track]);
  return (
    <group>
      <mesh geometry={geo.road}><meshStandardMaterial color={def.road} side={THREE.DoubleSide} /></mesh>
      {geo.edge.filter((_, i) => i % 6 === 0).map(([x, z], i) => (
        <mesh key={i} position={[x, 0.25, z]}><boxGeometry args={[0.8, 0.5, 0.8]} /><M c={i % 4 < 2 ? def.edge : '#ffffff'} /></mesh>
      ))}
      {/* start line */}
      <mesh position={[track[0][0], 0.04, track[0][1]]} rotation={[-Math.PI / 2, 0, -Math.atan2(track[1][0] - track[0][0], track[1][1] - track[0][1])]}>
        <planeGeometry args={[TRACK_W, 1.4]} /><meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function Kart({ k, kid }) {
  const g = useRef();
  useFrame(() => {
    if (!g.current) return;
    g.current.position.set(k.x, 0, k.z);
    g.current.rotation.y = k.heading;
  });
  return (
    <group ref={g}>
      <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[1.6, 0.5, 2.4]} /><M c={k.color} /></mesh>
      {kid && <RiderPet kid={kid} position={[0, 0.7, -0.85]} scale={1.1} />}
      <mesh position={[0, 0.5, 1.3]}><boxGeometry args={[1.4, 0.3, 0.4]} /><M c="#1b1622" /></mesh>
      {[[-0.85, 0.8], [0.85, 0.8], [-0.85, -0.8], [0.85, -0.8]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.32, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.32, 0.32, 0.3, 10]} /><M c="#222" /></mesh>
      ))}
      <mesh position={[0, 1.15, -0.2]} castShadow><dodecahedronGeometry args={[0.5, 0]} /><M c="#e0a043" /></mesh>
      <mesh position={[0, 1.2, 0.25]}><boxGeometry args={[0.55, 0.15, 0.1]} /><M c="#1b1622" /></mesh>
      {k.shield > 0 && <mesh position={[0, 0.8, 0]}><sphereGeometry args={[1.8, 14, 10]} /><meshStandardMaterial color="#3cf0ff" transparent opacity={0.25} /></mesh>}
      {k.golden > 0 && <pointLight color="#ffcc33" intensity={8} distance={6} position={[0, 2, 0]} />}
    </group>
  );
}

function Scene({ game, onEvents, kid }) {
  const g = game.current;
  const cam = useMemo(() => new THREE.Vector3(), []);
  const [, tick] = useState(0);
  const counts = useRef('');
  useFrame(({ camera }, dtRaw) => {
    const ev = step(g, Math.min(dtRaw, 0.05));
    if (ev.length) onEvents(ev);
    const me = g.karts[0];
    cam.set(me.x - Math.sin(me.heading) * 8, 4.2, me.z - Math.cos(me.heading) * 8);
    camera.position.lerp(cam, 0.15);
    camera.lookAt(me.x + Math.sin(me.heading) * 6, 1, me.z + Math.cos(me.heading) * 6);
    const key = `${g.bananas.length}|${g.rockets.length}|${g.boxes.map((b) => (b.wait > 0 ? 0 : 1)).join('')}`;
    if (key !== counts.current) { counts.current = key; tick((n) => n + 1); }
  });
  return (
    <>
      <color attach="background" args={[g.def.sky]} />
      <fog attach="fog" args={[g.def.sky, 60, 160]} />
      <hemisphereLight args={['#ffffff', g.def.ground, 1]} />
      <directionalLight position={[30, 60, 20]} intensity={1.1} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[400, 400]} /><M c={g.def.ground} /></mesh>
      {g.def.name === 'Galaxy Brain Speedway' && Array.from({ length: 80 }, (_, i) => (
        <mesh key={i} position={[Math.cos(i * 7.1) * 150, 20 + (i * 13) % 60, Math.sin(i * 3.3) * 150]}><sphereGeometry args={[0.6, 4, 3]} /><meshBasicMaterial color="#fff" /></mesh>
      ))}
      <Road track={g.track} def={g.def} />
      {g.boxes.map((b, i) => b.wait <= 0 && (
        <mesh key={i} position={[b.x, 1, b.z]} rotation={[0.6, g.t * 2, 0.6]}><boxGeometry args={[1.2, 1.2, 1.2]} /><meshStandardMaterial color="#ffcc33" emissive="#aa7700" emissiveIntensity={0.4} transparent opacity={0.85} /></mesh>
      ))}
      {g.bananas.map((b, i) => <mesh key={i} position={[b.x, 0.4, b.z]} rotation={[0, 0, 0.8]}><torusGeometry args={[0.45, 0.18, 6, 10, Math.PI]} /><M c="#ffe14d" /></mesh>)}
      {g.rockets.map((r, i) => <mesh key={i} position={[r.x, 1, r.z]}><coneGeometry args={[0.35, 1.2, 8]} /><M c="#ff5c5c" /></mesh>)}
      {g.karts.map((k, i) => <Kart key={k.id} k={k} kid={i === 0 ? kid : null} />)}
    </>
  );
}

const PLACE = ['1st', '2nd', '3rd', '4th'];

export default function NuggetKart({ onEnd, level = 0, onBeat, kid }) {
  const game = useRef(null);
  if (!game.current) game.current = newGame(Math.random, level);
  const [hud, setHud] = useState(null);
  const ended = useRef(false);
  const onEvents = useMemo(() => (ev) => ev.forEach((e) => SOUNDS[e]?.()), []);
  const steer = (v) => { game.current.input.steer = v; };
  const drift = (v) => { game.current.input.drift = v; };
  const item = () => { const s = fireItem(game.current); if (s) SOUNDS[s]?.(); };

  useEffect(() => {
    const keys = {};
    const apply = () => steer((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0));
    const down = (e) => {
      keys[e.code] = true;
      apply();
      if (e.code === 'ShiftLeft' || e.code === 'KeyZ') drift(true);
      if (e.code === 'Space' || e.code === 'KeyX') item();
    };
    const up = (e) => { keys[e.code] = false; apply(); if (e.code === 'ShiftLeft' || e.code === 'KeyZ') drift(false); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const t = setInterval(() => {
      const g = game.current;
      const me = g.karts[0];
      setHud({ lap: Math.min(LAPS, Math.max(1, me.lap + 1)), place: g.place, item: me.item, count: g.countdown, msg: g.msgT > 0 ? g.msg : '', drift: me.drift, track: g.def.name, order: standings(g).map((k) => k.name) });
      if (g.over && !ended.current) { ended.current = true; if (g.won) onBeat?.(level); setTimeout(() => onEnd(g.score), 2500); }
    }, 100);
    return () => { clearInterval(t); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
     
  }, [onEnd, onBeat, level]);

  const hold = (on, off) => ({
    onPointerDown: (e) => { e.preventDefault(); on(); },
    onPointerUp: off, onPointerLeave: off, onPointerCancel: off,
  });

  return (
    <div style={{ position: 'fixed', inset: 0, touchAction: 'none' }}>
      <Canvas camera={{ fov: 60, position: [0, 5, -8] }} dpr={[1, 1.5]}>
        <Scene game={game} onEvents={onEvents} kid={kid} />
      </Canvas>
      {hud && (
        <div className="hud">
          <div className="hud-top" style={{ left: 96 }}>
            <span className="pill">{PLACE[hud.place - 1]}</span>
            <span className="pill">Lap {hud.lap}/{LAPS}</span>
          </div>
          <div className="kart-item">{hud.item ? ITEM_ICON[hud.item] : '❔'}</div>
          {hud.count > 0 && <div className="toast" style={{ fontSize: 64, top: '30%' }}>{Math.ceil(hud.count)}</div>}
          {hud.count <= 0 && game.current.t < 1 && <div className="toast" style={{ fontSize: 48, top: '30%' }}>GO!</div>}
          {game.current.t < 3.5 && <div className="toast" style={{ top: '45%' }}>{hud.track}</div>}
          {hud.msg && <div className="toast" style={{ top: '30%', fontSize: 34 }}>{hud.msg}</div>}
          {hud.drift > 0.8 && <div className="toast" style={{ top: '62%', background: '#ffcc33' }}>Let go for a BOOST!</div>}
          {game.current.over && <div className="toast" style={{ top: '35%', fontSize: 30 }}>Finished {PLACE[hud.place - 1]}!{game.current.won && level + 1 < 8 ? ' Next track unlocked!' : hud.place > 3 ? ' Top 3 opens the next track.' : ''}</div>}
          <div className="kart-controls">
            <div className="row" style={{ gap: 10 }}>
              <button className="game-btn" aria-label="Steer left" {...hold(() => steer(-1), () => steer(0))}>◀</button>
              <button className="game-btn" aria-label="Steer right" {...hold(() => steer(1), () => steer(0))}>▶</button>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <button className="game-btn word" aria-label="Drift" {...hold(() => drift(true), () => drift(false))}>DRIFT</button>
              <button className="game-btn word" aria-label="Use item" onPointerDown={(e) => { e.preventDefault(); item(); }}>ITEM</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
