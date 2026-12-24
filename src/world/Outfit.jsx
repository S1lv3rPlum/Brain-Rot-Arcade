// Outfit pieces drawn from simple shapes. outfit = { hat, face, neck, top, feet, back, body } of item ids.
import { itemById } from '../config/items.js';

const M = ({ color, metal = false, emissive }) => (
  <meshStandardMaterial color={color} metalness={metal ? 0.6 : 0} roughness={metal ? 0.35 : 0.8} emissive={emissive} flatShading />
);

export function OutfitHat({ id: rawId }) {
  const c = itemById(rawId)?.color;
  const id = itemById(rawId)?.model || rawId;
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
    case 'salon-long':
      // a hair cap with long locks down the back and sides
      return (
        <group>
          <mesh position={[0, 1.12, -0.02]} scale={[1, 0.75, 1]}><sphereGeometry args={[0.48, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color={c} /></mesh>
          <mesh position={[0, 0.82, -0.32]} scale={[1, 1, 0.45]}><capsuleGeometry args={[0.36, 0.5, 6, 12]} /><M color={c} /></mesh>
          {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.42, 0.85, -0.02]}><capsuleGeometry args={[0.09, 0.45, 4, 8]} /><M color={c} /></mesh>)}
        </group>
      );
    case 'salon-buns':
      return (
        <group>
          <mesh position={[0, 1.13, -0.02]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color={c} /></mesh>
          {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.27, 1.38, -0.02]}><sphereGeometry args={[0.17, 12, 10]} /><M color={c} /></mesh>)}
        </group>
      );
    case 'salon-pigtails':
      return (
        <group>
          <mesh position={[0, 1.13, -0.02]} scale={[1, 0.6, 1]}><sphereGeometry args={[0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color={c} /></mesh>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.47, 1.05, -0.05]} rotation={[0, 0, sd * 0.5]}>
              <mesh position={[sd * 0.02, -0.18, 0]}><capsuleGeometry args={[0.1, 0.32, 4, 8]} /><M color={c} /></mesh>
              <mesh><sphereGeometry args={[0.06, 8, 6]} /><M color="#ff5c8a" /></mesh>
            </group>
          ))}
        </group>
      );
    case 'salon-curls':
      return (
        <group position={[0, 1.18, -0.04]}>
          {[[0, 0.12, 0, 0.24], [-0.26, 0.02, 0.05, 0.18], [0.26, 0.02, 0.05, 0.18], [-0.16, 0.12, -0.2, 0.2], [0.16, 0.12, -0.2, 0.2], [0, 0.04, -0.3, 0.2], [-0.36, -0.12, -0.05, 0.15], [0.36, -0.12, -0.05, 0.15], [0, 0.22, -0.08, 0.2]].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]}><sphereGeometry args={[r, 10, 8]} /><M color={c} /></mesh>
          ))}
        </group>
      );
    case 'event-goat-horns':
      // two curly goat horns sweeping back
      return (
        <group>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.17, 0.02, 0.02]} rotation={[-0.7, 0, sd * -0.35]}>
              <mesh position={[0, 0.14, 0]}><coneGeometry args={[0.07, 0.32, 8]} /><M color={c} /></mesh>
              <mesh position={[0, 0.3, -0.06]} rotation={[-0.9, 0, 0]}><coneGeometry args={[0.045, 0.18, 8]} /><M color={c} /></mesh>
            </group>
          ))}
        </group>
      );
    case 'reindeer-antlers':
      return (
        <group position={[0, 1.2, 0]}>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.2, 0.1, 0]} rotation={[0, 0, sd * -0.3]}>
              <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.03, 0.04, 0.4, 6]} /><M color={c} /></mesh>
              <mesh position={[sd * 0.08, 0.28, 0]} rotation={[0, 0, sd * -0.9]}><cylinderGeometry args={[0.025, 0.03, 0.2, 6]} /><M color={c} /></mesh>
            </group>
          ))}
          <mesh position={[0, -0.32, 0.52]}><sphereGeometry args={[0.07, 8, 6]} /><M color="#ff2a2a" emissive="#661010" /></mesh>
        </group>
      );
    case 'party-hat':
      return (
        <group position={[0, 1.27, 0]} rotation={[0, 0, 0.15]}>
          <mesh position={[0, 0.25, 0]}><coneGeometry args={[0.22, 0.5, 12]} /><M color={c} /></mesh>
          <mesh position={[0, 0.52, 0]}><sphereGeometry args={[0.07, 8, 6]} /><M color="#ff5c8a" /></mesh>
          {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.08 + i * 0.13, 0.2 - i * 0.05]}><sphereGeometry args={[0.035, 6, 5]} /><M color={['#3d9bff', '#3cbf8a', '#ff5c8a'][i]} /></mesh>)}
        </group>
      );
    case 'dragon-hat':
      return (
        <group position={[0, 1.22, 0]}>
          <mesh scale={[1, 0.6, 1.2]}><sphereGeometry args={[0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color={c} /></mesh>
          {[-0.14, 0.14].map((x) => <mesh key={x} position={[x, 0.22, -0.05]} rotation={[-0.4, 0, x * 2]}><coneGeometry args={[0.05, 0.22, 6]} /><M color="#ffcc33" /></mesh>)}
          {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 0.12, 0.3]}><sphereGeometry args={[0.06, 8, 6]} /><M color="#ffffff" /></mesh>)}
        </group>
      );
    case 'leprechaun-hat':
    case 'star-hat':
      return (
        <group position={[0, 1.3, 0]}>
          <mesh><cylinderGeometry args={[0.42, 0.42, 0.04, 16]} /><M color={c} /></mesh>
          <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.24, 0.27, 0.42, 16]} /><M color={c} /></mesh>
          <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.275, 0.275, 0.08, 16]} /><M color={id === 'star-hat' ? '#ffffff' : '#1b1622'} /></mesh>
          {id === 'leprechaun-hat'
            ? <mesh position={[0, 0.06, 0.28]}><boxGeometry args={[0.12, 0.1, 0.02]} /><M color="#ffcc33" metal /></mesh>
            : [0, 1, 2].map((i) => <mesh key={i} position={[Math.sin(i * 2.1) * 0.25, 0.25, Math.cos(i * 2.1) * 0.25]}><octahedronGeometry args={[0.06]} /><M color="#ffffff" /></mesh>)}
        </group>
      );
    case 'bunny-ears':
      return (
        <group position={[0, 1.2, 0]}>
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.13, 0.3, 0]} rotation={[0, 0, sd * -0.15]}>
              <mesh scale={[0.08, 0.3, 0.05]}><sphereGeometry args={[1, 8, 6]} /><M color={c} /></mesh>
              <mesh position={[0, 0, 0.03]} scale={[0.045, 0.22, 0.02]}><sphereGeometry args={[1, 8, 6]} /><M color="#ff9ad0" /></mesh>
            </group>
          ))}
        </group>
      );
    case 'pumpkin-head':
      return (
        <group position={[0, 1.05, 0]}>
          <mesh scale={[1, 0.85, 1]}><sphereGeometry args={[0.5, 14, 10]} /><M color={c} /></mesh>
          <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.05, 0.06, 0.15, 6]} /><M color="#3a8a3a" /></mesh>
          {[-0.15, 0.15].map((x) => <mesh key={x} position={[x, 0.08, 0.44]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.07, 0.1, 3]} /><M color="#1b1622" emissive="#ffaa00" /></mesh>)}
          <mesh position={[0, -0.12, 0.45]}><boxGeometry args={[0.28, 0.05, 0.02]} /><M color="#1b1622" emissive="#ffaa00" /></mesh>
        </group>
      );
    case 'leaf-crown':
      return (
        <group position={[0, 1.24, 0]}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => {
            const a = (i / 7) * Math.PI * 2;
            return <mesh key={i} position={[Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3]} rotation={[0.4, a, 0]} scale={[0.1, 0.16, 0.02]}><sphereGeometry args={[1, 6, 4]} /><M color={['#e07a20', '#c8401a', '#ffb020'][i % 3]} /></mesh>;
          })}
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

