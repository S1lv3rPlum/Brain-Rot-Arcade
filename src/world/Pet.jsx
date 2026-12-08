// Low-poly pets built from simple shapes. trick: a number that goes up each
// time the pet should do a trick (spin + hop).
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { petById } from '../config/stuff.js';

// Rainbow Axolotl: rainbow gills and a rainbow stripe down its back.
const RAINBOW = ['#ff5c5c', '#ff9f43', '#ffd23d', '#3cbf3c', '#3d9bff', '#b07cff'];

const Mat = ({ c, look }) => (look?.golden
  ? <meshStandardMaterial color={c} metalness={0.7} roughness={0.25} emissive="#553300" flatShading />
  : <meshStandardMaterial color={c} flatShading roughness={0.7} emissive={look?.sparkle ? '#221060' : '#000'} />);

function Eyes({ y = 0.42, z = 0.3, x = 0.1, s = 0.06 }) {
  return (
    <group>
      {[-x, x].map((ex) => (
        <group key={ex} position={[ex, y, z]}>
          <mesh><sphereGeometry args={[s, 8, 6]} /><meshStandardMaterial color="#fff" /></mesh>
          <mesh position={[0, 0, s * 0.7]}><sphereGeometry args={[s * 0.5, 6, 5]} /><meshStandardMaterial color="#111" /></mesh>
        </group>
      ))}
    </group>
  );
}

function Legs({ c, look, w = 0.14, d = 0.16, h = 0.16 }) {
  return [[-w, d], [w, d], [-w, -d], [w, -d]].map(([x, z]) => (
    <mesh key={`${x}${z}`} position={[x, h / 2, z]}><cylinderGeometry args={[0.05, 0.05, h, 6]} /><Mat c={c} look={look} /></mesh>
  ));
}

