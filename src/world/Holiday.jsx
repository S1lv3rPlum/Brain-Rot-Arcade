// Holiday themes in the world: falling weather around you, decorations
// along the roads and plaza, a centerpiece on the fountain, and the 5 hidden
// things for the holiday hunt.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { WORLD_RADIUS } from './layout.js';

const M = ({ c, e, ...r }) => <meshStandardMaterial color={c} emissive={e || '#000'} flatShading {...r} />;
const PARTY = ['#ff5c8a', '#ffcc33', '#3cbf8a', '#3d9bff', '#b07cff', '#ff7a1a'];

// ---------- decorations ----------
export function HolidayProp({ kind, n = 0 }) {
  switch (kind) {
    case 'snowman':
      return (
        <group>
          {[[0.55, 0.5], [0.4, 1.25], [0.28, 1.8]].map(([r, y]) => <mesh key={y} position={[0, y, 0]} castShadow><sphereGeometry args={[r, 14, 10]} /><M c="#ffffff" /></mesh>)}
          <mesh position={[0, 1.8, 0.27]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.05, 0.25, 8]} /><M c="#ff7a1a" /></mesh>
          {[-0.09, 0.09].map((x) => <mesh key={x} position={[x, 1.88, 0.24]}><sphereGeometry args={[0.035, 6, 5]} /><M c="#1b1622" /></mesh>)}
          <mesh position={[0, 2.1, 0]}><cylinderGeometry args={[0.2, 0.2, 0.3, 12]} /><M c="#1b1622" /></mesh>
          <mesh position={[0, 1.55, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.06, 6, 14]} /><M c="#d7261e" /></mesh>
        </group>
      );
    case 'gingerbread':
      return (
        <group position={[0, 0.1, 0]}>
          <mesh position={[0, 0.7, 0]} scale={[0.35, 0.45, 0.1]}><sphereGeometry args={[1, 10, 8]} /><M c="#b0703a" /></mesh>
          <mesh position={[0, 1.3, 0]}><cylinderGeometry args={[0.26, 0.26, 0.12, 14]} /><M c="#b0703a" /></mesh>
          {[-1, 1].map((sd) => <mesh key={`a${sd}`} position={[sd * 0.42, 0.85, 0]} rotation={[0, 0, sd * 0.9]} scale={[0.1, 0.25, 0.08]}><sphereGeometry args={[1, 6, 4]} /><M c="#b0703a" /></mesh>)}
          {[-1, 1].map((sd) => <mesh key={`l${sd}`} position={[sd * 0.18, 0.25, 0]} scale={[0.11, 0.28, 0.08]}><sphereGeometry args={[1, 6, 4]} /><M c="#b0703a" /></mesh>)}
          {[0.85, 0.65, 0.45].map((y) => <mesh key={y} position={[0, y, 0.1]}><sphereGeometry args={[0.04, 6, 5]} /><M c={y > 0.7 ? '#d7261e' : '#3cbf3c'} /></mesh>)}
          {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, 1.34, 0.07]}><sphereGeometry args={[0.03, 6, 5]} /><M c="#ffffff" /></mesh>)}
        </group>
      );
    case 'reindeer':
      return (
        <group>
          {[[-0.3, 0.35], [0.3, 0.35], [-0.3, -0.35], [0.3, -0.35]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.35, z]}><cylinderGeometry args={[0.06, 0.06, 0.7, 6]} /><M c="#7a4a24" /></mesh>)}
          <mesh position={[0, 0.85, 0]} scale={[0.4, 0.3, 0.6]}><sphereGeometry args={[1, 10, 8]} /><M c="#9a6a3a" /></mesh>
          <mesh position={[0, 1.3, 0.55]} scale={[0.2, 0.22, 0.28]}><sphereGeometry args={[1, 10, 8]} /><M c="#9a6a3a" /></mesh>
          <mesh position={[0, 1.28, 0.84]}><sphereGeometry args={[0.07, 8, 6]} /><M c="#ff2a2a" e="#661010" /></mesh>
          {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.12, 1.65, 0.5]} rotation={[0, 0, sd * -0.4]}><cylinderGeometry args={[0.025, 0.035, 0.45, 5]} /><M c="#5a3a1a" /></mesh>)}
        </group>
      );
    case 'candy-cane':
      return (
        <group>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <mesh key={i} position={[0, 0.15 + i * 0.25, 0]}><cylinderGeometry args={[0.09, 0.09, 0.25, 8]} /><M c={i % 2 ? '#ffffff' : '#ff3a3a'} /></mesh>)}
          <mesh position={[-0.2, 2.1, 0]}><torusGeometry args={[0.2, 0.09, 6, 10, Math.PI]} /><M c="#ff3a3a" /></mesh>
        </group>
      );
    case 'party-popper':
      return (
        <group position={[0, 0.2, 0]}>
          <mesh position={[0, 0.4, 0]} rotation={[0.2, 0, 0.2]}><coneGeometry args={[0.25, 0.8, 10]} /><M c="#ffcc33" /></mesh>
          {PARTY.map((c, i) => <mesh key={c} position={[Math.sin(i) * 0.3, 0.95 + (i % 3) * 0.12, Math.cos(i) * 0.3]}><boxGeometry args={[0.08, 0.08, 0.02]} /><M c={c} /></mesh>)}
        </group>
      );
    case 'balloon':
    case 'heart-balloon':
      return (
        <group>
          <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.01, 0.01, 1.8, 3]} /><M c="#ffffff" /></mesh>
          {kind === 'heart-balloon'
            ? <group position={[0, 2, 0]}>{[-0.15, 0.15].map((x) => <mesh key={x} position={[x, 0.1, 0]}><sphereGeometry args={[0.24, 10, 8]} /><M c="#ff5c8a" /></mesh>)}<mesh position={[0, -0.1, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.34, 0.34, 0.3]} /><M c="#ff5c8a" /></mesh></group>
            : <mesh position={[0, 2.05, 0]} scale={[1, 1.2, 1]}><sphereGeometry args={[0.32, 12, 10]} /><M c={PARTY[n % 6]} /></mesh>}
        </group>
      );
    case 'lantern':
    case 'lantern-orange':
      return (
        <group>
          <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.04, 0.04, 2, 5]} /><M c="#3a2a1a" /></mesh>
          <mesh position={[0, 2.1, 0]} scale={[1, 0.8, 1]}><sphereGeometry args={[0.35, 12, 10]} /><M c={kind === 'lantern' ? '#e8402f' : '#ff9f1a'} e={kind === 'lantern' ? '#801010' : '#804000'} /></mesh>
          {[1.85, 2.35].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.15, 0.15, 0.06, 10]} /><M c="#ffcc33" /></mesh>)}
        </group>
      );
    case 'red-envelope':
    case 'love-letter':
      return (
        <group position={[0, 0.7, 0]} rotation={[0, 0, 0.1]}>
          <mesh><boxGeometry args={[0.6, kind === 'red-envelope' ? 0.85 : 0.45, 0.06]} /><M c={kind === 'red-envelope' ? '#e8402f' : '#ffffff'} /></mesh>
          <mesh position={[0, kind === 'red-envelope' ? 0.1 : 0, 0.04]}><circleGeometry args={[0.12, 12]} /><M c={kind === 'red-envelope' ? '#ffcc33' : '#ff5c8a'} /></mesh>
        </group>
      );
    case 'heart':
      return (
        <group position={[0, 0.8, 0]}>
          {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, 0.15, 0]}><sphereGeometry args={[0.3, 12, 10]} /><M c="#ff5c8a" /></mesh>)}
          <mesh position={[0, -0.15, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.45, 0.45, 0.4]} /><M c="#ff5c8a" /></mesh>
        </group>
      );
    case 'clover':
      return (
        <group position={[0, 0.9, 0]}>
          <mesh position={[0, -0.5, 0]}><cylinderGeometry args={[0.04, 0.04, 0.9, 5]} /><M c="#2a8a2a" /></mesh>
          {[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2; return [-1, 1].map((sd) => <mesh key={`${i}${sd}`} position={[Math.sin(a) * 0.25 + sd * Math.cos(a) * 0.1, Math.cos(a) * 0.25 - sd * Math.sin(a) * 0.1, 0]}><sphereGeometry args={[0.16, 10, 8]} /><M c="#3cbf3c" /></mesh>); })}
        </group>
      );
    case 'pot-of-gold':
      return (
        <group>
          <mesh position={[0, 0.35, 0]}><sphereGeometry args={[0.45, 12, 10, 0, Math.PI * 2, Math.PI / 4, Math.PI * 0.75]} /><M c="#1b1622" side={2} /></mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.sin(i) * 0.2, 0.68 + (i % 2) * 0.06, Math.cos(i) * 0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.03, 10]} /><meshStandardMaterial color="#ffcc33" metalness={0.8} roughness={0.2} /></mesh>)}
        </group>
      );
    case 'egg':
      return <mesh position={[0, 0.45, 0]} scale={[0.32, 0.42, 0.32]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#ffcc33" metalness={0.5} roughness={0.3} emissive="#553300" /></mesh>;
    case 'bunny':
      return (
        <group>
          <mesh position={[0, 0.35, 0]} scale={[0.35, 0.35, 0.42]}><sphereGeometry args={[1, 10, 8]} /><M c="#ffffff" /></mesh>
          <mesh position={[0, 0.75, 0.25]}><sphereGeometry args={[0.22, 10, 8]} /><M c="#ffffff" /></mesh>
          {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, 1.1, 0.22]} scale={[0.06, 0.22, 0.04]}><sphereGeometry args={[1, 6, 4]} /><M c="#ffd6ec" /></mesh>)}
        </group>
      );
    case 'flowers':
      return (
        <group>
          {[0, 1, 2, 3, 4].map((i) => (
            <group key={i} position={[Math.sin(i * 1.3) * 0.4, 0, Math.cos(i * 1.3) * 0.4]}>
              <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.02, 0.02, 0.5, 4]} /><M c="#3a8a3a" /></mesh>
              <mesh position={[0, 0.55, 0]}><sphereGeometry args={[0.1, 8, 6]} /><M c={PARTY[i]} /></mesh>
            </group>
          ))}
        </group>
      );
    case 'star':
      return (
        <group position={[0, 1.2, 0]}>
          <mesh position={[0, -0.6, 0]}><cylinderGeometry args={[0.03, 0.03, 1.2, 4]} /><M c="#c9c4d6" /></mesh>
          <mesh rotation={[0, 0, Math.PI / 10]}><cylinderGeometry args={[0.35, 0.35, 0.08, 5]} /><M c="#ffffff" e="#5a5a80" /></mesh>
        </group>
      );
    case 'pumpkin':
      return (
        <group>
          <mesh position={[0, 0.35, 0]} scale={[1, 0.8, 1]}><sphereGeometry args={[0.45, 14, 10]} /><M c="#ff7a1a" /></mesh>
          <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.05, 0.06, 0.15, 6]} /><M c="#3a8a3a" /></mesh>
          {[-0.14, 0.14].map((x) => <mesh key={x} position={[x, 0.42, 0.4]}><coneGeometry args={[0.06, 0.09, 3]} /><M c="#1b1622" e="#ffaa00" /></mesh>)}
        </group>
      );
    case 'ghost':
      return (
        <group position={[0, 0.4, 0]}>
          <mesh position={[0, 0.7, 0]}><sphereGeometry args={[0.4, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c="#ffffff" transparent opacity={0.85} /></mesh>
          <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.4, 0.45, 0.6, 14, 1, true]} /><M c="#ffffff" transparent opacity={0.85} side={2} /></mesh>
          {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 0.78, 0.36]}><sphereGeometry args={[0.06, 6, 5]} /><M c="#1b1622" /></mesh>)}
        </group>
      );
    case 'candy-bucket':
      return (
        <group>
          <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.35, 0.28, 0.55, 12]} /><M c="#ff7a1a" /></mesh>
          {PARTY.slice(0, 4).map((c, i) => <mesh key={c} position={[Math.sin(i * 1.6) * 0.15, 0.6, Math.cos(i * 1.6) * 0.15]}><sphereGeometry args={[0.08, 6, 5]} /><M c={c} /></mesh>)}
          <mesh position={[0, 0.65, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.32, 0.02, 4, 12, Math.PI]} /><M c="#1b1622" /></mesh>
        </group>
      );
    case 'hay':
      return <mesh position={[0, 0.4, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.4, 0.4, 0.9, 12]} /><M c="#e8c060" /></mesh>;
    case 'turkey':
      return (
        <group>
          <mesh position={[0, 0.45, 0]} scale={[0.35, 0.35, 0.4]}><sphereGeometry args={[1, 10, 8]} /><M c="#7a4a24" /></mesh>
          <mesh position={[0, 0.8, 0.25]}><sphereGeometry args={[0.15, 8, 6]} /><M c="#7a4a24" /></mesh>
          <mesh position={[0, 0.72, 0.38]}><sphereGeometry args={[0.05, 6, 5]} /><M c="#d7261e" /></mesh>
          {[-2, -1, 0, 1, 2].map((i) => <mesh key={i} position={[i * 0.15, 0.85, -0.3]} rotation={[0.3, 0, i * -0.25]} scale={[0.1, 0.4, 0.04]}><sphereGeometry args={[1, 6, 4]} /><M c={['#c8501a', '#e8a030', '#8a3a10'][(i + 2) % 3]} /></mesh>)}
        </group>
      );
    default:
      return null;
  }
}

