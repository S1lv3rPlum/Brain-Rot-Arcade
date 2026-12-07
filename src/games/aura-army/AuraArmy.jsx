// Aura Army (2020s mobile 3D): a bright runway, glassy math gates, and a
// crowd of little nuggets that grows and shrinks.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LANE, MAX_STEPS, SIDE_X, POWERS, newGame, step, steer, gateLabel, sawX } from './engine.js';
import { SOUNDS } from '../kit.jsx';

const SHOWN = 220; // most squad members drawn at once

// Text on a plane, drawn on a canvas.
const labelCache = new Map();
function label(textStr, bg, fg = '#fff') {
  const key = `${textStr}|${bg}|${fg}`;
  if (labelCache.has(key)) return labelCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = bg;
  x.fillRect(0, 0, 256, 128);
  x.fillStyle = fg;
  x.font = '900 72px "Lilita One", Arial Black, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(textStr, 128, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  labelCache.set(key, t);
  return t;
}

const isGood = ([op]) => op === '+' || op === 'x';

function Gate({ e }) {
  return (
    <group position={[0, 0, e.z]}>
      {[[-LANE / 2 - 0.5, e.left], [LANE / 2 + 0.5, e.right]].map(([x, side]) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.6, 0]}><boxGeometry args={[LANE + 0.6, 3.2, 0.2]} /><meshStandardMaterial color={isGood(side) ? '#3d9bff' : '#ff5c5c'} transparent opacity={0.45} /></mesh>
          <mesh position={[0, 2.4, 0.12]}><planeGeometry args={[3, 1.5]} /><meshBasicMaterial map={label(gateLabel(side), isGood(side) ? '#1d5fd0' : '#c82a2a')} /></mesh>
        </group>
      ))}
      <mesh position={[0, 1.6, 0]}><boxGeometry args={[0.3, 3.4, 0.3]} /><meshStandardMaterial color="#fff" /></mesh>
    </group>
  );
}

// An enemy army: red guys that charge down one side (or the whole road).
function Army({ e, game }) {
  const ref = useRef();
  const n = Math.min(e.size, 60);
  const wide = e.side === 0;
  useFrame(() => {
    if (!ref.current) return;
    ref.current.position.z = e.zNow;
    ref.current.children.forEach((c, i) => { if (i < n) c.position.y = 0.45 + Math.abs(Math.sin(game.current.t * 12 + i)) * 0.15; });
  });
  return (
    <group ref={ref} position={[wide ? 0 : e.side * SIDE_X, 0, e.zNow]}>
      {Array.from({ length: n }, (_, i) => {
        const a = i * 2.4;
        const r = (wide ? 0.42 : 0.32) * Math.sqrt(i);
        return <mesh key={i} position={[Math.cos(a) * r * (wide ? 1.6 : 1), 0.45, Math.sin(a) * r * 0.6]}><boxGeometry args={[0.45, 0.8, 0.45]} /><meshStandardMaterial color="#e8402f" /></mesh>;
      })}
      <mesh position={[0, 2.6, 0]}><planeGeometry args={[2.4, 1.2]} /><meshBasicMaterial map={label(String(e.size), '#a0201a')} /></mesh>
    </group>
  );
}

function Wall({ e }) {
  return (
    <group position={[e.side * SIDE_X, 0, e.z]}>
      <mesh position={[0, 1.1, 0]}><boxGeometry args={[LANE + 0.4, 2.2, 0.8]} /><meshStandardMaterial color="#7a5c4a" /></mesh>
      {[-1.4, 0, 1.4].map((x) => <mesh key={x} position={[x, 1.1, 0.41]}><boxGeometry args={[1.1, 0.5, 0.02]} /><meshStandardMaterial color="#5a3f30" /></mesh>)}
    </group>
  );
}

function Saw({ e, game }) {
  const ref = useRef();
  useFrame(() => {
    if (!ref.current) return;
    const t = game.current.t;
    ref.current.position.x = sawX(e, t);
    ref.current.rotation.z = -t * 10;
  });
  return (
    <group position={[0, 0, e.z]}>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[LANE * 2, 0.3]} /><meshBasicMaterial color="#3a3450" /></mesh>
      <group ref={ref} position={[0, 1, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1, 1, 0.15, 12]} /><meshStandardMaterial color="#c9c4d6" metalness={0.6} roughness={0.3} /></mesh>
        <mesh><torusGeometry args={[1, 0.12, 4, 12]} /><meshStandardMaterial color="#8a8598" /></mesh>
      </group>
    </group>
  );
}