export function PetModel({ kind, color, accent, look }) {
  const c = color;
  const a = accent;
  switch (kind) {
    case 'cat':
    case 'dog':
    case 'fox':
    case 'raccoon':
      return (
        <group>
          <Legs c={c} look={look} />
          <mesh position={[0, 0.27, 0]} scale={[0.22, 0.17, 0.3]}><sphereGeometry args={[1, 10, 8]} /><Mat c={c} look={look} /></mesh>
          <mesh position={[0, 0.42, 0.24]}><sphereGeometry args={[0.16, 10, 8]} /><Mat c={c} look={look} /></mesh>
          {kind === 'dog'
            ? [-0.13, 0.13].map((x) => <mesh key={x} position={[x, 0.43, 0.2]} scale={[0.05, 0.12, 0.08]}><sphereGeometry args={[1, 6, 5]} /><Mat c={a} look={look} /></mesh>)
            : [-0.08, 0.08].map((x) => <mesh key={x} position={[x, 0.58, 0.22]}><coneGeometry args={[0.05, 0.12, 4]} /><Mat c={kind === 'raccoon' ? c : kind === 'fox' ? c : a} look={look} /></mesh>)}
          {kind === 'raccoon' && <mesh position={[0, 0.44, 0.33]} scale={[0.15, 0.05, 0.05]}><sphereGeometry args={[1, 8, 6]} /><Mat c={a} look={look} /></mesh>}
          <mesh position={[0, 0.37, 0.39]}><sphereGeometry args={[0.035, 6, 5]} /><meshStandardMaterial color="#1b1622" /></mesh>
          <mesh position={[0, 0.35, -0.32]} rotation={[-0.8, 0, 0]} scale={kind === 'fox' || kind === 'raccoon' ? [0.08, 0.2, 0.08] : [0.04, 0.16, 0.04]}><sphereGeometry args={[1, 6, 5]} /><Mat c={kind === 'fox' ? a : kind === 'raccoon' ? a : c} look={look} /></mesh>
          <Eyes y={0.46} z={0.34} x={0.07} s={0.04} />
        </group>
      );
    case 'bunny':
      return (
        <group>
          <mesh position={[0, 0.2, 0]} scale={[0.2, 0.2, 0.24]}><sphereGeometry args={[1, 10, 8]} /><Mat c={c} look={look} /></mesh>
          <mesh position={[0, 0.38, 0.14]}><sphereGeometry args={[0.14, 10, 8]} /><Mat c={c} look={look} /></mesh>
          {[-0.06, 0.06].map((x) => <mesh key={x} position={[x, 0.6, 0.12]} scale={[0.04, 0.16, 0.03]}><sphereGeometry args={[1, 6, 5]} /><Mat c={c} look={look} /></mesh>)}
          <mesh position={[0, 0.22, -0.24]}><sphereGeometry args={[0.07, 6, 5]} /><Mat c={a} look={look} /></mesh>
          <Eyes y={0.42} z={0.25} x={0.06} s={0.035} />
        </group>
      );
    case 'frog':
    case 'axolotl':
      return (
        <group>
          <mesh position={[0, 0.16, 0]} scale={[0.26, 0.15, kind === 'axolotl' ? 0.36 : 0.26]}><sphereGeometry args={[1, 10, 8]} /><Mat c={c} look={look} /></mesh>
          {kind === 'frog'
            ? [-0.12, 0.12].map((x) => <mesh key={x} position={[x, 0.3, 0.12]}><sphereGeometry args={[0.08, 8, 6]} /><Mat c={c} look={look} /></mesh>)
            : [-1, 1].flatMap((sd) => [0, 1, 2].map((i) => <mesh key={`${sd}${i}`} position={[sd * 0.22, 0.25 + i * 0.05, 0.12 - i * 0.04]} rotation={[0, 0, sd * (0.6 + i * 0.3)]} scale={[0.1, 0.025, 0.025]}><sphereGeometry args={[1, 6, 4]} /><Mat c={look?.rainbow ? RAINBOW[(i + (sd > 0 ? 3 : 0)) % 6] : a} look={look} /></mesh>))}
          {look?.rainbow && RAINBOW.map((rc, i) => <mesh key={rc} position={[0, 0.3, 0.12 - i * 0.09]} scale={[0.05, 0.03, 0.045]}><sphereGeometry args={[1, 6, 4]} /><Mat c={rc} look={look} /></mesh>)}
          <Eyes y={0.3} z={kind === 'frog' ? 0.17 : 0.3} x={0.12} s={0.05} />
          <mesh position={[0, 0.2, 0.25]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.07, 0.015, 4, 8, Math.PI]} /><meshStandardMaterial color="#1b1622" /></mesh>
          {kind === 'axolotl' && <mesh position={[0, 0.15, -0.42]} scale={[0.04, 0.1, 0.18]}><sphereGeometry args={[1, 6, 5]} /><Mat c={c} look={look} /></mesh>}
        </group>
      );
    case 'turtle':
      return (
        <group>
          <Legs c={a} look={look} w={0.14} d={0.14} h={0.08} />
          <mesh position={[0, 0.16, 0]} scale={[0.28, 0.16, 0.3]}><sphereGeometry args={[1, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c={c} look={look} /></mesh>
          <mesh position={[0, 0.17, 0]} scale={[0.29, 0.05, 0.31]}><cylinderGeometry args={[1, 1, 1, 10]} /><Mat c={a} look={look} /></mesh>
          <mesh position={[0, 0.18, 0.34]}><sphereGeometry args={[0.09, 8, 6]} /><Mat c={a} look={look} /></mesh>
          <Eyes y={0.22} z={0.4} x={0.04} s={0.025} />
        </group>
      );
    case 'snail':
      return (
        <group>
          <mesh position={[0, 0.07, 0.05]} scale={[0.1, 0.07, 0.32]}><sphereGeometry args={[1, 8, 6]} /><Mat c={a} look={look} /></mesh>
          <mesh position={[0, 0.25, -0.06]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.13, 0.08, 8, 14]} /><Mat c={c} look={look} /></mesh>
          {[-0.04, 0.04].map((x) => <mesh key={x} position={[x, 0.2, 0.32]} rotation={[0.3, 0, x * 3]}><cylinderGeometry args={[0.012, 0.012, 0.18, 4]} /><Mat c={a} look={look} /></mesh>)}
          <Eyes y={0.3} z={0.35} x={0.065} s={0.03} />
        </group>
      );
    case 'seal':
      return (
        <group>
          <mesh position={[0, 0.17, 0]} scale={[0.2, 0.17, 0.34]}><sphereGeometry args={[1, 10, 8]} /><Mat c={c} look={look} /></mesh>
          <mesh position={[0, 0.36, 0.22]}><sphereGeometry args={[0.15, 10, 8]} /><Mat c={c} look={look} /></mesh>
          {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, 0.08, 0.08]} rotation={[0, 0, x * 3]} scale={[0.1, 0.02, 0.06]}><sphereGeometry args={[1, 6, 4]} /><Mat c={c} look={look} /></mesh>)}
          {/* sigma sunglasses */}
          <mesh position={[0, 0.4, 0.36]}><boxGeometry args={[0.24, 0.06, 0.02]} /><meshStandardMaterial color={a} /></mesh>
          <mesh position={[0, 0.32, 0.37]}><sphereGeometry args={[0.03, 6, 5]} /><meshStandardMaterial color="#1b1622" /></mesh>
        </group>
      );
    case 'owl':
      return (
        <group>
          <mesh position={[0, 0.28, 0]} scale={[0.2, 0.26, 0.2]}><sphereGeometry args={[1, 10, 8]} /><Mat c={c} look={look} /></mesh>
          {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, 0.55, 0.02]}><coneGeometry args={[0.04, 0.1, 4]} /><Mat c={c} look={look} /></mesh>)}
          {[-0.07, 0.07].map((x) => <mesh key={x} position={[x, 0.36, 0.16]}><sphereGeometry args={[0.065, 8, 6]} /><Mat c={a} look={look} /></mesh>)}
          <Eyes y={0.36} z={0.2} x={0.07} s={0.04} />
          <mesh position={[0, 0.28, 0.2]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.03, 0.07, 4]} /><meshStandardMaterial color="#ff9f43" /></mesh>
          {/* the mewing jawline */}
          <mesh position={[0, 0.2, 0.17]}><boxGeometry args={[0.16, 0.03, 0.03]} /><meshStandardMaterial color="#00000055" transparent opacity={0.4} /></mesh>
        </group>
      );
    case 'dino':
    case 'dragon':
      return (
        <group>
          {[[-0.13, 0.1], [0.13, 0.1], [-0.13, -0.15], [0.13, -0.15]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.1, z]}><cylinderGeometry args={[0.06, 0.07, 0.2, 6]} /><Mat c={c} look={look} /></mesh>)}
          <mesh position={[0, 0.32, 0]} scale={[0.24, 0.2, 0.34]}><sphereGeometry args={[1, 10, 8]} /><Mat c={c} look={look} /></mesh>
          <mesh position={[0, 0.55, 0.3]} scale={[0.14, 0.13, 0.18]}><sphereGeometry args={[1, 10, 8]} /><Mat c={c} look={look} /></mesh>
          <mesh position={[0, 0.3, -0.45]} rotation={[-1.2, 0, 0]}><coneGeometry args={[0.08, 0.36, 6]} /><Mat c={c} look={look} /></mesh>
          {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.52 - i * 0.03, 0.05 - i * 0.15]}><coneGeometry args={[0.05, 0.12, 4]} /><Mat c={a} look={look} /></mesh>)}
          {kind === 'dragon' && [-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.3, 0.5, -0.05]} rotation={[0, 0, sd * 0.5]} scale={[0.28, 0.02, 0.16]}><sphereGeometry args={[1, 6, 4]} /><Mat c={a} look={look} /></mesh>)}
          <Eyes y={0.6} z={0.44} x={0.06} s={0.035} />
        </group>
      );
    default:
      return <mesh position={[0, 0.2, 0]}><sphereGeometry args={[0.2, 8, 6]} /><Mat c={c} look={look} /></mesh>;
  }
}

// A pet by id. bob makes it hop along while walking; trick makes it spin.
export default function Pet({ id, moving, trick = 0, scale = 1.4, ...props }) {
  const pet = petById(id);
  const g = useRef();
  const lastTrick = useRef(trick);
  const trickT = useRef(0);
  useFrame((_, dt) => {
    if (!g.current) return;
    if (trick !== lastTrick.current) { lastTrick.current = trick; trickT.current = 1; }
    const t = performance.now() / 1000;
    let y = moving?.current ? Math.abs(Math.sin(t * 10)) * 0.08 : 0;
    let spin = 0;
    if (trickT.current > 0) {
      trickT.current = Math.max(0, trickT.current - dt * 1.3);
      const p = 1 - trickT.current;
      y += Math.sin(p * Math.PI) * 0.6;
      spin = p * Math.PI * 2;
    }
    g.current.position.y = y;
    g.current.rotation.y = spin;
  });
  if (!pet) return null;
  return (
    <group {...props} scale={scale}>
      <group ref={g}><PetModel {...pet.look} look={pet.look} /></group>
    </group>
  );
}