// ---------- the fountain centerpiece ----------
function Centerpiece({ kind }) {
  const spin = useRef();
  useFrame((_, dt) => { if (spin.current) spin.current.rotation.y += dt * 0.6; });
  switch (kind) {
    case 'tree':
      return (
        <group position={[0, 0.85, 0]}>
          <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.15, 0.2, 0.6, 8]} /><M c="#7a4a24" /></mesh>
          {[[1.1, 1, 0.8], [0.85, 0.9, 1.5], [0.6, 0.8, 2.1]].map(([r, h, y]) => <mesh key={y} position={[0, y, 0]} castShadow><coneGeometry args={[r, h, 10]} /><M c="#2a8a3a" /></mesh>)}
          <mesh position={[0, 2.65, 0]}><octahedronGeometry args={[0.22]} /><M c="#ffcc33" e="#aa8800" /></mesh>
          {Array.from({ length: 14 }, (_, i) => { const a = i * 1.7; const y = 0.6 + (i % 7) * 0.25; const r = 1.05 - (y - 0.6) * 0.45; return <mesh key={i} position={[Math.sin(a) * r, y, Math.cos(a) * r]}><sphereGeometry args={[0.07, 6, 5]} /><M c={PARTY[i % 6]} e={PARTY[i % 6]} /></mesh>; })}
        </group>
      );
    case 'big-pumpkin':
      return <group position={[0, 0.85, 0]} scale={2.4}><HolidayProp kind="pumpkin" /></group>;
    case 'big-heart':
      return <group ref={spin} position={[0, 1.2, 0]} scale={1.8}><HolidayProp kind="heart" /></group>;
    case 'egg-tower':
      return (
        <group position={[0, 0.85, 0]}>
          {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.4 + i * 0.75, 0]} scale={[0.45 - i * 0.08, 0.55 - i * 0.1, 0.45 - i * 0.08]}><sphereGeometry args={[1, 14, 10]} /><M c={['#ff9ad0', '#9fd8ff', '#ffe066'][i]} /></mesh>)}
        </group>
      );
    case 'cornucopia':
      return (
        <group position={[0, 1, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2.4]}><coneGeometry args={[0.6, 1.6, 12, 1, true]} /><M c="#c89040" side={2} /></mesh>
          {['#ff7a1a', '#d7261e', '#ffcc33', '#3cbf3c'].map((c, i) => <mesh key={c} position={[0.7 + (i % 2) * 0.2, -0.2 + i * 0.15, (i - 1.5) * 0.25]}><sphereGeometry args={[0.18, 8, 6]} /><M c={c} /></mesh>)}
        </group>
      );
    case 'rainbow':
      return (
        <group position={[0, 0.8, 0]}>
          {['#ff5c5c', '#ff9f43', '#ffd23d', '#3cbf3c', '#3d9bff', '#b07cff'].map((c, i) => <mesh key={c}><torusGeometry args={[3.2 - i * 0.22, 0.11, 6, 32, Math.PI]} /><M c={c} e={c} emissiveIntensity={0.3} /></mesh>)}
          <group position={[-3, -0.8, 0]}><HolidayProp kind="pot-of-gold" /></group>
        </group>
      );
    case 'dragon':
      return (
        <group ref={spin} position={[0, 1.6, 0]}>
          {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 2.6, Math.sin(i) * 0.25, Math.cos(a) * 2.6]}><sphereGeometry args={[i === 0 ? 0.45 : 0.35 - i * 0.015, 10, 8]} /><M c={i % 2 ? '#ffcc33' : '#e8402f'} /></mesh>; })}
          <mesh position={[0.3, 0.45, 2.6]} rotation={[0, 0, -0.4]}><coneGeometry args={[0.08, 0.4, 5]} /><M c="#ffcc33" /></mesh>
        </group>
      );
    case 'countdown':
    case 'stars':
      return (
        <group ref={spin} position={[0, 2.2, 0]}>
          {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 1.2, Math.sin(i * 2) * 0.3, Math.cos(a) * 1.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.3, 0.3, 0.08, 5]} /><M c={kind === 'stars' ? ['#d7261e', '#ffffff', '#3d6bff'][i % 3] : PARTY[i]} e="#333" /></mesh>; })}
        </group>
      );
    default:
      return null;
  }
}

