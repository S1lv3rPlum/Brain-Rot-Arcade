// Outfit pieces drawn from simple shapes. outfit = { hat, face, neck, top, feet, back, body } of item ids.
import { itemById } from '../config/items.js';

const M = ({ color, metal = false, emissive }) => (
  <meshStandardMaterial color={color} metalness={metal ? 0.6 : 0} roughness={metal ? 0.35 : 0.8} emissive={emissive} flatShading />
);

export function OutfitHat({ id }) {
  const c = itemById(id)?.color;
  switch (id) {
    case 'trucker':
      return (
        <group position={[0, 1.27, 0]}>
          <mesh><sphereGeometry args={[0.33, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color={c} /></mesh>
          <mesh position={[0, 0.02, 0.33]}><boxGeometry args={[0.42, 0.04, 0.3]} /><M color={c} /></mesh>
          <mesh position={[0, 0.12, 0.25]}><boxGeometry args={[0.36, 0.18, 0.05]} /><M color="#ffffff" /></mesh>
        </group>
      );
    case 'top-hat':
      return (
        <group position={[0, 1.3, 0]}>
          <mesh><cylinderGeometry args={[0.42, 0.42, 0.04, 16]} /><M color={c} /></mesh>
          <mesh position={[0, 0.27, 0]}><cylinderGeometry args={[0.25, 0.27, 0.5, 16]} /><M color={c} /></mesh>
          <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.275, 0.275, 0.08, 16]} /><M color="#ff5c8a" /></mesh>
        </group>
      );
    case 'wizard-hat':
      return (
        <group position={[0, 1.28, 0]}>
          <mesh><cylinderGeometry args={[0.45, 0.45, 0.04, 16]} /><M color={c} /></mesh>
          <mesh position={[0, 0.42, 0]} rotation={[0, 0, 0.15]}><coneGeometry args={[0.3, 0.85, 12]} /><M color={c} /></mesh>
          <mesh position={[0.1, 0.35, 0.22]}><octahedronGeometry args={[0.07]} /><M color="#ffcc33" emissive="#664400" /></mesh>
        </group>
      );
    case 'crown':
      return (
        <group position={[0, 1.36, 0]}>
          <mesh><cylinderGeometry args={[0.28, 0.24, 0.24, 8, 1, true]} /><meshStandardMaterial color={c} metalness={0.6} roughness={0.3} side={2} /></mesh>
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return <mesh key={i} position={[Math.sin(a) * 0.27, 0.17, Math.cos(a) * 0.27]}><coneGeometry args={[0.06, 0.14, 4]} /><M color={c} metal /></mesh>;
          })}
          <mesh position={[0, 0, 0.27]}><sphereGeometry args={[0.05, 8, 6]} /><M color="#d7261e" /></mesh>
        </group>
      );
    case 'santa-hat':
      return (
        <group position={[0, 1.26, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.07, 8, 16]} /><M color="#ffffff" /></mesh>
          <mesh position={[0, 0.3, -0.06]} rotation={[-0.4, 0, 0]}><coneGeometry args={[0.3, 0.6, 12]} /><M color={c} /></mesh>
          <mesh position={[0, 0.55, -0.22]}><sphereGeometry args={[0.08, 8, 6]} /><M color="#ffffff" /></mesh>
        </group>
      );
    case 'knight-helmet':
      return (
        <group position={[0, 1.12, 0]}>
          <mesh><sphereGeometry args={[0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.7]} /><M color={c} metal /></mesh>
          <mesh position={[0, -0.12, 0.33]}><boxGeometry args={[0.5, 0.06, 0.12]} /><M color="#333" /></mesh>
          <mesh position={[0, 0.48, -0.05]} rotation={[0.3, 0, 0]}><boxGeometry args={[0.06, 0.3, 0.3]} /><M color="#d7261e" /></mesh>
        </group>
      );
    default:
      return null;
  }
}

export function OutfitFace({ id }) {
  const c = itemById(id)?.color;
  const z = 0.5;
  if (id === 'mustache') {
    return (
      <group position={[0, 0.78, z]}>
        <mesh position={[-0.1, 0, 0]} rotation={[0, 0, Math.PI / 2 + 0.3]}><capsuleGeometry args={[0.04, 0.12, 4, 6]} /><M color={c} /></mesh>
        <mesh position={[0.1, 0, 0]} rotation={[0, 0, Math.PI / 2 - 0.3]}><capsuleGeometry args={[0.04, 0.12, 4, 6]} /><M color={c} /></mesh>
      </group>
    );
  }
  if (id === 'star-glasses') {
    return (
      <group position={[0, 0.95, z]}>
        {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 0, 0]}><octahedronGeometry args={[0.13]} /><M color={c} /></mesh>)}
      </group>
    );
  }
  if (id === 'pixel-shades') {
    return (
      <group position={[0, 0.95, z]}>
        <mesh><boxGeometry args={[0.62, 0.08, 0.05]} /><M color={c} /></mesh>
        {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, -0.07, 0]}><boxGeometry args={[0.22, 0.12, 0.05]} /><M color={c} /></mesh>)}
      </group>
    );
  }
  return null;
}

