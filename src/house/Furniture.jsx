// Furniture models, built from simple shapes. Each piece sits centered on its
// footprint with its front facing +z. One floor tile = TILE units.
import { FURNITURE } from '../config/home.js';

export const TILE = 1.2;

const M = ({ c, ...rest }) => <meshStandardMaterial color={c} flatShading {...rest} />;
const Box = ({ p, s, c, ...rest }) => <mesh position={p} castShadow><boxGeometry args={s} /><M c={c} {...rest} /></mesh>;
const Cyl = ({ p, r, h, c, seg = 12, rt, ...rest }) => <mesh position={p} castShadow><cylinderGeometry args={[rt ?? r, r, h, seg]} /><M c={c} {...rest} /></mesh>;
const Ball = ({ p, r, c, ...rest }) => <mesh position={p} castShadow><sphereGeometry args={[r, 12, 8]} /><M c={c} {...rest} /></mesh>;
const Glow = ({ p, r, c }) => <mesh position={p}><sphereGeometry args={[r, 12, 8]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.9} /></mesh>;

const MODELS = {
  bed: () => (
    <group>
      <Box p={[0, 0.25, 0]} s={[2.1, 0.5, 2.2]} c="#8a5a35" />
      <Box p={[0, 0.58, 0.05]} s={[2, 0.18, 2.05]} c="#ffffff" />
      <Box p={[0, 0.7, 0.45]} s={[2.02, 0.14, 1.3]} c="#7a5cff" />
      <Box p={[-0.45, 0.75, -0.7]} s={[0.75, 0.18, 0.45]} c="#fff3dd" />
      <Box p={[0.45, 0.75, -0.7]} s={[0.75, 0.18, 0.45]} c="#fff3dd" />
      <Box p={[0, 0.8, -1.05]} s={[2.1, 1.1, 0.12]} c="#8a5a35" />
    </group>
  ),
  rug: () => <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[1.1, 1.1, 0.04, 28]} /><M c="#ff8fbf" /></mesh>,
  'pizza-rug': () => (
    <group>
      <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[1.12, 1.12, 0.04, 28]} /><M c="#c8893c" /></mesh>
      <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.98, 0.98, 0.04, 28]} /><M c="#ffcf4a" /></mesh>
      {[[0.4, 0.3], [-0.5, 0.2], [0.1, -0.5], [-0.2, 0.6], [0.6, -0.35]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.08, z]}><cylinderGeometry args={[0.16, 0.16, 0.03, 12]} /><M c="#c0392b" /></mesh>
      ))}
    </group>
  ),
  couch: () => (
    <group>
      <Box p={[0, 0.3, 0.05]} s={[2.1, 0.45, 0.9]} c="#4f8bff" />
      <Box p={[0, 0.75, -0.35]} s={[2.1, 0.6, 0.25]} c="#3f74d9" />
      <Box p={[-0.98, 0.6, 0.05]} s={[0.22, 0.4, 0.9]} c="#3f74d9" />
      <Box p={[0.98, 0.6, 0.05]} s={[0.22, 0.4, 0.9]} c="#3f74d9" />
    </group>
  ),
  armchair: () => (
    <group>
      <Box p={[0, 0.3, 0.05]} s={[0.95, 0.45, 0.85]} c="#ff9f43" />
      <Box p={[0, 0.75, -0.35]} s={[0.95, 0.6, 0.22]} c="#e8892f" />
      <Box p={[-0.42, 0.6, 0.05]} s={[0.15, 0.35, 0.85]} c="#e8892f" />
      <Box p={[0.42, 0.6, 0.05]} s={[0.15, 0.35, 0.85]} c="#e8892f" />
    </group>
  ),
  beanbag: () => <mesh position={[0, 0.35, 0]} scale={[1, 0.75, 1]} castShadow><dodecahedronGeometry args={[0.5, 0]} /><M c="#e0a043" /></mesh>,
  table: () => (
    <group>
      <Box p={[0, 0.7, 0]} s={[1, 0.1, 1]} c="#b07642" />
      {[[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].map(([x, z]) => <Box key={`${x}${z}`} p={[x, 0.33, z]} s={[0.08, 0.65, 0.08]} c="#8a5a35" />)}
    </group>
  ),
  chair: () => (
    <group>
      <Box p={[0, 0.45, 0]} s={[0.6, 0.08, 0.6]} c="#b07642" />
      <Box p={[0, 0.8, -0.27]} s={[0.6, 0.65, 0.07]} c="#b07642" />
      {[[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].map(([x, z]) => <Box key={`${x}${z}`} p={[x, 0.22, z]} s={[0.06, 0.44, 0.06]} c="#8a5a35" />)}
    </group>
  ),
  desk: () => (
    <group>
      <Box p={[0, 0.72, 0]} s={[2.1, 0.1, 0.9]} c="#ffffff" />
      <Box p={[-0.85, 0.35, 0]} s={[0.35, 0.7, 0.85]} c="#d8e6f0" />
      <Box p={[0.95, 0.35, 0]} s={[0.08, 0.7, 0.85]} c="#d8e6f0" />
      <Box p={[0.1, 1.05, -0.25]} s={[0.8, 0.5, 0.06]} c="#1b0b3a" />
      <mesh position={[0.1, 1.05, -0.21]}><boxGeometry args={[0.7, 0.4, 0.01]} /><meshStandardMaterial color="#4fb8ff" emissive="#2a6aa0" /></mesh>
    </group>
  ),
  lamp: () => (
    <group>
      <Box p={[0, 0.3, 0]} s={[0.6, 0.6, 0.6]} c="#b07642" />
      <Cyl p={[0, 0.75, 0]} r={0.05} h={0.3} c="#555" />
      <Cyl p={[0, 1.0, 0]} r={0.3} rt={0.18} h={0.3} c="#fff6b0" emissive="#ffdd66" emissiveIntensity={0.5} />
    </group>
  ),
  'floor-lamp': () => (
    <group>
      <Cyl p={[0, 0.05, 0]} r={0.25} h={0.1} c="#333" />
      <Cyl p={[0, 0.9, 0]} r={0.04} h={1.7} c="#333" />
      <Cyl p={[0, 1.8, 0]} r={0.35} rt={0.2} h={0.35} c="#fff6b0" emissive="#ffdd66" emissiveIntensity={0.5} />
    </group>
  ),
  'lava-lamp': () => (
    <group>
      <Cyl p={[0, 0.15, 0]} r={0.22} rt={0.15} h={0.3} c="#888" metalness={0.6} />
      <Cyl p={[0, 0.65, 0]} r={0.15} rt={0.1} h={0.7} c="#7a5cff" transparent opacity={0.7} />
      <Glow p={[0, 0.55, 0]} r={0.08} c="#ff5c8a" />
      <Glow p={[0, 0.78, 0]} r={0.06} c="#ff5c8a" />
    </group>
  ),
  plant: () => (
    <group>
      <Cyl p={[0, 0.2, 0]} r={0.2} rt={0.26} h={0.4} c="#c8553d" />
      <Ball p={[0, 0.55, 0]} r={0.28} c="#4caf50" />
    </group>
  ),
  'big-plant': () => (
    <group>
      <Cyl p={[0, 0.25, 0]} r={0.28} rt={0.34} h={0.5} c="#ffffff" />
      <Cyl p={[0, 0.9, 0]} r={0.05} h={0.9} c="#6b4423" />
      <mesh position={[0, 1.5, 0]} castShadow><icosahedronGeometry args={[0.5, 0]} /><M c="#43a047" /></mesh>
    </group>
  ),
  bookshelf: () => (
    <group>
      <Box p={[0, 1, -0.2]} s={[2, 2, 0.5]} c="#8a5a35" />
      {[0.45, 1.0, 1.55].map((y, r) => (
        [-0.7, -0.45, -0.2, 0.1, 0.35, 0.65].map((x, i) => (
          <Box key={`${y}${x}`} p={[x, y, 0.02]} s={[0.18, 0.4, 0.1]} c={['#ff5c8a', '#4f8bff', '#ffcc33', '#3cbf8a', '#b07cff'][(i + r) % 5]} />
        ))
      ))}
    </group>
  ),
  dresser: () => (
    <group>
      <Box p={[0, 0.5, -0.1]} s={[1.9, 1, 0.7]} c="#ffffff" />
      {[0.3, 0.7].map((y) => [-0.45, 0.45].map((x) => <Box key={`${x}${y}`} p={[x, y, 0.26]} s={[0.8, 0.32, 0.03]} c="#ffd6e8" />))}
    </group>
  ),
  'toy-chest': () => (
    <group>
      <Box p={[0, 0.3, 0]} s={[0.95, 0.6, 0.7]} c="#4f8bff" />
      <Box p={[0, 0.65, 0]} s={[1, 0.12, 0.75]} c="#ffcc33" />
      <Ball p={[0.25, 0.8, 0.1]} r={0.15} c="#ff5c8a" />
    </group>
  ),
  tv: () => (
    <group>
      <Box p={[0, 0.3, -0.1]} s={[1.9, 0.6, 0.6]} c="#3a3450" />
      <Box p={[0, 1.15, -0.2]} s={[1.8, 1, 0.08]} c="#111" />
      <mesh position={[0, 1.15, -0.15]}><boxGeometry args={[1.65, 0.85, 0.01]} /><meshStandardMaterial color="#7ad7ff" emissive="#3a8ac0" emissiveIntensity={0.7} /></mesh>
    </group>
  ),
  arcade: () => (
    <group>
      <Box p={[0, 0.9, -0.1]} s={[0.85, 1.8, 0.8]} c="#7a5cff" />
      <mesh position={[0, 1.3, 0.31]} rotation={[-0.25, 0, 0]}><boxGeometry args={[0.65, 0.5, 0.02]} /><meshStandardMaterial color="#3cf0b4" emissive="#1a8060" emissiveIntensity={0.8} /></mesh>
      <Box p={[0, 0.85, 0.35]} s={[0.8, 0.08, 0.3]} c="#1b0b3a" />
      <Ball p={[-0.15, 0.95, 0.38]} r={0.06} c="#ff5c8a" />
      <Ball p={[0.15, 0.93, 0.4]} r={0.05} c="#ffcc33" />
      <Box p={[0, 1.75, 0.31]} s={[0.85, 0.2, 0.02]} c="#ffcc33" />
    </group>
  ),
  'fish-tank': () => (
    <group>
      <Box p={[0, 0.35, -0.1]} s={[1.8, 0.7, 0.7]} c="#3a3450" />
      <mesh position={[0, 1.0, -0.1]}><boxGeometry args={[1.7, 0.65, 0.6]} /><meshStandardMaterial color="#4fb8ff" transparent opacity={0.55} /></mesh>
      <Ball p={[-0.3, 1.05, 0]} r={0.08} c="#ff9f43" />
      <Ball p={[0.4, 0.9, -0.1]} r={0.07} c="#ffcc33" />
    </group>
  ),
  fireplace: () => (
    <group>
      <Box p={[0, 0.8, -0.3]} s={[1.9, 1.6, 0.5]} c="#9a95a0" />
      <Box p={[0, 0.45, -0.04]} s={[0.9, 0.7, 0.03]} c="#1b1622" />
      <Glow p={[0, 0.3, 0]} r={0.2} c="#ff7a2c" />
      <Box p={[0, 1.65, -0.2]} s={[2.1, 0.12, 0.7]} c="#6b4423" />
    </group>
  ),
  piano: () => (
    <group>
      <Box p={[0, 0.9, -0.2]} s={[1.9, 1.2, 0.5]} c="#1b1622" />
      <Box p={[0, 0.75, 0.15]} s={[1.8, 0.1, 0.3]} c="#ffffff" />
      {[-0.7, -0.5, -0.2, 0, 0.3, 0.5, 0.7].map((x) => <Box key={x} p={[x, 0.82, 0.12]} s={[0.07, 0.05, 0.18]} c="#111" />)}
      <Box p={[0, 0.35, 0.6]} s={[0.9, 0.1, 0.35]} c="#1b1622" />
    </group>
  ),
  fridge: () => (
    <group>
      <Box p={[0, 0.95, -0.1]} s={[0.85, 1.9, 0.75]} c="#e8f4ff" />
      <Box p={[0.32, 1.2, 0.28]} s={[0.05, 0.5, 0.05]} c="#888" />
      <Box p={[0, 1.6, 0.27]} s={[0.4, 0.25, 0.02]} c="#ff5c8a" />
    </group>
  ),
  throne: () => (
    <group>
      <Box p={[0, 0.35, 0.05]} s={[0.9, 0.5, 0.8]} c="#7a1f3d" />
      <Box p={[0, 1.2, -0.35]} s={[0.9, 1.7, 0.15]} c="#ffcc33" metalness={0.5} />
      <mesh position={[0, 2.15, -0.35]}><coneGeometry args={[0.2, 0.35, 5]} /><M c="#ffcc33" metalness={0.5} /></mesh>
      <Box p={[-0.45, 0.75, 0.05]} s={[0.12, 0.3, 0.8]} c="#ffcc33" metalness={0.5} />
      <Box p={[0.45, 0.75, 0.05]} s={[0.12, 0.3, 0.8]} c="#ffcc33" metalness={0.5} />
    </group>
  ),
  mirror: () => (
    <group>
      <Box p={[0, 0.05, 0]} s={[0.7, 0.1, 0.4]} c="#ff5c8a" />
      <mesh position={[0, 1.05, 0]} scale={[1, 1.5, 1]}><cylinderGeometry args={[0.38, 0.38, 0.08, 20]} /><M c="#ff5c8a" /></mesh>
      <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1.45]}><cylinderGeometry args={[0.32, 0.32, 0.1, 20]} /><meshStandardMaterial color="#dff6ff" metalness={0.9} roughness={0.05} /></mesh>
    </group>
  ),
  disco: () => (
    <group>
      <Cyl p={[0, 0.05, 0]} r={0.3} h={0.1} c="#333" />
      <Cyl p={[0, 1.0, 0]} r={0.03} h={1.9} c="#aaa" />
      <mesh position={[0, 1.9, 0]}><icosahedronGeometry args={[0.35, 1]} /><meshStandardMaterial color="#ffffff" metalness={1} roughness={0.15} flatShading /></mesh>
    </group>
  ),
  'nugget-statue': () => (
    <group>
      <Box p={[0, 0.3, 0]} s={[0.8, 0.6, 0.8]} c="#efe7ff" />
      <mesh position={[0, 1.05, 0]} scale={[1, 1.15, 0.85]} castShadow><dodecahedronGeometry args={[0.42, 0]} /><M c="#ffcc33" metalness={0.8} roughness={0.25} /></mesh>
    </group>
  ),
  'gaming-chair': () => (
    <group>
      <Cyl p={[0, 0.08, 0]} r={0.35} h={0.08} c="#222" seg={5} />
      <Cyl p={[0, 0.3, 0]} r={0.05} h={0.4} c="#444" />
      <Box p={[0, 0.55, 0.05]} s={[0.7, 0.15, 0.65]} c="#1b1622" />
      <Box p={[0, 1.15, -0.25]} s={[0.65, 1.1, 0.15]} c="#ff5c8a" />
      <Box p={[0, 1.15, -0.17]} s={[0.25, 0.9, 0.02]} c="#1b1622" />
    </group>
  ),
};

export function Piece({ id }) {
  const make = MODELS[id];
  return make ? make() : <Box p={[0, 0.4, 0]} s={[0.8, 0.8, 0.8]} c="#ccc" />;
}

// Where a placed piece's center sits in the room, and its turn.
export function piecePose(piece, roomTiles) {
  const f = FURNITURE.find((x) => x.id === piece.id);
  const [w, d] = piece.r % 2 ? [f.size[1], f.size[0]] : f.size;
  const half = (roomTiles * TILE) / 2;
  return {
    x: (piece.x + w / 2) * TILE - half,
    z: (piece.z + d / 2) * TILE - half,
    rot: -(piece.r || 0) * (Math.PI / 2),
  };
}