// ---------- falling weather that follows you ----------
const WEATHER = {
  snow: { colors: ['#ffffff'], fall: 1.6, size: 0.34, drift: 0.8 },
  confetti: { colors: PARTY, fall: 2.2, size: 0.18, drift: 1.2 },
  petals: { colors: ['#ffd6ec', '#ffffff', '#ff9ad0'], fall: 1.2, size: 0.2, drift: 1.5 },
  'petals-red': { colors: ['#e8402f', '#ffcc33'], fall: 1.2, size: 0.2, drift: 1.5 },
  hearts: { colors: ['#ff5c8a', '#ff9ad0'], fall: -0.6, size: 0.3, drift: 0.8 },
  clovers: { colors: ['#3cbf3c', '#2a8a2a'], fall: 1.3, size: 0.24, drift: 1.2 },
  leaves: { colors: ['#e07a20', '#c8401a', '#ffb020', '#8a3a10'], fall: 1.4, size: 0.28, drift: 2 },
};
const N = 600;
// A soft round dot so flakes and petals aren't squares.
let dotTex = null;
function dot() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 30, 0, Math.PI * 2); x.fill();
  dotTex = new THREE.CanvasTexture(c);
  return dotTex;
}

// Friendly bats flapping in circles overhead.
function Bats({ me }) {
  const g = useRef();
  const bats = useMemo(() => Array.from({ length: 10 }, (_, i) => ({ r: 6 + (i % 4) * 3, h: 6 + (i % 3) * 1.5, sp: 0.4 + (i % 5) * 0.12, ph: i * 0.9 })), []);
  useFrame(() => {
    if (!g.current) return;
    const t = performance.now() / 1000;
    g.current.position.set(me.current.x, 0, me.current.z);
    g.current.children.forEach((b, i) => {
      const s = bats[i];
      const a = t * s.sp + s.ph;
      b.position.set(Math.sin(a) * s.r, s.h + Math.sin(t * 2 + i) * 0.5, Math.cos(a) * s.r);
      b.rotation.y = a + Math.PI / 2;
      const flap = Math.sin(t * 14 + i) * 0.6;
      b.children[1].rotation.z = flap;
      b.children[2].rotation.z = -flap;
    });
  });
  return (
    <group ref={g}>
      {bats.map((_, i) => (
        <group key={i}>
          <mesh><sphereGeometry args={[0.18, 8, 6]} /><M c="#2a1a3a" /></mesh>
          <group><mesh position={[0.35, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.3, 0.5, 3]} /><M c="#3a2a4a" /></mesh></group>
          <group><mesh position={[-0.35, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.3, 0.5, 3]} /><M c="#3a2a4a" /></mesh></group>
        </group>
      ))}
    </group>
  );
}
const BOX = { w: 30, h: 12 };

