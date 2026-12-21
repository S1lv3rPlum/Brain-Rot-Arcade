// Decade neighborhoods: tinted ground for each pie slice, a big arch with the
// decade's name over the path in, a few props in that decade's style, and the
// plaza bus stop.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { decadeSlices, decadeArches, BUS_STOP } from './layout.js';

// Ring geometry lies in the XY plane; after tipping it flat, world angle a
// (0 = straight ahead from spawn, clockwise) is theta = PI/2 - a.
const theta = (a) => Math.PI / 2 - a;

function signTexture(text, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#1b0b3a';
  x.fillRect(0, 0, 512, 128);
  x.strokeStyle = color;
  x.lineWidth = 10;
  x.strokeRect(6, 6, 500, 116);
  x.fillStyle = color;
  x.font = '900 84px "Lilita One", "Arial Black", sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Little things that say which decade you're in.
function Prop({ decade, kind }) {
  const c = decade.color;
  switch (decade.id) {
    case 1970: // lava lamp
      return (
        <group>
          <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.3, 0.45, 0.8, 10]} /><meshStandardMaterial color="#c9a0ff" /></mesh>
          <mesh position={[0, 1.4, 0]}><cylinderGeometry args={[0.25, 0.42, 1.3, 10]} /><meshStandardMaterial color={c} transparent opacity={0.75} emissive="#aa4400" /></mesh>
          <mesh position={[0, 1.3 + (kind % 2) * 0.3, 0]}><sphereGeometry args={[0.18, 8, 6]} /><meshStandardMaterial color="#ff3a1a" emissive="#aa2000" /></mesh>
        </group>
      );
    case 1980: // neon palm
      return (
        <group>
          <mesh position={[0, 1.2, 0]}><cylinderGeometry args={[0.1, 0.14, 2.4, 6]} /><meshStandardMaterial color="#1b0b3a" emissive={c} emissiveIntensity={0.6} /></mesh>
          {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[Math.cos(i * 1.26) * 0.6, 2.4, Math.sin(i * 1.26) * 0.6]} rotation={[0, -i * 1.26, 0.5]} scale={[0.8, 0.05, 0.2]}><sphereGeometry args={[1, 6, 4]} /><meshStandardMaterial color="#3cff6a" emissive="#1a8a3a" /></mesh>)}
        </group>
      );
    case 1990: // squiggle pillar
      return (
        <group>
          <mesh position={[0, 0.8, 0]}><boxGeometry args={[0.6, 1.6, 0.6]} /><meshStandardMaterial color={kind % 2 ? '#ff5c8a' : '#ffd23d'} /></mesh>
          <mesh position={[0, 1.9, 0]} rotation={[0, 0, Math.PI / 4]}><torusGeometry args={[0.35, 0.1, 6, 12]} /><meshStandardMaterial color={c} /></mesh>
        </group>
      );
    case 2000: // chrome orb
      return (
        <group>
          <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.4, 0.5, 0.6, 12]} /><meshStandardMaterial color="#5a5a6a" /></mesh>
          <mesh position={[0, 1.1, 0]}><sphereGeometry args={[0.55, 16, 12]} /><meshStandardMaterial color="#e8eef8" metalness={0.9} roughness={0.15} /></mesh>
        </group>
      );
    case 2010: // pastel phone-app block
      return (
        <group>
          <mesh position={[0, 0.7, 0]}><boxGeometry args={[1, 1.4, 0.25]} /><meshStandardMaterial color={kind % 2 ? '#ffb3d9' : '#9fd8ff'} /></mesh>
          <mesh position={[0, 0.8, 0.14]}><boxGeometry args={[0.5, 0.5, 0.02]} /><meshStandardMaterial color="#ffffff" /></mesh>
        </group>
      );
    default: // 2020s glowing gradient pillar
      return (
        <group>
          <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.35, 0.35, 2, 16]} /><meshStandardMaterial color={c} emissive="#3a1aa0" emissiveIntensity={0.8} /></mesh>
          <mesh position={[0, 2.2, 0]}><sphereGeometry args={[0.35, 14, 10]} /><meshStandardMaterial color="#3cf0e0" emissive="#1a8080" /></mesh>
        </group>
      );
  }
}

function Arch({ arch }) {
  const tex = useMemo(() => signTexture(arch.decade.name, arch.decade.color), [arch.decade.name, arch.decade.color]);
  // pillars stand either side of the path toward the headline game
  return (
    <group position={[arch.x, 0, arch.z]} rotation={[0, arch.rot, 0]}>
      {[-2.4, 2.4].map((x) => (
        <mesh key={x} position={[x, 1.8, 0]} castShadow><boxGeometry args={[0.5, 3.6, 0.5]} /><meshStandardMaterial color={arch.decade.color} /></mesh>
      ))}
      <mesh position={[0, 3.9, 0]} castShadow><boxGeometry args={[5.6, 1.3, 0.4]} /><meshStandardMaterial color="#1b0b3a" /></mesh>
      {[0.21, -0.21].map((z) => (
        <mesh key={z} position={[0, 3.9, z]} rotation={[0, z > 0 ? 0 : Math.PI, 0]}><planeGeometry args={[5.4, 1.3]} /><meshBasicMaterial map={tex} /></mesh>
      ))}
    </group>
  );
}

