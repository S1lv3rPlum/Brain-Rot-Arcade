import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SAUCES } from '../config/catalog.js';

// A chunky low-poly character built from simple shapes.
// look = { body, face, color, sauce, hat }
function Body({ type, color }) {
  const mat = <meshStandardMaterial color={color} flatShading roughness={0.8} />;
  switch (type) {
    case 'potato':
      return <mesh castShadow position={[0, 0.75, 0]} scale={[0.6, 0.8, 0.55]}><icosahedronGeometry args={[1, 1]} />{mat}</mesh>;
    case 'bean':
      return <mesh castShadow position={[0, 0.8, 0]}><capsuleGeometry args={[0.45, 0.6, 4, 10]} />{mat}</mesh>;
    case 'egg':
      return <mesh castShadow position={[0, 0.8, 0]} scale={[0.6, 0.82, 0.6]}><sphereGeometry args={[1, 12, 10]} />{mat}</mesh>;
    case 'toast':
      return <mesh castShadow position={[0, 0.8, 0]}><boxGeometry args={[1.05, 1.2, 0.35]} />{mat}</mesh>;
    case 'nugget':
    default:
      return <mesh castShadow position={[0, 0.7, 0]} scale={[0.75, 0.62, 0.55]}><dodecahedronGeometry args={[1, 0]} />{mat}</mesh>;
  }
}

function Face({ type }) {
  const z = 0.42;
  const eye = (x) => (
    <group position={[x, 0.95, z]}>
      <mesh><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#fff" /></mesh>
      <mesh position={[0, 0, 0.1]}><sphereGeometry args={[0.06, 8, 6]} /><meshStandardMaterial color="#111" /></mesh>
    </group>
  );
  if (type === 'shades') {
    return (
      <group position={[0, 0.95, z + 0.05]}>
        <mesh position={[-0.17, 0, 0]}><boxGeometry args={[0.28, 0.14, 0.05]} /><meshStandardMaterial color="#111" /></mesh>
        <mesh position={[0.17, 0, 0]}><boxGeometry args={[0.28, 0.14, 0.05]} /><meshStandardMaterial color="#111" /></mesh>
        <mesh><boxGeometry args={[0.1, 0.04, 0.05]} /><meshStandardMaterial color="#111" /></mesh>
      </group>
    );
  }
  return (
    <group>
      {eye(-0.17)}
      {eye(0.17)}
      {type === 'mewing' && <mesh position={[0, 0.62, z - 0.02]}><boxGeometry args={[0.45, 0.12, 0.1]} /><meshStandardMaterial color="#00000033" transparent opacity={0.35} /></mesh>}
      {type === 'grin' && <mesh position={[0, 0.72, z]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.15, 0.035, 6, 12, Math.PI]} /><meshStandardMaterial color="#111" /></mesh>}
    </group>
  );
}

function Hat({ type }) {
  if (type === 'cap') {
    return (
      <group position={[0, 1.28, 0]}>
        <mesh><sphereGeometry args={[0.32, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#ff5c8a" /></mesh>
        <mesh position={[0, 0, -0.32]}><boxGeometry args={[0.4, 0.04, 0.3]} /><meshStandardMaterial color="#ff5c8a" /></mesh>
      </group>
    );
  }
  if (type === 'beanie') {
    return (
      <group position={[0, 1.25, 0]}>
        <mesh><sphereGeometry args={[0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#3d6bff" /></mesh>
        <mesh position={[0, 0.36, 0]}><sphereGeometry args={[0.08, 8, 6]} /><meshStandardMaterial color="#fff" /></mesh>
      </group>
    );
  }
  if (type === 'crown') {
    return <mesh position={[0, 1.36, 0]}><cylinderGeometry args={[0.28, 0.24, 0.24, 6, 1, true]} /><meshStandardMaterial color="#ffcc33" metalness={0.6} roughness={0.3} side={2} /></mesh>;
  }
  return null;
}

function Sauce({ type }) {
  const s = SAUCES.find((x) => x.id === type);
  if (!s?.color) return null;
  return (
    <group position={[0, 1.08, 0.1]}>
      {[[-0.2, 0, 0.2], [0.05, 0.05, 0.3], [0.25, -0.02, 0.1], [0.12, -0.15, 0.33]].map((p, i) => (
        <mesh key={i} position={p}><sphereGeometry args={[0.09, 8, 6]} /><meshStandardMaterial color={s.color} roughness={0.3} /></mesh>
      ))}
    </group>
  );
}

export default function Character({ look, spin = false, bounce = 0, emote = 0, ...props }) {
  const g = useRef();
  useFrame((state, dt) => {
    if (!g.current) return;
    if (spin) g.current.rotation.y += dt * 0.8;
    const t = state.clock.elapsedTime;
    g.current.position.y = bounce ? Math.abs(Math.sin(t * 10)) * 0.12 * bounce : 0;
    // Emote 2 = dance wiggle.
    g.current.rotation.z = emote === 2 ? Math.sin(t * 12) * 0.25 : 0;
  });
  if (!look) return null;
  return (
    <group {...props}>
      <group ref={g}>
        <Body type={look.body} color={look.color} />
        <Face type={look.face} />
        <Sauce type={look.sauce} />
        <Hat type={look.hat} />
        {/* little feet */}
        <mesh position={[-0.22, 0.08, 0.05]}><boxGeometry args={[0.2, 0.16, 0.3]} /><meshStandardMaterial color="#2c1460" /></mesh>
        <mesh position={[0.22, 0.08, 0.05]}><boxGeometry args={[0.2, 0.16, 0.3]} /><meshStandardMaterial color="#2c1460" /></mesh>
      </group>
    </group>
  );
}
