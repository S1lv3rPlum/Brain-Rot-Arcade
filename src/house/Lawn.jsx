// Lawn ornaments (placed on the yard grid) and the growable yard statue.
// A piece sits on the ground at its footprint's center and faces +z.
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { STATUE_MAX } from '../config/home.js';

function M({ color, ...rest }) {
  return <meshStandardMaterial color={color} roughness={0.75} {...rest} />;
}

// ---------- gnomes ----------
// A garden gnome: boots, round body, face, white beard, tall pointy hat.
function Gnome({ hat = '#e8453c', coat = '#3d6bff', skin = '#f2c29b', beard = '#ffffff', pants = '#6b4423', metal = false, pose = 'stand', sleepy = false, children }) {
  const mat = (c) => (metal ? <M color={c} metalness={0.4} roughness={0.35} emissive={metal === true ? '#4a3400' : metal} /> : <M color={c} />);
  const lie = pose === 'sleep';
  return (
    <group rotation={lie ? [-Math.PI / 2, 0, 0] : [0, 0, 0]} position={lie ? [0, 0.18, 0.25] : [0, 0, 0]}>
      {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, 0.05, 0.04]} castShadow><boxGeometry args={[0.1, 0.1, 0.16]} />{mat('#3a2a1a')}</mesh>)}
      <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.13, 0.14, 0.14, 10]} />{mat(pants)}</mesh>
      <mesh position={[0, 0.32, 0]} castShadow><sphereGeometry args={[0.17, 12, 10]} />{mat(coat)}</mesh>
      <mesh position={[0, 0.5, 0.02]}><sphereGeometry args={[0.12, 12, 10]} />{mat(skin)}</mesh>
      <mesh position={[0, 0.5, 0.13]}><sphereGeometry args={[0.035, 8, 6]} />{mat('#ff8a8a')}</mesh>
      {[-0.045, 0.045].map((x) => (sleepy
        ? <mesh key={x} position={[x, 0.54, 0.115]}><boxGeometry args={[0.04, 0.008, 0.01]} /><M color="#1b1622" /></mesh>
        : <mesh key={x} position={[x, 0.54, 0.11]}><sphereGeometry args={[0.016, 6, 5]} /><M color="#1b1622" /></mesh>))}
      <mesh position={[0, 0.41, 0.09]} rotation={[0.3, 0, 0]}><coneGeometry args={[0.11, 0.22, 10]} />{mat(beard)}</mesh>
      <mesh position={[0, 0.72, -0.01]} rotation={[-0.12, 0, 0]} castShadow><coneGeometry args={[0.13, 0.36, 12]} />{mat(hat)}</mesh>
      {children}
    </group>
  );
}

