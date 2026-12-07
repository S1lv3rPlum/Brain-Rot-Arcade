// Black Hole Rizz (modern 3D): a bright toy city and a hungry black hole.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import Joystick from '../../world/Joystick.jsx';
import { SIZE, ROUND, newGame, step } from './engine.js';
import { SOUNDS } from '../kit.jsx';

const M = ({ c, ...r }) => <meshStandardMaterial color={c} flatShading {...r} />;

function Thing({ t }) {
  switch (t.kind) {
    case 'cone': return <mesh position={[0, 0.35, 0]} castShadow><coneGeometry args={[0.3, 0.7, 10]} /><M c="#ff7a1a" /></mesh>;
    case 'hydrant': return <group><mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.22, 0.26, 0.7, 10]} /><M c="#e8402f" /></mesh><mesh position={[0, 0.75, 0]}><sphereGeometry args={[0.2, 10, 8]} /><M c="#e8402f" /></mesh></group>;
    case 'trash': return <mesh position={[0, 0.45, 0]} castShadow><cylinderGeometry args={[0.4, 0.34, 0.9, 12]} /><M c="#3cbf8a" /></mesh>;
    case 'bench': return <group><mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[1.6, 0.12, 0.5]} /><M c="#a5683a" /></mesh><mesh position={[0, 0.7, -0.22]}><boxGeometry args={[1.6, 0.5, 0.08]} /><M c="#a5683a" /></mesh></group>;
    case 'tree': return <group><mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.15, 0.2, 1.2, 8]} /><M c="#7a4a24" /></mesh><mesh position={[0, 1.7, 0]} castShadow><icosahedronGeometry args={[1, 0]} /><M c="#4caf50" /></mesh></group>;
    case 'car': return <group><mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[2.2, 0.6, 1.1]} /><M c={['#3d9bff', '#ff5c8a', '#ffcc33', '#b07cff'][Math.floor(t.x * 7) & 3]} /></mesh><mesh position={[-0.1, 0.95, 0]}><boxGeometry args={[1.2, 0.5, 1]} /><M c="#bfe6ff" /></mesh></group>;
    case 'bus': return <group><mesh position={[0, 0.9, 0]} castShadow><boxGeometry args={[4.4, 1.6, 1.5]} /><M c="#ffcc00" /></mesh><mesh position={[0, 1.2, 0.76]}><boxGeometry args={[3.8, 0.5, 0.02]} /><M c="#1b1622" /></mesh></group>;
    case 'house': return <group><mesh position={[0, 1.1, 0]} castShadow><boxGeometry args={[3.4, 2.2, 3.2]} /><M c="#fdf2dc" /></mesh><mesh position={[0, 2.9, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[2.7, 1.5, 4]} /><M c="#e8402f" /></mesh></group>;
    case 'shop': return <group><mesh position={[0, 1.8, 0]} castShadow><boxGeometry args={[5, 3.6, 4.4]} /><M c="#8fd0ff" /></mesh><mesh position={[0, 2.8, 2.25]}><boxGeometry args={[4.4, 0.7, 0.1]} /><M c="#ff5c8a" /></mesh></group>;
    case 'tower': return <group><mesh position={[0, 6, 0]} castShadow><boxGeometry args={[6.4, 12, 6.4]} /><M c="#b4b0c8" /></mesh>{[2, 5, 8, 11].map((y) => <mesh key={y} position={[0, y, 3.22]}><boxGeometry args={[5.6, 1, 0.05]} /><M c="#3a6aa0" /></mesh>)}</group>;
    default: return null;
  }
}