function Weather({ kind, me }) {
  const w = WEATHER[kind];
  const ref = useRef();
  const data = useMemo(() => {
    const pos = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const seed = new Float32Array(N);
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * BOX.w;
      pos[i * 3 + 1] = Math.random() * BOX.h;
      pos[i * 3 + 2] = (Math.random() - 0.5) * BOX.w;
      c.set(w.colors[i % w.colors.length]);
      col.set([c.r, c.g, c.b], i * 3);
      seed[i] = Math.random() * 10;
    }
    return { pos, col, seed };
  }, [w]);
  useFrame((_, dt) => {
    const pts = ref.current;
    if (!pts) return;
    const m = me.current;
    pts.position.set(m.x, 0, m.z);
    const p = data.pos;
    const t = performance.now() / 1000;
    for (let i = 0; i < N; i++) {
      const s = data.seed[i];
      p[i * 3] += Math.sin(t * 0.7 + s) * w.drift * dt;
      p[i * 3 + 2] += Math.cos(t * 0.5 + s) * w.drift * dt * 0.6;
      p[i * 3 + 1] -= w.fall * (0.7 + (s % 1) * 0.6) * dt;
      if (p[i * 3 + 1] < 0) p[i * 3 + 1] += BOX.h;
      if (p[i * 3 + 1] > BOX.h) p[i * 3 + 1] -= BOX.h;
      for (const k of [0, 2]) {
        if (p[i * 3 + k] > BOX.w / 2) p[i * 3 + k] -= BOX.w;
        if (p[i * 3 + k] < -BOX.w / 2) p[i * 3 + k] += BOX.w;
      }
    }
    pts.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[data.col, 3]} />
      </bufferGeometry>
      <pointsMaterial size={w.size} map={dot()} alphaTest={0.4} vertexColors sizeAttenuation transparent depthWrite={false} />
    </points>
  );
}