function GnomePiece({ id }) {
  switch (id) {
    case 'gnome-fishing':
      return (
        <Gnome coat="#2fa84f" hat="#e8453c">
          <mesh position={[0.18, 0.55, 0.25]} rotation={[0.9, 0, -0.2]}><cylinderGeometry args={[0.01, 0.015, 0.75, 5]} /><M color="#8a5a2a" /></mesh>
          <mesh position={[0.24, 0.42, 0.56]}><cylinderGeometry args={[0.003, 0.003, 0.5, 3]} /><M color="#ffffff" /></mesh>
          <mesh position={[0.24, 0.16, 0.56]}><sphereGeometry args={[0.035, 8, 6]} /><M color="#ff2a2a" /></mesh>
          <mesh position={[0.24, 0.02, 0.56]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.2, 16]} /><M color="#5ad8ff" /></mesh>
        </Gnome>
      );
    case 'gnome-sleepy':
      return (
        <group>
          <mesh position={[-0.18, 0.18, -0.05]} rotation={[0, 0, 0.3]}><boxGeometry args={[0.2, 0.36, 0.3]} /><M color="#ff9ecb" /></mesh>
          <group rotation={[0, 0, 0.35]} position={[0.05, 0, 0]}><Gnome coat="#7a5cff" hat="#3d3dbb" sleepy /></group>
          <Zzz />
        </group>
      );
    case 'gnome-rocker':
      return (
        <Gnome coat="#1b1622" hat="#ff2a7a" beard="#e6e6e6">
          <group position={[0.02, 0.32, 0.18]} rotation={[0, 0, -0.7]}>
            <mesh><boxGeometry args={[0.22, 0.14, 0.05]} /><M color="#e8453c" /></mesh>
            <mesh position={[0.22, 0, 0]}><boxGeometry args={[0.28, 0.035, 0.03]} /><M color="#3a2a1a" /></mesh>
          </group>
          {[-0.05, 0.05].map((x) => <mesh key={x} position={[x, 0.54, 0.12]}><boxGeometry args={[0.07, 0.035, 0.02]} /><M color="#111" /></mesh>)}
        </Gnome>
      );
    case 'gnome-wizard':
      return (
        <Gnome coat="#3d2a8a" hat="#5a3dff" beard="#f0f0ff">
          <mesh position={[0.2, 0.4, 0.05]}><cylinderGeometry args={[0.015, 0.015, 0.75, 5]} /><M color="#8a5a2a" /></mesh>
          <mesh position={[0.2, 0.8, 0.05]}><sphereGeometry args={[0.05, 10, 8]} /><meshStandardMaterial color="#5ad8ff" emissive="#5ad8ff" emissiveIntensity={0.8} /></mesh>
          {[[0, 0.78, 0.09], [-0.05, 0.66, 0.11], [0.05, 0.86, 0.06]].map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.015, 5, 4]} /><meshBasicMaterial color="#ffd23d" /></mesh>)}
        </Gnome>
      );
    case 'gnome-mushroom':
      return (
        <group>
          <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.1, 0.13, 0.32, 10]} /><M color="#f5efe0" /></mesh>
          <mesh position={[0, 0.34, 0]} scale={[1, 0.5, 1]}><sphereGeometry args={[0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color="#e8453c" /></mesh>
          {[[0.15, 0.42, 0.12], [-0.17, 0.4, 0.05], [0, 0.48, -0.14], [0.05, 0.5, 0.05]].map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.04, 6, 5]} /><M color="#ffffff" /></mesh>)}
          <group position={[0, 0.5, 0]} scale={0.7}><Gnome coat="#ff9f1a" hat="#2fa84f" /></group>
        </group>
      );
    case 'gnome-skater':
      return (
        <group>
          <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.26, 0.03, 0.62]} /><M color="#ff7ad8" /></mesh>
          {[-0.2, 0.2].map((z) => [-0.1, 0.1].map((x) => <mesh key={`${x}${z}`} position={[x, 0.025, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 0.04, 8]} /><M color="#ffd23d" /></mesh>))}
          <group position={[0, 0.07, 0]}><Gnome coat="#3cf0b4" hat="#1b1622">
            <mesh position={[0, 0.63, 0.06]} rotation={[0.2, 0, 0]}><boxGeometry args={[0.2, 0.03, 0.12]} /><M color="#1b1622" /></mesh>
          </Gnome></group>
        </group>
      );
    case 'gnome-wheelbarrow':
      return (
        <group>
          <group position={[-0.35, 0, 0]}><Gnome coat="#c8501a" hat="#2fa84f" /></group>
          <group position={[0.2, 0, 0.05]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh position={[0, 0.25, 0]}><boxGeometry args={[0.36, 0.16, 0.5]} /><M color="#3d6bff" /></mesh>
            <mesh position={[0, 0.12, 0.3]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, 0.05, 12]} /><M color="#222" /></mesh>
            {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 0.2, -0.38]} rotation={[0.3, 0, 0]}><cylinderGeometry args={[0.015, 0.015, 0.35, 5]} /><M color="#8a5a2a" /></mesh>)}
            {[[-0.08, 0.36, 0.05, '#ff5c8a'], [0.07, 0.37, -0.05, '#ffd23d'], [0, 0.38, 0.12, '#b07cff']].map(([x, y, z, c], i) => <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.07, 8, 6]} /><M color={c} /></mesh>)}
          </group>
        </group>
      );
    case 'gnome-gold':
      return (
        <group>
          <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.24, 0.27, 0.12, 16]} /><M color="#5a5070" /></mesh>
          <group position={[0, 0.12, 0]} scale={1.2}><Gnome metal hat="#ffd23d" coat="#f2c230" skin="#ffe38a" beard="#fff1b0" pants="#d4a017" /></group>
          <Sparkle y={1.1} />
        </group>
      );
    default:
      return <Gnome />;
  }
}

