// Toys: the prop in your hand, and the just-for-fun effects USE makes.
// Effects never touch anyone; they play where they land and fade away.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { toyById } from '../config/stuff.js';

const PARTY = ['#ff5c8a', '#ffcc33', '#3cbf8a', '#3d9bff', '#b07cff', '#ff7a1a'];
export const FX_LIFE = { fireworks: 4.5, bubblestorm: 6, rainbow: 6, splat: 6 };
export const fxLife = (fx) => FX_LIFE[fx] || 2.5;

// Small seeded random so every screen draws the same burst.
function seeded(seed) {
  let s = Math.floor(seed * 9973) % 2147483647 || 1;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

// The prop in your hand. use = counter that goes up each USE.
export function HeldToy({ id, use = 0 }) {
  const toy = toyById(id);
  const g = useRef();
  const last = useRef(use);
  const t0 = useRef(0);
  useFrame((_, dt) => {
    if (!g.current || !toy) return;
    if (use !== last.current) { last.current = use; t0.current = 1.5; }
    t0.current = Math.max(0, t0.current - dt);
    const on = t0.current > 0;
    const t = performance.now() / 1000;
    if (toy.fx === 'spin') g.current.rotation.z = on ? t * 20 : 0;
    if (toy.fx === 'wave') g.current.rotation.z = on ? Math.sin(t * 14) * 0.6 : 0;
    if (toy.fx === 'open') g.current.scale.set(1, 1, 1).multiplyScalar(on ? 1.6 : 1);
    if (toy.fx === 'float') g.current.position.y = on ? 0.3 + Math.sin(t * 6) * 0.1 : 0;
  });
  if (!toy) return null;
  let model;
  switch (id) {
    case 'lollipop': model = <group><mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.02, 0.02, 0.7, 6]} /><meshStandardMaterial color="#fff" /></mesh><mesh position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 0.06, 16]} /><meshStandardMaterial color={toy.color} /></mesh></group>; break;
    case 'foam-finger': model = <group><mesh position={[0, 0.35, 0]}><boxGeometry args={[0.3, 0.4, 0.1]} /><meshStandardMaterial color={toy.color} /></mesh><mesh position={[0.05, 0.7, 0]}><boxGeometry args={[0.09, 0.35, 0.09]} /><meshStandardMaterial color={toy.color} /></mesh></group>; break;
    case 'mic': model = <group><mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.04, 0.03, 0.35, 8]} /><meshStandardMaterial color={toy.color} /></mesh><mesh position={[0, 0.42, 0]}><sphereGeometry args={[0.08, 10, 8]} /><meshStandardMaterial color="#c9c4d6" /></mesh></group>; break;
    case 'umbrella': model = <group><mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.02, 0.02, 1, 6]} /><meshStandardMaterial color="#3a3450" /></mesh><mesh position={[0, 1, 0]}><coneGeometry args={[0.45, 0.25, 8, 1, true]} /><meshStandardMaterial color={toy.color} side={2} /></mesh></group>; break;
    case 'balloons': model = <group>{[[-0.15, 1.2], [0.15, 1.3], [0, 1.45]].map(([x, y], i) => <group key={i}><mesh position={[x, y, 0]}><sphereGeometry args={[0.17, 10, 8]} /><meshStandardMaterial color={PARTY[i]} /></mesh><mesh position={[x / 2, y / 2 + 0.05, 0]} rotation={[0, 0, -x]}><cylinderGeometry args={[0.006, 0.006, y, 3]} /><meshStandardMaterial color="#fff" /></mesh></group>)}</group>; break;
    case 'sparkler': model = <group><mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.012, 0.012, 0.6, 4]} /><meshStandardMaterial color="#8a8598" /></mesh><mesh position={[0, 0.62, 0]}><sphereGeometry args={[0.06, 6, 5]} /><meshBasicMaterial color="#fff6b0" /></mesh></group>; break;
    case 'fidget': model = <group position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>{[0, 1, 2].map((i) => <mesh key={i} position={[Math.cos(i * 2.09) * 0.1, 0, Math.sin(i * 2.09) * 0.1]}><cylinderGeometry args={[0.06, 0.06, 0.04, 10]} /><meshStandardMaterial color={toy.color} /></mesh>)}</group>; break;
    default:
      // throwables and big toys: a little ball or box in your hand
      model = toy.kind === 'big'
        ? <mesh position={[0, 0.15, 0]}><boxGeometry args={[0.3, 0.3, 0.3]} /><meshStandardMaterial color={toy.color} /></mesh>
        : <mesh position={[0, 0.12, 0]}><sphereGeometry args={[0.12, 10, 8]} /><meshStandardMaterial color={toy.color} /></mesh>;
  }
  return <group position={[0.55, 0.6, 0.15]}><group ref={g}>{model}</group></group>;
}