// sec = the body's half width (x) and half depth (z) at the neck.
export function OutfitNeck({ id, sec = { x: 0.74, z: 0.55 } }) {
  const c = itemById(id)?.color;
  if (id === 'bowtie') {
    return (
      <group position={[0, 0.62, sec.z + 0.03]}>
        <mesh position={[-0.09, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.08, 0.16, 4]} /><M color={c} /></mesh>
        <mesh position={[0.09, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.08, 0.16, 4]} /><M color={c} /></mesh>
        <mesh><sphereGeometry args={[0.05, 8, 6]} /><M color={c} /></mesh>
      </group>
    );
  }
  if (id === 'scarf' || id === 'chain') {
    const thick = id === 'scarf' ? 0.08 : 0.035;
    const avg = (sec.x + sec.z) / 2 + thick * 0.6;
    return (
      <group position={[0, 0.62, 0]}>
        {/* A ring stretched to the body's own width and depth. */}
        <group scale={[sec.x + thick * 0.6, avg, sec.z + thick * 0.6]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1, thick / avg, 8, 32]} /><M color={c} metal={id === 'chain'} /></mesh>
        </group>
        {id === 'scarf' && <mesh position={[0.15, -0.2, sec.z + 0.06]}><boxGeometry args={[0.14, 0.32, 0.06]} /><M color={c} /></mesh>}
        {id === 'chain' && <mesh position={[0, -0.12, sec.z + 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.09, 0.09, 0.03, 12]} /><M color={c} metal /></mesh>}
      </group>
    );
  }
  return null;
}

// A shirt band stretched around the body: round bodies get an oval tube,
// toast gets a box.
function Band({ fit, y, height, color, metal, grow = 1.06 }) {
  const w = fit.chestMax.x * grow;
  const d = fit.chestMax.z * grow;
  if (fit.shape.type === 'box') {
    return <mesh position={[0, y, 0]}><boxGeometry args={[w * 2, height, d * 2 + 0.04]} /><M color={color} metal={metal} /></mesh>;
  }
  return (
    <mesh position={[0, y, 0]} scale={[w, height, d]}>
      <cylinderGeometry args={[1, 1, 1, 24]} />
      <M color={color} metal={metal} />
    </mesh>
  );
}

export function OutfitTop({ id, fit }) {
  const c = itemById(id)?.color;
  const h = fit.chestHeight;
  if (id === 'striped-shirt') {
    return (
      <group>
        <Band fit={fit} y={fit.chestY - h / 4} height={h / 2} color={c} />
        <Band fit={fit} y={fit.chestY + h / 4} height={h / 2} color="#ffffff" />
      </group>
    );
  }
  if (id === 'knight-armor') {
    return (
      <group>
        <Band fit={fit} y={fit.chestY} height={h} color={c} metal grow={1.09} />
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (fit.shoulder.x + 0.02), fit.shoulderY, 0]}>
            <sphereGeometry args={[0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <M color={c} metal />
          </mesh>
        ))}
      </group>
    );
  }
  return null;
}

export const footColor = (id) => {
  if (!id) return null;
  if (id === 'rainbow-sneakers') return 'rainbow';
  return itemById(id)?.color || null;
};

export function OutfitBack({ id }) {
  const c = itemById(id)?.color;
  if (id === 'backpack') return <mesh position={[0, 0.75, -0.5]}><boxGeometry args={[0.5, 0.55, 0.25]} /><M color={c} /></mesh>;
  if (id === 'knight-shield') {
    return (
      <group position={[0, 0.75, -0.52]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.06, 6]} /><M color={c} /></mesh>
        <mesh position={[0, 0, -0.04]}><boxGeometry args={[0.08, 0.4, 0.02]} /><M color="#ffcc33" /></mesh>
      </group>
    );
  }
  if (id === 'cape') return <mesh position={[0, 0.6, -0.5]} rotation={[0.15, 0, 0]}><boxGeometry args={[0.8, 0.9, 0.04]} /><M color={c} /></mesh>;
  if (id === 'wings') {
    return (
      <group position={[0, 0.85, -0.5]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.35, 0.1, 0]} rotation={[0, s * 0.4, s * -0.5]} scale={[1, 0.6, 0.15]}>
            <sphereGeometry args={[0.4, 10, 8]} /><M color={c} />
          </mesh>
        ))}
      </group>
    );
  }
  return null;
}