function Zzz() {
  const g = useRef();
  useFrame(({ clock }) => { if (g.current) g.current.children.forEach((c, i) => { const t = (clock.elapsedTime * 0.5 + i / 3) % 1; c.position.set(0.15 + t * 0.2, 0.75 + t * 0.5, 0); c.scale.setScalar(0.5 + t); }); });
  return (
    <group ref={g}>
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <mesh position={[0, 0.03, 0]}><boxGeometry args={[0.08, 0.015, 0.01]} /><meshBasicMaterial color="#ffffff" /></mesh>
          <mesh rotation={[0, 0, 0.75]}><boxGeometry args={[0.1, 0.015, 0.01]} /><meshBasicMaterial color="#ffffff" /></mesh>
          <mesh position={[0, -0.03, 0]}><boxGeometry args={[0.08, 0.015, 0.01]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      ))}
    </group>
  );
}

function Sparkle({ y = 1, color = '#fff6b0' }) {
  const g = useRef();
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 1.5; g.current.position.y = y + Math.sin(clock.elapsedTime * 2) * 0.05; } });
  return (
    <group ref={g} position={[0, y, 0]}>
      {[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.35, (i % 2) * 0.15, Math.cos(a) * 0.35]}><octahedronGeometry args={[0.05]} /><meshBasicMaterial color={color} /></mesh>; })}
    </group>
  );
}

// ---------- hangout stuff ----------
function Swing() {
  const seats = useRef([]);
  useFrame(({ clock }) => seats.current.forEach((s, i) => { if (s) s.rotation.x = Math.sin(clock.elapsedTime * 1.6 + i * 1.7) * 0.35; }));
  return (
    <group>
      {[-0.9, 0.9].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-0.35, 0.35].map((z) => <mesh key={z} position={[0, 0.7, z * 0.75]} rotation={[z > 0 ? -0.35 : 0.35, 0, 0]}><cylinderGeometry args={[0.04, 0.05, 1.5, 6]} /><M color="#e8453c" /></mesh>)}
        </group>
      ))}
      <mesh position={[0, 1.42, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 1.9, 8]} /><M color="#e8453c" /></mesh>
      {[-0.4, 0.4].map((x, i) => (
        <group key={x} ref={(el) => { seats.current[i] = el; }} position={[x, 1.4, 0]}>
          {[-0.14, 0.14].map((dx) => <mesh key={dx} position={[dx, -0.5, 0]}><cylinderGeometry args={[0.008, 0.008, 1, 3]} /><M color="#ccc" /></mesh>)}
          <mesh position={[0, -1.0, 0]}><boxGeometry args={[0.34, 0.04, 0.16]} /><M color={i ? '#ffd23d' : '#3d6bff'} /></mesh>
        </group>
      ))}
    </group>
  );
}

