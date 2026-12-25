// Low-poly pets built from simple shapes. trick: a number that goes up each
// time the pet should do a trick (spin + hop).
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { petById, petAccById } from '../config/stuff.js';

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

// Where the head and face are on each kind of pet, for accessories.
const EYES = {
  cat: [0.46, 0.34], dog: [0.46, 0.34], fox: [0.46, 0.34], raccoon: [0.46, 0.34], bunny: [0.42, 0.25],
  frog: [0.3, 0.17], axolotl: [0.3, 0.3], turtle: [0.22, 0.4], snail: [0.3, 0.35], seal: [0.4, 0.34],
  owl: [0.36, 0.2], dino: [0.6, 0.44], dragon: [0.6, 0.44],
};

export function PetAccessory({ id, kind }) {
  const acc = petAccById(id);
  if (!acc) return null;
  const [ey, ez] = EYES[kind] || [0.4, 0.3];
  const c = acc.color;
  const head = [0, ey + 0.13, ez - 0.12];
  switch (id) {
    case 'bow':
      return <group position={head}>{[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.06, 0, 0]} rotation={[0, 0, sd * Math.PI / 2]}><coneGeometry args={[0.05, 0.1, 4]} /><meshStandardMaterial color={c} /></mesh>)}<mesh><sphereGeometry args={[0.03, 6, 5]} /><meshStandardMaterial color={c} /></mesh></group>;
    case 'party-hat':
      return <group position={head}><mesh position={[0, 0.08, 0]}><coneGeometry args={[0.07, 0.18, 10]} /><meshStandardMaterial color={c} /></mesh><mesh position={[0, 0.18, 0]}><sphereGeometry args={[0.025, 6, 5]} /><meshStandardMaterial color="#ffd23d" /></mesh></group>;
    case 'top-hat':
      return <group position={head}><mesh><cylinderGeometry args={[0.1, 0.1, 0.015, 12]} /><meshStandardMaterial color={c} /></mesh><mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.06, 0.06, 0.12, 12]} /><meshStandardMaterial color={c} /></mesh><mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.062, 0.062, 0.02, 12]} /><meshStandardMaterial color="#ff5c8a" /></mesh></group>;
    case 'crown':
      return <group position={head}><mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.07, 0.065, 0.06, 8, 1, true]} /><meshStandardMaterial color={c} metalness={0.6} roughness={0.3} side={2} /></mesh>{[0, 1, 2, 3, 4].map((i) => { const a2 = (i / 5) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a2) * 0.07, 0.08, Math.cos(a2) * 0.07]}><coneGeometry args={[0.018, 0.04, 4]} /><meshStandardMaterial color={c} metalness={0.6} /></mesh>; })}</group>;
    case 'flower-crown':
      return <group position={[head[0], head[1] - 0.03, head[2]]}>{[0, 1, 2, 3, 4, 5].map((i) => { const a2 = (i / 6) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a2) * 0.09, 0, Math.cos(a2) * 0.09]}><sphereGeometry args={[0.028, 6, 5]} /><meshStandardMaterial color={['#ff5c8a', '#ffd23d', '#b07cff'][i % 3]} /></mesh>; })}</group>;
    case 'shades':
      return <group position={[0, ey, ez + 0.05]}>{[-0.06, 0.06].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.08, 0.045, 0.02]} /><meshStandardMaterial color={c} /></mesh>)}</group>;
    case 'bell-collar':
      return <group position={[0, ey - 0.14, ez - 0.14]}><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.11, 0.02, 6, 16]} /><meshStandardMaterial color={c} /></mesh><mesh position={[0, -0.03, 0.11]}><sphereGeometry args={[0.03, 8, 6]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} /></mesh></group>;
    case 'cape':
      return <mesh position={[0, ey - 0.15, -0.12]} rotation={[0.35, 0, 0]}><boxGeometry args={[0.26, 0.22, 0.015]} /><meshStandardMaterial color={c} side={2} /></mesh>;
    default: return null;
  }
}

// A pet by id. moving makes it hop along; trick (a counter) makes it do a
// trick: trick % 16 says which (see PET_TRICKS; 0 or 1 = spin hop).
// lv: grows a little each level, glows from level 7, sparkles at 10.
export default function Pet({ id, moving, trick = 0, scale = 1.4, lv = 1, acc = null, ...props }) {
  const pet = petById(id);
  const g = useRef();
  const glow = useRef();
  const lastTrick = useRef(trick);
  const trickT = useRef(0);
  const kindT = useRef(1);
  useFrame((_, dt) => {
    if (!g.current) return;
    if (trick !== lastTrick.current) { lastTrick.current = trick; trickT.current = 1; kindT.current = (trick % 16) || 1; }
    const t = performance.now() / 1000;
    let y = moving?.current ? Math.abs(Math.sin(t * 10)) * 0.08 : 0;
    let ry = 0; let rx = 0; let rz = 0; let sy = 1; let ox = 0; let oz = 0;
    if (trickT.current > 0) {
      trickT.current = Math.max(0, trickT.current - dt * 0.75);
      const p = 1 - trickT.current;
      const arc = Math.sin(p * Math.PI);
      switch (kindT.current) {
        case 2: sy = 1 - arc * 0.25; rx = -arc * 0.35; break; // sit
        case 3: rz = p * Math.PI * 2; y += arc * 0.15; break; // roll over
        case 4: rx = -arc * 0.9; y += arc * 0.1; break; // beg
        case 5: rx = -p * Math.PI * 2; y += arc * 0.8; break; // backflip
        case 6: ry = Math.sin(p * 30) * 0.5; y += Math.abs(Math.sin(p * 30)) * 0.12; break; // dance
        case 7: rz = Math.min(1, arc * 2.5) * (Math.PI / 2); break; // play dead
        case 8: ox = Math.sin(p * Math.PI * 4) * 0.9; oz = Math.cos(p * Math.PI * 4) * 0.9 - 0.9; ry = p * Math.PI * 4 + Math.PI / 2; break; // zoomies
        case 9: y += arc * 1.8; ry = p * Math.PI * 2; break; // super jump
        case 10: y += arc * 0.9; ry = p * Math.PI * 4; sy = 1 + arc * 0.2; break; // sparkle show
        default: y += arc * 0.6; ry = p * Math.PI * 2; // spin hop
      }
    }
    g.current.position.set(ox, y, oz);
    g.current.rotation.set(rx, ry, rz);
    g.current.scale.set(1, sy, 1);
    if (glow.current) glow.current.rotation.z = t * 0.8;
  });
  if (!pet) return null;
  const size = scale * (1 + (lv - 1) * 0.035);
  return (
    <group {...props} scale={size}>
      {lv >= 7 && (
        <mesh ref={glow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.36, 0.46, 24]} />
          <meshBasicMaterial color={lv >= 10 ? '#fff6b0' : pet.look.accent} transparent opacity={0.6} />
        </mesh>
      )}
      <group ref={g}>
        <PetModel {...pet.look} look={pet.look} />
        {acc && <PetAccessory id={acc} kind={pet.look.kind} />}
        {lv >= 10 && [0, 1, 2].map((i) => <mesh key={i} position={[Math.sin(i * 2.1) * 0.3, 0.6 + i * 0.08, Math.cos(i * 2.1) * 0.3]}><octahedronGeometry args={[0.03]} /><meshBasicMaterial color="#fff6b0" /></mesh>)}
      </group>
    </group>
  );
}