export function OutfitFace({ id: rawId, surf = () => 0.5 }) {
  const c = itemById(rawId)?.color;
  const id = itemById(rawId)?.model || rawId;
  // glasses go in front of the eyes (0.42 + 0.13) on every body
  const z = Math.max(0.64, surf(0.95) + 0.08); // 0.64: past the big googly eyes too
  if (id === 'mustache') {
    return (
      <group position={[0, 0.78, surf(0.78) + 0.04]}>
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
  if (id === 'new-year-glasses' || id === 'heart-glasses') {
    return (
      <group position={[0, 0.95, z]}>
        {[-0.17, 0.17].map((x) => (
          id === 'heart-glasses'
            ? <group key={x} position={[x, 0, 0]}>{[-0.05, 0.05].map((hx) => <mesh key={hx} position={[hx, 0.03, 0]}><sphereGeometry args={[0.07, 8, 6]} /><M color={c} /></mesh>)}<mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.1, 0.1, 0.06]} /><M color={c} /></mesh></group>
            : <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.03, 6, 14]} /><M color={c} metal /></mesh>
        ))}
        {id === 'new-year-glasses' && <mesh position={[0, 0.18, 0]}><boxGeometry args={[0.6, 0.12, 0.03]} /><M color={c} metal /></mesh>}
      </group>
    );
  }
  // salon makeup sits right on the face
  if (id === 'salon-glitter' || id === 'salon-freckles' || id === 'salon-heart-blush') {
    const zc = surf(0.78) + 0.015;
    return (
      <group>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.24, 0.78, zc]}>
            {id === 'salon-heart-blush' && <mesh scale={[1, 0.8, 0.3]}><sphereGeometry args={[0.07, 10, 8]} /><M color={c} /></mesh>}
            {id === 'salon-glitter' && [[0, 0], [0.06, 0.04], [-0.05, 0.05], [0.03, -0.05], [-0.06, -0.03]].map(([dx, dy], i) => <mesh key={i} position={[dx, dy, 0.01]}><octahedronGeometry args={[0.022]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.6} /></mesh>)}
            {id === 'salon-freckles' && [[0, 0], [0.05, 0.03], [-0.04, 0.04], [0.02, -0.04]].map(([dx, dy], i) => <mesh key={i} position={[dx, dy, 0]}><sphereGeometry args={[0.014, 6, 5]} /><M color={c} /></mesh>)}
          </group>
        ))}
      </group>
    );
  }
  if (id === 'salon-star-paint') {
    return <mesh position={[0.27, 1.02, surf(1.02) + 0.02]} rotation={[0, 0, 0.2]} scale={[1, 1, 0.3]}><octahedronGeometry args={[0.07]} /><M color={c} /></mesh>;
  }
  if (id === 'salon-rainbow-paint') {
    return (
      <group position={[-0.24, 0.74, surf(0.74) + 0.015]}>
        {['#ff5c5c', '#ffcc33', '#3cbf8a', '#3d9bff'].map((col, i) => (
          <mesh key={col} rotation={[0, 0, 0]}><torusGeometry args={[0.1 - i * 0.022, 0.009, 4, 12, Math.PI]} /><M color={col} /></mesh>
        ))}
      </group>
    );
  }
  if (id === 'salon-lashes') {
    return (
      <group position={[0, 1.06, Math.max(0.62, surf(1.06) + 0.05)]}>
        {[-0.17, 0.17].map((x) => [-0.06, 0, 0.06].map((dx) => <mesh key={`${x}${dx}`} position={[x + dx, 0, 0]} rotation={[0, 0, dx * -6]}><boxGeometry args={[0.012, 0.07, 0.012]} /><M color={c} /></mesh>))}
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
export function OutfitNeck({ id: rawId, sec = { x: 0.74, z: 0.55 } }) {
  const c = itemById(rawId)?.color;
  const id = itemById(rawId)?.model || rawId;
  if (id === 'bowtie' || id === 'clover-bowtie') {
    return (
      <group position={[0, 0.62, sec.z + 0.03]}>
        <mesh position={[-0.09, 0, 0]} rotation={[0, 0, Math.PI / 2]}><coneGeometry args={[0.08, 0.16, 4]} /><M color={c} /></mesh>
        <mesh position={[0.09, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.08, 0.16, 4]} /><M color={c} /></mesh>
        <mesh><sphereGeometry args={[0.05, 8, 6]} /><M color={c} /></mesh>
      </group>
    );
  }
  if (id === 'scarf' || id === 'chain' || id === 'harvest-scarf') {
    const thick = id === 'chain' ? 0.035 : 0.08;
    const avg = (sec.x + sec.z) / 2 + thick * 0.6;
    return (
      <group position={[0, 0.62, 0]}>
        {/* A ring stretched to the body's own width and depth. */}
        <group scale={[sec.x + thick * 0.6, avg, sec.z + thick * 0.6]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1, thick / avg, 8, 32]} /><M color={c} metal={id === 'chain'} /></mesh>
        </group>
        {id !== 'chain' && <mesh position={[0.15, -0.2, sec.z + 0.06]}><boxGeometry args={[0.14, 0.32, 0.06]} /><M color={c} /></mesh>}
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

export function OutfitTop({ id: rawId, fit }) {
  const c = itemById(rawId)?.color;
  const id = itemById(rawId)?.model || rawId;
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

export function OutfitBack({ id: rawId }) {
  const c = itemById(rawId)?.color;
  const id = itemById(rawId)?.model || rawId;
  if (id === 'backpack') return <mesh position={[0, 0.75, -0.5]}><boxGeometry args={[0.5, 0.55, 0.25]} /><M color={c} /></mesh>;
  if (id === 'knight-shield') {
    return (
      <group position={[0, 0.75, -0.52]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.32, 0.32, 0.06, 6]} /><M color={c} /></mesh>
        <mesh position={[0, 0, -0.04]}><boxGeometry args={[0.08, 0.4, 0.02]} /><M color="#ffcc33" /></mesh>
      </group>
    );
  }
  if (id === 'candy-cane') {
    return (
      <group position={[0.25, 0.9, -0.5]} rotation={[0, 0, -0.3]}>
        {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[0, -0.3 + i * 0.13, 0]}><cylinderGeometry args={[0.06, 0.06, 0.13, 8]} /><M color={i % 2 ? '#ffffff' : c} /></mesh>)}
        <mesh position={[-0.1, 0.36, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.1, 0.06, 6, 10, Math.PI]} /><M color={c} /></mesh>
      </group>
    );
  }
  if (id === 'red-lantern') {
    return (
      <group position={[0, 0.95, -0.55]}>
        <mesh scale={[1, 0.8, 1]}><sphereGeometry args={[0.22, 12, 10]} /><M color={c} emissive="#661010" /></mesh>
        {[-0.18, 0.18].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.1, 0.1, 0.05, 10]} /><M color="#ffcc33" /></mesh>)}
      </group>
    );
  }
  if (id === 'egg-backpack') {
    return (
      <group position={[0, 0.75, -0.5]}>
        <mesh scale={[0.28, 0.36, 0.2]}><sphereGeometry args={[1, 12, 10]} /><M color={c} /></mesh>
        <mesh position={[0, 0.05, -0.18]}><boxGeometry args={[0.5, 0.06, 0.02]} /><M color="#ff9ad0" /></mesh>
      </group>
    );
  }
  if (id === 'sparkle-cape') return <mesh position={[0, 0.6, -0.5]} rotation={[0.15, 0, 0]}><boxGeometry args={[0.8, 0.9, 0.04]} /><M color={c} emissive="#401010" /></mesh>;
  if (id === 'cupid-wings' || id === 'bat-wings') {
    return (
      <group position={[0, 0.85, -0.5]}>
        {[-1, 1].map((sd) => (
          id === 'bat-wings'
            ? <mesh key={sd} position={[sd * 0.38, 0.1, 0]} rotation={[0, sd * 0.3, sd * -0.3]}><coneGeometry args={[0.32, 0.6, 3]} /><M color={c} /></mesh>
            : <mesh key={sd} position={[sd * 0.3, 0.08, 0]} rotation={[0, sd * 0.4, sd * -0.5]} scale={[1, 0.6, 0.15]}><sphereGeometry args={[0.3, 10, 8]} /><M color={c} /></mesh>
        ))}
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