function FirePit() {
  const f = useRef();
  useFrame(({ clock }) => { if (f.current) { const t = clock.elapsedTime; f.current.scale.set(1, 0.85 + Math.sin(t * 9) * 0.15 + Math.sin(t * 13) * 0.08, 1); } });
  return (
    <group>
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.3, 0.08, Math.cos(a) * 0.3]}><dodecahedronGeometry args={[0.1, 0]} /><M color="#8a8a8a" /></mesh>; })}
      {[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.07, 0]} rotation={[0, (i * Math.PI) / 3, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.42, 6]} /><M color="#6b4423" /></mesh>)}
      <group ref={f} position={[0, 0.1, 0]}>
        <mesh position={[0, 0.14, 0]}><coneGeometry args={[0.15, 0.32, 8]} /><meshBasicMaterial color="#ff7a1a" /></mesh>
        <mesh position={[0, 0.12, 0]}><coneGeometry args={[0.08, 0.2, 8]} /><meshBasicMaterial color="#ffd23d" /></mesh>
      </group>
      <pointLight position={[0, 0.5, 0]} color="#ff9a4a" intensity={1.2} distance={3} />
    </group>
  );
}

function Chair({ color = '#3d6bff', kind = 'lawn' }) {
  if (kind === 'adirondack') {
    return (
      <group>
        {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, 0.17, 0.05]}><boxGeometry args={[0.05, 0.34, 0.55]} /><M color={color} /></mesh>)}
        <mesh position={[0, 0.27, 0.08]} rotation={[-0.12, 0, 0]}><boxGeometry args={[0.42, 0.04, 0.45]} /><M color={color} /></mesh>
        <mesh position={[0, 0.58, -0.22]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[0.44, 0.65, 0.04]} /><M color={color} />
        </mesh>
        {[-0.27, 0.27].map((x) => <mesh key={x} position={[x, 0.45, 0.05]}><boxGeometry args={[0.12, 0.04, 0.55]} /><M color={color} /></mesh>)}
      </group>
    );
  }
  // folding lawn chair with stripes
  return (
    <group>
      {[-0.2, 0.2].map((x) => [-0.18, 0.18].map((z) => <mesh key={`${x}${z}`} position={[x, 0.16, z]}><cylinderGeometry args={[0.015, 0.015, 0.32, 5]} /><M color="#ccc" metalness={0.6} /></mesh>))}
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-0.15 + i * 0.1, 0.32, 0]}><boxGeometry args={[0.1, 0.02, 0.4]} /><M color={i % 2 ? '#ffffff' : color} /></mesh>)}
      {[0, 1, 2, 3].map((i) => <mesh key={i} position={[-0.15 + i * 0.1, 0.55, -0.22]} rotation={[-0.25, 0, 0]}><boxGeometry args={[0.1, 0.46, 0.02]} /><M color={i % 2 ? '#ffffff' : color} /></mesh>)}
    </group>
  );
}

