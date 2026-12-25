// Mounts drawn under the character. The character stands (or sits) at the
// height MOUNT_LIFT says. trick: a counter; when it goes up the mount does
// its trick (spin, wheelie, kick-flip, rear up, or loop).
import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { mountById } from '../config/stuff.js';

export const MOUNT_LIFT = { skates: 0.12, bike: 0.55, scooter: 0.2, tandem: 0.55, unicorn: 0.95, broom: 0.9, cloud: 0.9, hoverboard: 0.2, gokart: 0.15, 'giant-nugget': 1.25, 'baby-dragon': 1.38 };
export const SEAT2 = { tandem: [0, 0, -0.75], unicorn: [0, 0, -0.55], cloud: [0, 0, -0.6], gokart: [0, 0, -0.9], 'giant-nugget': [0, 0, -0.45], 'baby-dragon': [0, 0, -0.75] }; // where a passenger sits

const M = ({ c, ...r }) => <meshStandardMaterial color={c} flatShading {...r} />;

function Wheel({ x = 0, z = 0, r = 0.32, c = '#1b1622' }) {
  return <mesh position={[x, r, z]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[r, 0.06, 6, 14]} /><M c={c} /></mesh>;
}

function Dragon({ c }) {
  const wings = useRef([]);
  useFrame(({ clock }) => wings.current.forEach((w, i) => { if (w) w.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(clock.elapsedTime * 7) * 0.5); }));
  return (
    <group>
      <mesh position={[0, 0.7, 0]} scale={[0.4, 0.35, 0.75]}><sphereGeometry args={[1, 10, 8]} /><M c={c} /></mesh>
      <mesh position={[0, 0.62, 0.15]} scale={[0.3, 0.25, 0.55]}><sphereGeometry args={[1, 8, 6]} /><M c="#ffe08a" /></mesh>
      <mesh position={[0, 1.05, 0.7]} rotation={[0.5, 0, 0]} scale={[0.17, 0.3, 0.17]}><sphereGeometry args={[1, 8, 6]} /><M c={c} /></mesh>
      <mesh position={[0, 1.28, 0.92]} scale={[0.22, 0.2, 0.28]}><sphereGeometry args={[1, 10, 8]} /><M c={c} /></mesh>
      {[-0.1, 0.1].map((x) => <mesh key={x} position={[x, 1.38, 1.08]}><sphereGeometry args={[0.05, 8, 6]} /><meshStandardMaterial color="#ffffff" /></mesh>)}
      {[-0.1, 0.1].map((x) => <mesh key={x} position={[x, 1.38, 1.12]}><sphereGeometry args={[0.025, 6, 5]} /><meshStandardMaterial color="#1b1622" /></mesh>)}
      {[-0.1, 0.1].map((x) => <mesh key={x} position={[x, 1.5, 0.85]} rotation={[-0.5, 0, x * 2]}><coneGeometry args={[0.04, 0.16, 5]} /><M c="#ffd23d" /></mesh>)}
      {[-1, 1].map((sd, i) => (
        <group key={sd} ref={(el) => { wings.current[i] = el; }} position={[sd * 0.32, 0.9, 0.05]}>
          <mesh position={[sd * 0.4, 0, 0]} scale={[0.45, 0.03, 0.32]}><sphereGeometry args={[1, 8, 4]} /><M c="#b07cff" /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.65, -0.85]} rotation={[-1.2, 0, 0]}><coneGeometry args={[0.12, 0.6, 6]} /><M c={c} /></mesh>
      {[[-0.2, 0.35], [0.2, 0.35], [-0.2, -0.35], [0.2, -0.35]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.38, z]}><cylinderGeometry args={[0.07, 0.06, 0.3, 6]} /><M c={c} /></mesh>)}
    </group>
  );
}