function Pickup({ e, game }) {
  const ref = useRef();
  useFrame(() => { if (ref.current) { ref.current.rotation.y = game.current.t * 2; ref.current.position.y = 1 + Math.sin(game.current.t * 3) * 0.2; } });
  if (e.kind === 'gems') {
    return (
      <group position={[e.side * SIDE_X, 0, e.z]}>
        <group ref={ref}>
          {Array.from({ length: e.count }, (_, i) => <mesh key={i} position={[(i - 1) * 1.1, 0, 0]}><octahedronGeometry args={[0.4, 0]} /><meshStandardMaterial color="#3cf0e0" emissive="#1a8080" flatShading /></mesh>)}
        </group>
      </group>
    );
  }
  return (
    <group position={[e.side * SIDE_X, 0, e.z]}>
      <group ref={ref}>
        <mesh><sphereGeometry args={[0.7, 16, 12]} /><meshStandardMaterial color={e.power === 'shield' ? '#3d9bff' : '#ffcc33'} emissive={e.power === 'shield' ? '#1a3a80' : '#806010'} transparent opacity={0.85} /></mesh>
      </group>
      <mesh position={[0, 2.5, 0]}><planeGeometry args={[3, 0.9]} /><meshBasicMaterial map={label(POWERS[e.power].name, e.power === 'shield' ? '#1d5fd0' : '#c08a00')} /></mesh>
    </group>
  );
}

function Boss({ e }) {
  return (
    <group position={[0, 0, e.z]}>
      <mesh position={[0, 3, 0]} scale={[1, 1.15, 1]}><sphereGeometry args={[3, 20, 14]} /><meshStandardMaterial color="#9a95a0" flatShading /></mesh>
      <mesh position={[-1, 3.6, 2.7]}><sphereGeometry args={[0.35, 10, 8]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[1, 3.6, 2.7]}><sphereGeometry args={[0.35, 10, 8]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[0, 2.4, 2.9]}><boxGeometry args={[1.6, 0.2, 0.1]} /><meshStandardMaterial color="#111" /></mesh>
      <mesh position={[0, 7.4, 0]}><planeGeometry args={[4.4, 1.4]} /><meshBasicMaterial map={label(`MID ${e.hp}`, '#3a3450')} /></mesh>
    </group>
  );
}

function Stairs({ e }) {
  return (
    <group position={[0, 0, e.z]}>
      {Array.from({ length: MAX_STEPS }, (_, i) => (
        <group key={i} position={[0, i * 0.6, -i * 1.6]}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[LANE * 2 + 1, 0.6, 1.6]} /><meshStandardMaterial color={['#ff5c8a', '#ffcc33', '#3cbf8a', '#3d9bff', '#b07cff'][i % 5]} /></mesh>
          <mesh position={[0, 0.62, 0.3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[2, 1]} /><meshBasicMaterial map={label(`x${i + 1}`, 'rgba(0,0,0,0)', '#1b1622')} transparent /></mesh>
        </group>
      ))}
    </group>
  );
}

function Squad({ game }) {
  const mesh = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const g = game.current;
    const n = Math.min(g.squad, SHOWN);
    const climbY = g.steps * 0.6;
    const climbZ = g.phase === 'stairs' ? -g.steps * 1.6 : 0;
    for (let i = 0; i < SHOWN; i++) {
      if (i < n) {
        const a = i * 2.39996;
        const r = 0.32 * Math.sqrt(i);
        const bob = Math.abs(Math.sin(g.t * 12 + i)) * 0.12;
        dummy.position.set(g.x + Math.cos(a) * r, 0.35 + bob + climbY, g.z + climbZ + Math.sin(a) * r * 0.7);
        dummy.scale.setScalar(1);
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[null, null, SHOWN]} castShadow frustumCulled={false}>
      <dodecahedronGeometry args={[0.32, 0]} />
      <meshStandardMaterial color="#e0a043" flatShading />
    </instancedMesh>
  );
}