function HangoutPiece({ id }) {
  switch (id) {
    case 'lawn-chair': return <Chair color="#3d6bff" />;
    case 'adirondack': return <Chair kind="adirondack" color="#ff9f1a" />;
    case 'grill':
      return (
        <group>
          {[[-0.15, -0.12], [0.15, -0.12], [0, 0.17]].map(([x, z], i) => <mesh key={i} position={[x, 0.22, z]} rotation={[z * -0.6, 0, x * 0.6]}><cylinderGeometry args={[0.02, 0.02, 0.45, 5]} /><M color="#333" /></mesh>)}
          <mesh position={[0, 0.5, 0]}><sphereGeometry args={[0.26, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><M color="#1b1622" metalness={0.4} /></mesh>
          <mesh position={[0, 0.5, 0]} rotation={[-0.5, 0, 0]}><sphereGeometry args={[0.26, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.4]} /><M color="#1b1622" metalness={0.4} /></mesh>
          <mesh position={[0, 0.51, 0.04]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.24, 16]} /><M color="#777" /></mesh>
          {[-0.09, 0.03, 0.12].map((x, i) => <mesh key={x} position={[x, 0.55, 0.05 + (i % 2) * 0.06]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.025, 0.12, 4, 6]} /><M color="#a0522d" /></mesh>)}
        </group>
      );
    case 'picnic-table':
      return (
        <group>
          <mesh position={[0, 0.5, 0]}><boxGeometry args={[1.6, 0.06, 0.6]} /><M color="#b07a45" /></mesh>
          {[-0.45, 0.45].map((z) => <mesh key={z} position={[0, 0.28, z]}><boxGeometry args={[1.6, 0.05, 0.22]} /><M color="#b07a45" /></mesh>)}
          {[-0.6, 0.6].map((x) => [-0.25, 0.25].map((d) => <mesh key={`${x}${d}`} position={[x, 0.25, d]} rotation={[d > 0 ? 0.55 : -0.55, 0, 0]}><boxGeometry args={[0.06, 0.58, 0.06]} /><M color="#8a5a2a" /></mesh>))}
          <mesh position={[0, 0.54, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 0.45]} /><M color="#e8453c" /></mesh>
          {[-0.4, 0.15].map((x) => <mesh key={x} position={[x, 0.6, 0]}><cylinderGeometry args={[0.05, 0.05, 0.1, 10]} /><M color="#ffd23d" /></mesh>)}
        </group>
      );
    case 'swing-set': return <Swing />;
    case 'hammock':
      return (
        <group>
          {[-0.8, 0.8].map((x) => <mesh key={x} position={[x, 0.55, 0]}><cylinderGeometry args={[0.06, 0.07, 1.1, 8]} /><M color="#6b4423" /></mesh>)}
          <mesh position={[0, 0.55, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.45]}>
            <cylinderGeometry args={[0.3, 0.3, 1.4, 16, 1, true, Math.PI, Math.PI]} /><M color="#3cf0b4" side={2} />
          </mesh>
          {[-0.75, 0.75].map((x) => <mesh key={x} position={[x * 0.97, 0.85, 0]} rotation={[0, 0, x > 0 ? 0.9 : -0.9]}><cylinderGeometry args={[0.01, 0.01, 0.35, 3]} /><M color="#eee" /></mesh>)}
        </group>
      );
    case 'fire-pit': return <FirePit />;
    case 'umbrella-table':
      return (
        <group>
          <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.32, 0.32, 0.04, 16]} /><M color="#ffffff" /></mesh>
          <mesh position={[0, 0.21, 0]}><cylinderGeometry args={[0.03, 0.06, 0.42, 6]} /><M color="#ccc" /></mesh>
          <mesh position={[0, 0.85, 0]}><cylinderGeometry args={[0.015, 0.015, 1.3, 5]} /><M color="#eee" /></mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[0, 1.42, 0]} rotation={[0, (i / 8) * Math.PI * 2, 0]}>
              <coneGeometry args={[0.7, 0.3, 2, 1, true, 0, Math.PI / 4]} /><M color={i % 2 ? '#ffffff' : '#ff5c8a'} side={2} />
            </mesh>
          ))}
        </group>
      );
    case 'bench':
      return (
        <group>
          <mesh position={[0, 0.32, 0]}><boxGeometry args={[1.5, 0.05, 0.36]} /><M color="#b07a45" /></mesh>
          <mesh position={[0, 0.62, -0.17]}><boxGeometry args={[1.5, 0.3, 0.04]} /><M color="#b07a45" /></mesh>
          {[-0.65, 0.65].map((x) => <mesh key={x} position={[x, 0.3, -0.02]}><boxGeometry args={[0.06, 0.6, 0.38]} /><M color="#333" metalness={0.5} /></mesh>)}
        </group>
      );
    case 'kiddie-pool':
      return (
        <group>
          <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.8, 0.14, 10, 28]} /><M color="#ff7ad8" /></mesh>
          <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.8, 28]} /><meshStandardMaterial color="#5ad8ff" transparent opacity={0.75} /></mesh>
          <mesh position={[0.3, 0.24, 0.2]}><sphereGeometry args={[0.09, 10, 8]} /><M color="#ffd23d" /></mesh>
        </group>
      );
    case 'flamingo':
      return (
        <group>
          <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.01, 0.01, 0.5, 4]} /><M color="#555" /></mesh>
          <mesh position={[0, 0.55, 0]} scale={[0.7, 0.55, 1]}><sphereGeometry args={[0.2, 12, 10]} /><M color="#ff5ca8" /></mesh>
          <mesh position={[0, 0.78, 0.13]} rotation={[0.5, 0, 0]}><cylinderGeometry args={[0.025, 0.03, 0.4, 6]} /><M color="#ff5ca8" /></mesh>
          <mesh position={[0, 0.96, 0.22]}><sphereGeometry args={[0.06, 8, 6]} /><M color="#ff5ca8" /></mesh>
          <mesh position={[0, 0.93, 0.31]} rotation={[1.9, 0, 0]}><coneGeometry args={[0.025, 0.1, 6]} /><M color="#1b1622" /></mesh>
        </group>
      );
    case 'bird-bath':
      return (
        <group>
          <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.06, 0.12, 0.5, 10]} /><M color="#c8c0b0" /></mesh>
          <mesh position={[0, 0.52, 0]}><cylinderGeometry args={[0.3, 0.18, 0.08, 16]} /><M color="#c8c0b0" /></mesh>
          <mesh position={[0, 0.565, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.26, 16]} /><M color="#5ad8ff" /></mesh>
          <group position={[0.15, 0.6, 0]}>
            <mesh scale={[1, 0.8, 1.3]}><sphereGeometry args={[0.05, 8, 6]} /><M color="#3d6bff" /></mesh>
            <mesh position={[0, 0.05, 0.04]}><sphereGeometry args={[0.03, 8, 6]} /><M color="#3d6bff" /></mesh>
          </group>
        </group>
      );
    case 'big-mushroom':
      return (
        <group>
          <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.12, 0.17, 0.7, 10]} /><M color="#f5efe0" /></mesh>
          <mesh position={[0, 0.68, 0]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color="#b07cff" /></mesh>
          {[[0.2, 0.8, 0.15], [-0.22, 0.78, 0.05], [0.02, 0.88, -0.18], [0, 0.9, 0.1]].map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.05, 6, 5]} /><M color="#ffffff" /></mesh>)}
        </group>
      );
    default: return null;
  }
}