export function DecadeGround() {
  const slices = useMemo(() => decadeSlices(), []);
  const arches = useMemo(() => decadeArches(), []);
  // a few props per slice, between the rings
  const props = useMemo(() => slices.flatMap((sl) => [0.22, 0.5, 0.78].flatMap((f, k) => [37, 61].map((r, j) => {
    const a = sl.start + (sl.end - sl.start) * f + (j ? 0.04 : -0.04);
    return { key: `${sl.id}-${k}-${j}`, decade: sl, kind: k + j, x: Math.sin(a) * r, z: -Math.cos(a) * r };
  }))), [slices]);
  return (
    <group>
      {slices.map((sl) => (
        <mesh key={sl.id} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
          <ringGeometry args={[26.6, 78, 48, 1, theta(sl.end), sl.end - sl.start]} />
          <meshStandardMaterial color={sl.ground} transparent opacity={0.55} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      ))}
      {arches.map((a) => <Arch key={a.id} arch={a} />)}
      {props.map((p) => <group key={p.key} position={[p.x, 0, p.z]}><Prop decade={p.decade} kind={p.kind} /></group>)}
    </group>
  );
}

// The plaza bus stop: a shelter, a bench, and a sign.
export function BusStopModel() {
  return (
    <group>
      <mesh position={[0, 1.2, -0.6]} castShadow><boxGeometry args={[2.4, 2.4, 0.1]} /><meshStandardMaterial color="#bfe9ff" transparent opacity={0.6} /></mesh>
      <mesh position={[0, 2.45, -0.1]} castShadow><boxGeometry args={[2.7, 0.12, 1.3]} /><meshStandardMaterial color="#ffcc00" /></mesh>
      {[-1.2, 1.2].map((x) => <mesh key={x} position={[x, 1.2, -0.1]}><boxGeometry args={[0.1, 2.4, 0.1]} /><meshStandardMaterial color="#3a3450" /></mesh>)}
      <mesh position={[0, 0.45, -0.35]}><boxGeometry args={[2, 0.12, 0.45]} /><meshStandardMaterial color="#a5683a" /></mesh>
      <mesh position={[1.7, 1.2, 0.3]}><cylinderGeometry args={[0.06, 0.06, 2.4, 6]} /><meshStandardMaterial color="#3a3450" /></mesh>
      <mesh position={[1.7, 2.35, 0.3]}><cylinderGeometry args={[0.35, 0.35, 0.06, 16]} /><meshStandardMaterial color="#e8402f" /></mesh>
      <mesh position={[1.7, 2.35, 0.34]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.02, 12]} /><meshStandardMaterial color="#ffffff" /></mesh>
    </group>
  );
}

export const BUS_SPOT = { id: 'bus-stop', kind: 'bus', ...BUS_STOP, rot: 0.5, r: 1.1, state: 'open' };

// A teleporter pad: a glowing purple disc with a spinning ring above it.
export function TeleporterModel() {
  const ring = useRef(); const glow = useRef();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ring.current) { ring.current.rotation.z = t * 1.6; ring.current.position.y = 1.6 + Math.sin(t * 2) * 0.15; }
    if (glow.current) glow.current.material.opacity = 0.45 + Math.sin(t * 3) * 0.15;
  });
  return (
    <group>
      <mesh position={[0, 0.1, 0]} receiveShadow><cylinderGeometry args={[1.6, 1.75, 0.2, 32]} /><meshStandardMaterial color="#3a2a5a" /></mesh>
      <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.35, 32]} /><meshBasicMaterial color="#b46bff" /></mesh>
      <mesh ref={glow} position={[0, 1.2, 0]}><cylinderGeometry args={[1.3, 1.3, 2.2, 24, 1, true]} /><meshBasicMaterial color="#d6a8ff" transparent opacity={0.45} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh ref={ring} rotation={[Math.PI / 2, 0, 0]} position={[0, 1.6, 0]}><torusGeometry args={[1.1, 0.09, 8, 32]} /><meshStandardMaterial color="#5ad8ff" emissive="#5ad8ff" emissiveIntensity={0.8} /></mesh>
      {[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; return <mesh key={i} position={[Math.sin(a) * 1.55, 0.5, Math.cos(a) * 1.55]} castShadow><boxGeometry args={[0.18, 0.8, 0.18]} /><meshStandardMaterial color="#ffd23d" /></mesh>; })}
    </group>
  );
}