// Particles that fly out from a point with gravity: p = p0 + v t + g t² / 2.
function Burst({ fx, seed, count, colors, speed = 4, up = 4, gravity = -6, size = 0.08, shape = 'box', floaty = false }) {
  const parts = useMemo(() => {
    const r = seeded(seed);
    return Array.from({ length: count }, () => ({
      vx: (r() - 0.5) * speed, vy: up * (0.5 + r()), vz: (r() - 0.5) * speed, c: colors[Math.floor(r() * colors.length)], s: size * (0.6 + r() * 0.8), w: r() * 6,
    }));
  }, [seed, count, colors, speed, up, size]);
  const refs = useRef([]);
  useFrame(() => {
    const t = fx.age;
    parts.forEach((p, i) => {
      const m = refs.current[i];
      if (!m) return;
      const y = floaty ? p.vy * 0.3 * t + Math.sin(t * 3 + p.w) * 0.1 : p.vy * t + 0.5 * gravity * t * t;
      m.position.set(p.vx * t * (floaty ? 0.3 : 1), Math.max(0.05, 1 + y), p.vz * t * (floaty ? 0.3 : 1));
      m.rotation.set(t * 5 + p.w, t * 3, 0);
    });
  });
  return parts.map((p, i) => (
    <mesh key={i} ref={(m) => { refs.current[i] = m; }}>
      {shape === 'ball' ? <sphereGeometry args={[p.s, 8, 6]} /> : <boxGeometry args={[p.s, p.s, p.s * 0.3]} />}
      <meshStandardMaterial color={p.c} transparent opacity={shape === 'ball' && floaty ? 0.5 : 1} emissive={shape === 'ball' ? '#224466' : '#000'} />
    </mesh>
  ));
}

// A thrown thing flying out (and back for the boomerang).
function Flyer({ fx, toy }) {
  const m = useRef();
  useFrame(() => {
    if (!m.current) return;
    const t = Math.min(1, fx.age / 1.6);
    const back = toy.fx === 'boomerang';
    const dist = back ? Math.sin(t * Math.PI) * 7 : t * 9;
    const side = back ? Math.sin(t * Math.PI * 2) * 2 : 0;
    m.current.position.set(side, back ? 1.2 : 1.2 + Math.sin(t * Math.PI) * 1.5 - t, dist);
    m.current.rotation.y = fx.age * 15;
  });
  return (
    <mesh ref={m}>
      {toy.fx === 'frisbee' ? <cylinderGeometry args={[0.25, 0.25, 0.05, 14]} /> : <boxGeometry args={[0.5, 0.06, 0.12]} />}
      <meshStandardMaterial color={toy.color} />
    </mesh>
  );
}

function Fireworks({ fx }) {
  const shells = useMemo(() => { const r = seeded(fx.seed); return [0, 1, 2, 3].map((i) => ({ x: (r() - 0.5) * 8, z: 4 + r() * 6, at: i * 0.6, c: PARTY.slice(i, i + 3) })); }, [fx.seed]);
  return shells.map((s, i) => <Shell key={i} fx={fx} s={s} />);
}
function Shell({ fx, s }) {
  const rocket = useRef();
  const burst = useRef();
  const local = useMemo(() => ({ age: 0 }), []);
  useFrame(() => {
    const t = fx.age - s.at;
    if (rocket.current) { rocket.current.visible = t > 0 && t < 1; rocket.current.position.set(s.x, Math.max(0, t) * 12, s.z); }
    local.age = t - 1;
    if (burst.current) burst.current.visible = t > 1;
  });
  return (
    <group>
      <mesh ref={rocket}><sphereGeometry args={[0.12, 6, 5]} /><meshBasicMaterial color="#fff6b0" /></mesh>
      <group ref={burst} position={[s.x, 11, s.z]}><Burst fx={local} seed={s.x} count={26} colors={s.c} speed={9} up={3} gravity={-2} size={0.25} shape="ball" /></group>
    </group>
  );
}