export function LawnPiece({ id }) {
  if (id.startsWith('gnome')) return <GnomePiece id={id} />;
  return <HangoutPiece id={id} />;
}

// ---------- the yard statue ----------
// Looks by level: stone, then bronze, silver, gold, and at the top a
// glowing rainbow statue with sparkles.
function look(level) {
  if (level >= STATUE_MAX) return { color: '#ffffff', metal: 0.3, glow: '#333333' };
  if (level >= 8) return { color: '#ffd23d', metal: 0.4, emissive: '#5a3c00' };
  if (level >= 6) return { color: '#eef3f8', metal: 0.4, emissive: '#2a2e33' };
  if (level >= 3) return { color: '#e0904a', metal: 0.35, emissive: '#3a1a04' };
  return { color: '#b8b2a6', metal: 0 };
}

function Rainbow({ children }) {
  const g = useRef();
  useFrame(({ clock }) => {
    g.current?.traverse((o) => { if (o.material?.userData?.rainbow) o.material.color.setHSL((clock.elapsedTime * 0.15) % 1, 0.8, 0.6); });
  });
  return <group ref={g}>{children}</group>;
}

function StatueBody({ kind, level }) {
  const lk = look(level);
  const S = (props) => <meshStandardMaterial color={lk.color} metalness={lk.metal} roughness={lk.metal ? 0.4 : 0.9} emissive={lk.emissive || lk.glow || '#000000'} userData={{ rainbow: !!lk.glow }} {...props} />;
  if (kind === 'totem') {
    const faces = Math.min(6, 1 + Math.floor(level / 2));
    const colors = ['#e8453c', '#3d6bff', '#2fa84f', '#ff9f1a', '#b07cff', '#3cf0b4'];
    return (
      <group>
        {Array.from({ length: faces }, (_, i) => (
          <group key={i} position={[0, 0.3 + i * 0.55, 0]}>
            <mesh castShadow><boxGeometry args={[0.6, 0.55, 0.6]} />{level >= 3 ? <S /> : <meshStandardMaterial color={colors[i]} />}</mesh>
            {[-0.14, 0.14].map((x) => <mesh key={x} position={[x, 0.08, 0.31]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#ffffff" /></mesh>)}
            {[-0.14, 0.14].map((x) => <mesh key={x} position={[x, 0.08, 0.37]}><sphereGeometry args={[0.035, 6, 5]} /><meshStandardMaterial color="#1b1622" /></mesh>)}
            <mesh position={[0, -0.12, 0.31]}><boxGeometry args={[i % 2 ? 0.3 : 0.18, 0.08, 0.04]} /><meshStandardMaterial color="#1b1622" /></mesh>
          </group>
        ))}
        {level >= 5 && [-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.55, 0.3 + (faces - 1) * 0.55 + 0.1, 0]} rotation={[0, 0, s * -0.4]}><boxGeometry args={[0.55, 0.12, 0.3]} /><S /></mesh>
        ))}
        {level >= STATUE_MAX && <mesh position={[0, 0.3 + faces * 0.55 + 0.2, 0]}><torusGeometry args={[0.3, 0.06, 8, 24]} /><meshStandardMaterial color="#ffd23d" emissive="#ffd23d" emissiveIntensity={0.8} /></mesh>}
      </group>
    );
  }
  if (kind === 'fountain') {
    const tiers = Math.min(4, 1 + Math.floor(level / 3));
    return (
      <group>
        {Array.from({ length: tiers }, (_, i) => {
          const r = 0.6 - i * 0.13; const y = 0.15 + i * 0.4;
          return (
            <group key={i}>
              <mesh position={[0, y, 0]} castShadow><cylinderGeometry args={[r, r * 0.85, 0.2, 20]} /><S /></mesh>
              <mesh position={[0, y + 0.105, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[r * 0.88, 20]} /><meshStandardMaterial color="#5ad8ff" /></mesh>
              {i < tiers - 1 && <mesh position={[0, y + 0.25, 0]}><cylinderGeometry args={[0.07, 0.09, 0.4, 8]} /><S /></mesh>}
            </group>
          );
        })}
        <Water y={0.15 + (tiers - 1) * 0.4 + 0.15} big={level >= 6} />
        {level >= 6 && (
          <group position={[0, 0.15 + (tiers - 1) * 0.4 + 0.5, 0]}>
            <mesh scale={[1, 1.15, 0.85]}><dodecahedronGeometry args={[0.2, 0]} /><S /></mesh>
          </group>
        )}
      </group>
    );
  }
  if (kind === 'nugget') {
    return (
      <group>
        <mesh position={[0, 0.65, 0]} scale={[1, 1.2, 0.8]} castShadow><dodecahedronGeometry args={[0.5, 0]} /><S /></mesh>
        {[-0.15, 0.15].map((x) => <mesh key={x} position={[x, 0.82, 0.4]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#ffffff" /></mesh>)}
        {[-0.15, 0.15].map((x) => <mesh key={x} position={[x, 0.82, 0.46]}><sphereGeometry args={[0.035, 6, 5]} /><meshStandardMaterial color="#1b1622" /></mesh>)}
        <mesh position={[0, 0.6, 0.42]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.1, 0.025, 6, 12, Math.PI]} /><meshStandardMaterial color="#1b1622" /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.48, 0.7, 0]} rotation={[0, 0, s * -0.8]}><capsuleGeometry args={[0.07, 0.3, 4, 8]} /><S /></mesh>)}
        {level >= 3 && <mesh position={[0, 0.84, 0.46]}><boxGeometry args={[0.5, 0.1, 0.04]} /><meshStandardMaterial color="#111" /></mesh>}
        {level >= 6 && <Crown y={1.25} />}
        {level >= 8 && <mesh position={[0, 0.65, -0.38]} rotation={[0.15, 0, 0]}><boxGeometry args={[0.8, 1, 0.04]} /><meshStandardMaterial color="#e8453c" /></mesh>}
      </group>
    );
  }
  // gnome
  return (
    <group>
      <Gnome metal={lk.metal > 0 ? lk.emissive || lk.glow : false} hat={level >= 3 ? lk.color : '#e8453c'} coat={level >= 3 ? lk.color : '#3d6bff'}
        skin={level >= 3 ? lk.color : '#f2c29b'} beard={level >= 3 ? lk.color : '#ffffff'} pants={level >= 3 ? lk.color : '#6b4423'}>
        {level >= 6 && <group scale={0.35}><Crown y={2.65} /></group>}
        {level >= 4 && <mesh position={[0.2, 0.3, 0.08]}><boxGeometry args={[0.08, 0.1, 0.08]} /><meshStandardMaterial color="#fff6b0" emissive="#ffdd66" emissiveIntensity={0.9} /></mesh>}
      </Gnome>
    </group>
  );
}