function Scene({ game, input, onEvents }) {
  const hole = useRef();
  const thingsRef = useRef();
  const fallRef = useRef();
  const [, force] = useState(0);
  const last = useRef(0);
  useFrame(({ camera }, dtRaw) => {
    const g = game.current;
    const dt = Math.min(dtRaw, 0.05);
    const ev = step(g, dt, input.current);
    if (ev.length) onEvents(ev);
    if (hole.current) { hole.current.position.set(g.x, 0.03, g.z); hole.current.scale.setScalar(g.r); }
    // re-render the list when things get eaten
    if (g.things.length !== last.current) { last.current = g.things.length; force((n) => n + 1); }
    if (fallRef.current) {
      fallRef.current.children.forEach((c, i) => {
        const f = g.falling[i];
        if (!f) return;
        const p = f.ft / 0.8;
        c.position.set(f.x + (g.x - f.x) * p, -p * 0.6, f.z + (g.z - f.z) * p);
        c.scale.setScalar(Math.max(0.01, 1 - p));
      });
    }
    const h = 12 + g.r * 4;
    camera.position.lerp(new THREE.Vector3(g.x, h, g.z + h * 0.8), 0.08);
    camera.lookAt(g.x, 0, g.z);
  });
  const g = game.current;
  return (
    <>
      <color attach="background" args={['#9be7ff']} />
      <hemisphereLight args={['#ffffff', '#7ccf4a', 1]} />
      <directionalLight position={[20, 40, 20]} intensity={1.2} />
      {/* ground, streets */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[SIZE + 20, SIZE + 20]} /><M c="#6cc24a" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[SIZE, SIZE]} /><M c="#7a7590" /></mesh>
      {Array.from({ length: 5 }, (_, i) => -SIZE / 2 + 1 + i * 16).map((v) => (
        <group key={v}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, v + 6]}><planeGeometry args={[SIZE, 12]} /><M c="#c9c4d6" /></mesh>
        </group>
      ))}
      {/* the hole */}
      <group ref={hole}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1, 40]} /><meshBasicMaterial color="#05010f" /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}><ringGeometry args={[0.96, 1.08, 40]} /><meshBasicMaterial color="#b07cff" /></mesh>
      </group>
      <group ref={thingsRef}>
        {g.things.map((t, i) => <group key={`${t.kind}${t.x}${t.z}${i}`} position={[t.x, 0, t.z]} rotation={[0, t.rot, 0]}><Thing t={t} /></group>)}
      </group>
      <group ref={fallRef}>
        {g.falling.map((t, i) => <group key={`f${t.kind}${t.x}${t.z}${i}`} rotation={[0, t.rot, 0]}><Thing t={t} /></group>)}
      </group>
    </>
  );
}

export default function BlackHoleRizz({ onEnd }) {
  const game = useRef(null);
  if (!game.current) game.current = newGame();
  const input = useRef({ x: 0, y: 0 });
  const [hud, setHud] = useState({ score: 0, left: ROUND, r: 1 });
  const ended = useRef(false);

  useEffect(() => {
    const keys = {};
    const apply = () => { input.current = { x: (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), y: (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0) }; };
    const down = (e) => { keys[e.code] = true; apply(); };
    const up = (e) => { keys[e.code] = false; apply(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const t = setInterval(() => {
      const g = game.current;
      setHud({ score: g.score, left: Math.max(0, Math.ceil(ROUND - g.t)), r: g.r });
      if (g.over && !ended.current) { ended.current = true; setTimeout(() => onEnd(g.score), 1500); }
    }, 200);
    return () => { clearInterval(t); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [onEnd]);

  const onEvents = useMemo(() => (ev) => ev.forEach((e) => SOUNDS[e]?.()), []);

  return (
    <div style={{ position: 'fixed', inset: 0, touchAction: 'none' }}>
      <Canvas camera={{ fov: 50, position: [0, 14, 12] }} dpr={[1, 1.5]}>
        <Scene game={game} input={input} onEvents={onEvents} />
      </Canvas>
      <div className="hud">
        <div className="hud-top" style={{ left: 96 }}>
          <span className="pill">🕳️ {hud.score}</span>
          <span className="pill">Size {hud.r.toFixed(1)}</span>
          <span className="pill">⏱ {Math.floor(hud.left / 60)}:{String(hud.left % 60).padStart(2, '0')}</span>
        </div>
        {game.current.t < 3 && <div className="toast">Swallow things smaller than you!</div>}
        {game.current.over && <div className="toast">Time! You swallowed {hud.score} points of city.</div>}
        <Joystick input={input} />
      </div>
    </div>
  );
}