function Rainbow({ fx }) {
  const g = useRef();
  useFrame(() => {
    if (!g.current) return;
    const k = Math.min(1, fx.age * 1.5) * Math.min(1, (fxLife('rainbow') - fx.age) * 1.5);
    g.current.scale.setScalar(Math.max(0.01, k));
  });
  return (
    <group ref={g} position={[0, 0, 6]}>
      {PARTY.map((c, i) => <mesh key={c}><torusGeometry args={[6 - i * 0.35, 0.18, 6, 32, Math.PI]} /><meshBasicMaterial color={c} transparent opacity={0.85} /></mesh>)}
    </group>
  );
}

function Splat({ fx, toy }) {
  const m = useRef();
  useFrame(() => { if (m.current) m.current.material.opacity = Math.max(0, 0.9 - fx.age / fxLife('splat')); });
  return (
    <mesh ref={m} position={[0, 0.03, 3.5]} rotation={[-Math.PI / 2, 0, fx.seed * 6]}>
      <circleGeometry args={[0.9, 9]} />
      <meshBasicMaterial color={toy.color} transparent opacity={0.9} />
    </mesh>
  );
}

function Notes({ fx }) {
  const refs = useRef([]);
  useFrame(() => {
    refs.current.forEach((m, i) => { if (m) m.position.set(Math.sin(fx.age * 2 + i) * 0.5, 2 + fx.age * 0.8 + i * 0.3, 0); });
  });
  return [0, 1, 2].map((i) => (
    <group key={i} ref={(m) => { refs.current[i] = m; }}>
      <mesh><sphereGeometry args={[0.08, 6, 5]} /><meshBasicMaterial color="#1b1622" /></mesh>
      <mesh position={[0.07, 0.15, 0]}><boxGeometry args={[0.02, 0.3, 0.02]} /><meshBasicMaterial color="#1b1622" /></mesh>
    </group>
  ));
}

// One effect in the world. fx = { toy, x, z, rot, seed, age } (age updated by the caller).
export function ToyFX({ fx }) {
  const toy = toyById(fx.toy);
  if (!toy) return null;
  let body = null;
  switch (toy.fx) {
    case 'confetti': body = <group position={[0, 0, 1.5]}><Burst fx={fx} seed={fx.seed} count={40} colors={PARTY} /></group>; break;
    case 'glitter': body = <group position={[0, 0, 3]}><Burst fx={fx} seed={fx.seed} count={50} colors={['#ffd23d', '#fff6b0', '#ffffff']} size={0.05} speed={6} /></group>; break;
    case 'snow': body = <group position={[0, 0, 3]}><Burst fx={fx} seed={fx.seed} count={24} colors={['#ffffff', '#e8f4ff']} shape="ball" size={0.14} /></group>; break;
    case 'bubbles': body = <group position={[0, 0, 1.2]}><Burst fx={fx} seed={fx.seed} count={14} colors={['#bfe9ff', '#ffd6ec']} shape="ball" size={0.18} floaty /></group>; break;
    case 'bubblestorm': body = <Burst fx={fx} seed={fx.seed} count={40} colors={['#bfe9ff', '#ffd6ec', '#d0ffe8']} shape="ball" size={0.25} speed={14} up={4} floaty />; break;
    case 'sparks': body = <group position={[0.55, 0.6, 0.15]}><Burst fx={fx} seed={fx.seed} count={20} colors={['#fff6b0', '#ffcc33']} size={0.04} speed={2} up={1.5} gravity={-3} /></group>; break;
    case 'splat': body = <Splat fx={fx} toy={toy} />; break;
    case 'frisbee':
    case 'boomerang': body = <Flyer fx={fx} toy={toy} />; break;
    case 'notes': body = <Notes fx={fx} />; break;
    case 'fireworks': body = <Fireworks fx={fx} />; break;
    case 'rainbow': body = <Rainbow fx={fx} />; break;
    default: body = null;
  }
  return <group position={[fx.x, 0, fx.z]} rotation={[0, fx.rot || 0, 0]}>{body}</group>;
}