function Water({ y, big }) {
  const w = useRef();
  useFrame(({ clock }) => { if (w.current) w.current.scale.y = 1 + Math.sin(clock.elapsedTime * 6) * 0.12; });
  return (
    <group ref={w} position={[0, y, 0]}>
      <mesh position={[0, big ? 0.35 : 0.2, 0]}><cylinderGeometry args={[0.03, 0.06, big ? 0.7 : 0.4, 6]} /><meshStandardMaterial color="#bff0ff" transparent opacity={0.8} /></mesh>
    </group>
  );
}

function Crown({ y }) {
  return (
    <group position={[0, y, 0]}>
      <mesh><cylinderGeometry args={[0.22, 0.2, 0.14, 12, 1, true]} /><meshStandardMaterial color="#ffd23d" metalness={0.9} roughness={0.2} side={2} /></mesh>
      {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.21, 0.12, Math.cos(a) * 0.21]}><coneGeometry args={[0.05, 0.12, 4]} /><meshStandardMaterial color="#ffd23d" metalness={0.9} roughness={0.2} /></mesh>; })}
      <mesh position={[0, 0, 0.22]}><sphereGeometry args={[0.04, 8, 6]} /><meshStandardMaterial color="#e8453c" /></mesh>
    </group>
  );
}

// statue = { kind, tickets } (or null: an empty pedestal waiting for a pick)
export function YardStatue({ kind, level = 0 }) {
  const size = (kind === 'totem' ? 0.9 + level * 0.04 : 0.9 + level * 0.1) * (kind === 'gnome' ? 1.7 : 1);
  const body = <group position={[0, 0.3, 0]} scale={size}>{kind && <StatueBody kind={kind} level={level} />}</group>;
  return (
    <group>
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow><cylinderGeometry args={[0.55 + level * 0.03, 0.62 + level * 0.03, 0.3, 16]} /><meshStandardMaterial color="#6a6478" /></mesh>
      {level > 0 && Array.from({ length: Math.min(level, 10) }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        const rr = 0.6 + level * 0.03;
        return <mesh key={i} position={[Math.sin(a) * rr, 0.22, Math.cos(a) * rr]}><sphereGeometry args={[0.045, 6, 5]} /><meshBasicMaterial color="#ffd23d" /></mesh>;
      })}
      {!kind && <mesh position={[0, 0.6, 0]}><octahedronGeometry args={[0.2]} /><meshStandardMaterial color="#ffd23d" emissive="#ffd23d" emissiveIntensity={0.5} /></mesh>}
      {level >= STATUE_MAX ? <Rainbow>{body}</Rainbow> : body}
      {level >= 9 && <Sparkle y={0.6 + size * 1.2} color={level >= STATUE_MAX ? '#ffffff' : '#ffd23d'} />}
    </group>
  );
}