export function MountModel({ id }) {
  const m = mountById(id);
  if (!m) return null;
  const c = m.color;
  switch (id) {
    case 'skates':
      return [-0.18, 0.18].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.07, 0]}><boxGeometry args={[0.2, 0.06, 0.42]} /><M c={c} /></mesh>
          {[-0.14, 0.14].map((z) => <mesh key={z} position={[0, 0.03, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.18, 8]} /><M c="#ffd23d" /></mesh>)}
        </group>
      ));
    case 'bike':
    case 'tandem': {
      const long = id === 'tandem';
      const front = long ? 0.95 : 0.6;
      const back = long ? -1.25 : -0.6;
      return (
        <group>
          <Wheel z={front} /><Wheel z={back} />
          <mesh position={[0, 0.45, (front + back) / 2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, front - back, 6]} /><M c={c} /></mesh>
          <mesh position={[0, 0.75, front - 0.1]}><cylinderGeometry args={[0.04, 0.04, 0.6, 6]} /><M c={c} /></mesh>
          <mesh position={[0, 1.02, front - 0.1]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.6, 6]} /><M c="#1b1622" /></mesh>
          <mesh position={[0, 0.55, 0]}><boxGeometry args={[0.22, 0.06, 0.3]} /><M c="#1b1622" /></mesh>
          {long && <mesh position={[0, 0.55, -0.75]}><boxGeometry args={[0.22, 0.06, 0.3]} /><M c="#1b1622" /></mesh>}
        </group>
      );
    }
    case 'scooter':
      return (
        <group>
          <Wheel z={0.45} r={0.12} /><Wheel z={-0.45} r={0.12} />
          <mesh position={[0, 0.16, 0]}><boxGeometry args={[0.26, 0.06, 0.95]} /><M c={c} /></mesh>
          <mesh position={[0, 0.7, 0.45]}><cylinderGeometry args={[0.035, 0.035, 1.1, 6]} /><M c="#c9c4d6" /></mesh>
          <mesh position={[0, 1.25, 0.45]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.5, 6]} /><M c="#1b1622" /></mesh>
        </group>
      );
    case 'unicorn':
      return (
        <group>
          {[[-0.2, 0.4], [0.2, 0.4], [-0.2, -0.45], [0.2, -0.45]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.3, z]}><cylinderGeometry args={[0.08, 0.07, 0.6, 6]} /><M c={c} /></mesh>)}
          <mesh position={[0, 0.75, 0]} scale={[0.35, 0.3, 0.75]}><sphereGeometry args={[1, 10, 8]} /><M c={c} /></mesh>
          <mesh position={[0, 1.15, 0.7]} rotation={[0.6, 0, 0]} scale={[0.18, 0.35, 0.18]}><sphereGeometry args={[1, 8, 6]} /><M c={c} /></mesh>
          <mesh position={[0, 1.35, 0.9]} scale={[0.17, 0.17, 0.25]}><sphereGeometry args={[1, 8, 6]} /><M c={c} /></mesh>
          <mesh position={[0, 1.62, 0.95]} rotation={[0.3, 0, 0]}><coneGeometry args={[0.05, 0.35, 6]} /><M c="#ffd23d" emissive="#664400" /></mesh>
          {['#ff5c8a', '#ffcc33', '#3cbf8a', '#3d9bff', '#b07cff'].map((col, i) => <mesh key={col} position={[0, 1.4 - i * 0.12, 0.62 - i * 0.08]} scale={[0.06, 0.1, 0.12]}><sphereGeometry args={[1, 6, 4]} /><M c={col} /></mesh>)}
          {[-0.08, 0.08].map((x) => <mesh key={x} position={[x, 1.42, 1.1]}><sphereGeometry args={[0.035, 6, 5]} /><M c="#1b1622" /></mesh>)}
          <mesh position={[0, 0.8, -0.8]} rotation={[-0.7, 0, 0]} scale={[0.08, 0.3, 0.08]}><sphereGeometry args={[1, 6, 4]} /><M c="#b07cff" /></mesh>
        </group>
      );
    case 'broom':
      return (
        <group>
          <mesh position={[0, 0.75, 0.1]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 1.8, 6]} /><M c={c} /></mesh>
          <mesh position={[0, 0.75, -0.95]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.22, 0.5, 8]} /><M c="#ffd23d" /></mesh>
        </group>
      );
    case 'cloud':
      return (
        <group>
          {[[0, 0.7, 0, 0.5], [0.4, 0.65, 0.2, 0.35], [-0.4, 0.65, 0.2, 0.35], [0.35, 0.68, -0.4, 0.4], [-0.35, 0.68, -0.4, 0.4], [0, 0.75, -0.6, 0.4]].map(([x, y, z, r]) => (
            <mesh key={`${x}${z}`} position={[x, y, z]}><sphereGeometry args={[r, 10, 8]} /><M c="#ffffff" /></mesh>
          ))}
          {['#ff5c8a', '#ffcc33', '#3d9bff'].map((col, i) => <mesh key={col} position={[0, 0.45 - i * 0.06, -0.1]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.45 - i * 0.07, 0.03, 4, 16, Math.PI]} /><M c={col} /></mesh>)}
        </group>
      );
    case 'hoverboard':
      return (
        <group position={[0, 0.12, 0]} scale={[1.9, 1, 1.9]}>
          <mesh scale={[0.45, 0.06, 1]}><sphereGeometry args={[0.6, 14, 8]} /><M c={c} /></mesh>
          <mesh position={[0, 0.035, 0]} scale={[0.32, 0.01, 0.8]}><sphereGeometry args={[0.6, 12, 6]} /><M c="#1b1622" /></mesh>
          {[-0.3, 0.3].map((z) => <mesh key={z} position={[0, -0.05, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.12, 0.04, 12]} /><meshStandardMaterial color="#ffffff" emissive="#3cf0e0" emissiveIntensity={1} /></mesh>)}
        </group>
      );
    case 'gokart':
      return (
        <group scale={1.5}>
          {[[-0.4, 0.55], [0.4, 0.55], [-0.42, -0.55], [0.42, -0.55]].map(([x, z]) => (
            <mesh key={`${x}${z}`} position={[x, 0.16, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.16, 0.14, 10]} /><M c="#1b1622" /></mesh>
          ))}
          <mesh position={[0, 0.22, 0]}><boxGeometry args={[0.7, 0.14, 1.5]} /><M c={c} /></mesh>
          <mesh position={[0, 0.36, 0.55]} rotation={[0.3, 0, 0]}><boxGeometry args={[0.6, 0.18, 0.35]} /><M c={c} /></mesh>
          {[0, -0.6].map((z) => <mesh key={z} position={[0, 0.42, z - 0.18]}><boxGeometry args={[0.44, 0.34, 0.08]} /><M c="#1b1622" /></mesh>)}
          <mesh position={[0, 0.62, 0.38]} rotation={[0.9, 0, 0]}><torusGeometry args={[0.13, 0.03, 6, 14]} /><M c="#1b1622" /></mesh>
          <mesh position={[0, 0.34, -0.78]}><boxGeometry args={[0.8, 0.06, 0.12]} /><M c="#ffd23d" /></mesh>
        </group>
      );
    case 'giant-nugget':
      return (
        <group>
          <mesh position={[0, 0.62, 0]} scale={[0.75, 0.6, 0.9]}><dodecahedronGeometry args={[1, 1]} /><M c={c} /></mesh>
          {[-0.22, 0.22].map((x) => <mesh key={x} position={[x, 0.85, 0.72]}><sphereGeometry args={[0.14, 10, 8]} /><meshStandardMaterial color="#ffffff" /></mesh>)}
          {[-0.22, 0.22].map((x) => <mesh key={x} position={[x, 0.85, 0.84]}><sphereGeometry args={[0.07, 8, 6]} /><meshStandardMaterial color="#1b1622" /></mesh>)}
          <mesh position={[0, 0.55, 0.78]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.16, 0.035, 6, 14, Math.PI]} /><meshStandardMaterial color="#5a1a2a" /></mesh>
          {[[-0.45, 0.4, 0.4], [0.5, 0.75, 0.2], [0.1, 1.05, -0.3], [-0.3, 0.95, -0.5]].map(([x, y, z], i) => <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.07, 6, 5]} /><M c="#c07a2a" /></mesh>)}
        </group>
      );
    case 'baby-dragon':
      return <group scale={1.35}><Dragon c={c} /></group>;
    default:
      return null;
  }
}