// ---------- hunt items: bob and sparkle until found ----------
function HuntItem({ spot, prop }) {
  const g = useRef();
  useFrame(() => {
    if (!g.current) return;
    const t = performance.now() / 1000;
    g.current.position.y = 0.3 + Math.sin(t * 2 + spot.id) * 0.2;
    g.current.rotation.y = t * 1.5;
  });
  return (
    <group position={[spot.x, 0, spot.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><ringGeometry args={[0.9, 1.15, 24]} /><meshBasicMaterial color="#fff6b0" transparent opacity={0.7} /></mesh>
      <group ref={g} scale={0.8}><HolidayProp kind={prop} /></group>
      {/* a tall soft beam so you can spot it from across the world */}
      <mesh position={[0, 5, 0]}><cylinderGeometry args={[0.35, 0.9, 10, 16, 1, true]} /><meshBasicMaterial color="#fff6b0" transparent opacity={0.28} depthWrite={false} side={2} /></mesh>
    </group>
  );
}

// Decoration spots: around the plaza, and along each ring road between lots.
function decorSpots() {
  const out = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.31; out.push({ x: Math.sin(a) * 11.5, z: -Math.cos(a) * 11.5, rot: -a }); }
  for (const r of [22.4, 38.4, 54.4, 70.4]) {
    const n = Math.round(r / 3.4);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.17; out.push({ x: Math.sin(a) * r, z: -Math.cos(a) * r, rot: -a }); }
  }
  // never on the 4 straight paths
  return out.filter((p) => Math.abs(p.x) > 2.6 && Math.abs(p.z) > 2.6);
}

export default function HolidayLayer({ holiday, me, hunt, found }) {
  const spots = useMemo(() => decorSpots(), []);
  if (!holiday) return null;
  // Never decorate with the thing you're hunting for, or kids chase decorations.
  const decor = holiday.props.filter((p) => p !== holiday.find.prop);
  const props = decor.length ? decor : holiday.props;
  return (
    <group>
      {holiday.ground && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <circleGeometry args={[WORLD_RADIUS + 20, 64]} />
          <meshStandardMaterial color={holiday.ground} transparent opacity={0.5} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      )}
      {spots.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation={[0, s.rot + Math.PI, 0]}>
          <HolidayProp kind={props[i % props.length]} n={i} />
        </group>
      ))}
      <Centerpiece kind={holiday.centerpiece} />
      {WEATHER[holiday.weather] && <Weather kind={holiday.weather} me={me} />}
      {holiday.weather === 'bats' && <Bats me={me} />}
      {hunt.filter((s) => !found.includes(s.id)).map((s) => <HuntItem key={s.id} spot={s} prop={holiday.find.prop} />)}
    </group>
  );
}