function Scene({ game, onEvents }) {
  const cam = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera }, dtRaw) => {
    const g = game.current;
    const ev = step(g, Math.min(dtRaw, 0.05));
    if (ev.length) onEvents(ev);
    const climb = g.phase === 'stairs' ? g.steps : 0;
    cam.set(g.x * 0.4, 7 + climb * 0.6, g.z - climb * 1.6 + 10);
    camera.position.lerp(cam, 0.12);
    camera.lookAt(g.x * 0.4, 1 + climb * 0.6, g.z - climb * 1.6 - 8);
  });
  const g = game.current;
  const end = g.course[g.course.length - 1].z;
  return (
    <>
      <color attach="background" args={['#ffd6ec']} />
      <fog attach="fog" args={['#ffd6ec', 40, 90]} />
      <hemisphereLight args={['#ffffff', '#b48cff', 1.1]} />
      <directionalLight position={[6, 12, 8]} intensity={1} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, end / 2]}><planeGeometry args={[LANE * 2 + 2, -end + 60]} /><meshStandardMaterial color="#8fd0ff" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, end / 2]}><planeGeometry args={[80, -end + 120]} /><meshStandardMaterial color="#b48cff" /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (LANE + 1.1), 0.3, end / 2]}><boxGeometry args={[0.3, 0.6, -end + 60]} /><meshStandardMaterial color="#fff" /></mesh>)}
      {g.course.map((e, i) => {
        if (e.kind === 'gate') return <Gate key={i} e={e} />;
        if (e.kind === 'army') return i >= g.next ? <Army key={i} e={e} game={game} /> : null;
        if (e.kind === 'wall') return <Wall key={i} e={e} />;
        if (e.kind === 'saw') return <Saw key={i} e={e} game={game} />;
        if (e.kind === 'gems' || e.kind === 'power') return i >= g.next ? <Pickup key={i} e={e} game={game} /> : null;
        if (e.kind === 'boss') return i >= g.next ? <Boss key={i} e={e} /> : null;
        return <Stairs key={i} e={e} />;
      })}
      <Squad game={game} />
    </>
  );
}

export default function AuraArmy({ onEnd, level = 0, onBeat }) {
  const game = useRef(null);
  if (!game.current) game.current = newGame(Math.random, level);
  const [hud, setHud] = useState({ squad: 5, flash: null, steps: 0, gems: 0, shield: false, double: false });
  const ended = useRef(false);
  const dragX = useRef(null);
  const onEvents = useMemo(() => (ev) => ev.forEach((e) => SOUNDS[e]?.()), []);

  useEffect(() => {
    const keys = {};
    const down = (e) => {
      keys[e.code] = true;
      if (e.code === 'ArrowLeft') steer(game.current, game.current.target - 1.5);
      if (e.code === 'ArrowRight') steer(game.current, game.current.target + 1.5);
    };
    window.addEventListener('keydown', down);
    const t = setInterval(() => {
      const g = game.current;
      setHud({ squad: g.squad, flash: g.flash && g.t - g.flash.t < 1 ? g.flash : null, steps: g.steps, gems: g.gems, shield: g.shield, double: g.double });
      if (g.over && !ended.current) { ended.current = true; if (g.won) onBeat?.(level); setTimeout(() => onEnd(g.score), 1800); }
    }, 100);
    return () => { clearInterval(t); window.removeEventListener('keydown', down); };
  }, [onEnd, onBeat, level]);

  // Drag anywhere: the squad follows your finger sideways.
  const onDown = (e) => { dragX.current = { x: e.clientX, start: game.current.target }; };
  const onMove = (e) => {
    if (!dragX.current) return;
    const dx = (e.clientX - dragX.current.x) / (window.innerWidth / 2);
    steer(game.current, dragX.current.start + dx * LANE * 1.4);
  };
  const onUp = () => { dragX.current = null; };

  const g = game.current;
  return (
    <div style={{ position: 'fixed', inset: 0, touchAction: 'none' }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
      <Canvas camera={{ fov: 55, position: [0, 7, 10] }} dpr={[1, 1.5]}>
        <Scene game={game} onEvents={onEvents} />
      </Canvas>
      <div className="hud">
        <div className="hud-top" style={{ justifyContent: 'center', width: '100%' }}>
          <span className="pill" style={{ fontSize: 26 }}>🟠 {hud.squad}</span>
          {hud.steps > 0 && <span className="pill" style={{ fontSize: 26 }}>×{hud.steps}</span>}
          {hud.gems > 0 && <span className="pill" style={{ fontSize: 22 }}>💎 {hud.gems}</span>}
          {hud.shield && <span className="pill" style={{ fontSize: 22 }}>{POWERS.shield.icon}</span>}
          {hud.double && <span className="pill" style={{ fontSize: 22 }}>{POWERS.double.icon}</span>}
        </div>
        {hud.flash && <div className="toast" style={{ fontSize: 34, background: hud.flash.good ? '#3cbf8a' : '#ff5c5c' }}>{hud.flash.text}</div>}
        {g.t < 3 && <div className="toast" style={{ top: '60%' }}>Drag left or right: pick gates, dodge red armies and walls!</div>}
        {g.over && <div className="toast" style={{ top: '45%' }}>{g.won ? `Army of ${g.score}!` : 'Squad wiped... nice try!'}</div>}
      </div>
    </div>
  );
}