// The mount with its trick and a little bob for fliers. children = the rider(s).
export default function Mount({ id, trick = 0, moving, children }) {
  const g = useRef();
  const rider = useRef();
  const last = useRef(trick);
  const t0 = useRef(0);
  const m = mountById(id);
  useFrame((_, dt) => {
    if (!g.current) return;
    if (trick !== last.current) { last.current = trick; t0.current = 1; }
    const t = performance.now() / 1000;
    const fly = m?.fly ? 0.25 + Math.sin(t * 2) * 0.08 : 0;
    let rx = 0; let ry = 0; let rz = 0; let y = fly; let sq = 1;
    if (t0.current > 0) {
      t0.current = Math.max(0, t0.current - dt * 1.2);
      const p = 1 - t0.current;
      const arc = Math.sin(p * Math.PI);
      if (m.trick === 'spin') ry = p * Math.PI * 2;
      if (m.trick === 'wheelie' || m.trick === 'rear') rx = -arc * 0.6;
      if (m.trick === 'kickflip') { rz = p * Math.PI * 2; y += arc * 0.5; }
      if (m.trick === 'loop') { rx = -p * Math.PI * 2; y += arc * 1.2; }
      if (m.trick === '360') { ry = p * Math.PI * 2; y += arc * 0.5; }
      if (m.trick === 'honk') { y += arc * 0.25; rz = Math.sin(p * 25) * 0.08 * arc; }
      if (m.trick === 'bounce') { y += arc * 1.1; sq = 1 - Math.sin(p * Math.PI * 2) * 0.15; }
    } else if (m?.hover) {
      y += Math.sin(t * 3) * 0.04;
    } else if (id === 'giant-nugget' && moving?.current) {
      y += Math.abs(Math.sin(t * 6)) * 0.18; // boing boing
    } else if (moving?.current && !m?.fly && id !== 'skates') {
      y += Math.abs(Math.sin(t * 9)) * 0.03;
    }
    g.current.position.y = y;
    g.current.rotation.set(rx, ry, rz);
    g.current.scale.set(1, sq, 1);
    if (rider.current) rider.current.position.y = MOUNT_LIFT[id] || 0;
  });
  if (!m) return children;
  return (
    <group ref={g}>
      <MountModel id={id} />
      <group ref={rider}>{children}</group>
    </group>
  );
}
