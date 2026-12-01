import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

const COLORS = ['#ff5c8a', '#3cf0b4', '#ffcc33', '#7aa7ff', '#c04dff'];

// Disco beams and a pulsing floor on the Event Stage. Brighter during a party.
export default function StageFX({ spot, party }) {
  const beams = useRef();
  const floor = useRef();
  useFrame(() => {
    const t = Date.now() / 1000;
    if (beams.current) beams.current.rotation.y = t * (party ? 1.4 : 0.5);
    if (floor.current) {
      const beat = (t * 2) % 1; // 120 beats a minute, same on every device
      floor.current.material.emissiveIntensity = (party ? 0.9 : 0.35) * (1 - beat);
      floor.current.material.emissive.set(COLORS[Math.floor(t * 2) % COLORS.length]);
    }
  });
  return (
    <group position={[spot.x, 0, spot.z]} rotation={[0, spot.rot, 0]}>
      <mesh ref={floor} position={[0, 0.81, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3.1, 32, -Math.PI, Math.PI]} />
        <meshStandardMaterial color="#2c1460" emissive="#ff5c8a" emissiveIntensity={0.3} transparent opacity={0.85} />
      </mesh>
      <group ref={beams} position={[0, 4.2, 0.6]}>
        {COLORS.map((c, i) => {
          const a = (i / COLORS.length) * Math.PI * 2;
          return (
            <mesh key={c} position={[Math.sin(a) * 0.6, -1.6, Math.cos(a) * 0.6]} rotation={[Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45]}>
              <coneGeometry args={[0.5, 3.2, 12, 1, true]} />
              <meshBasicMaterial color={c} transparent opacity={party ? 0.28 : 0.12} depthWrite={false} side={2} />
            </mesh>
          );
        })}
        <mesh><sphereGeometry args={[0.3, 12, 10]} /><meshStandardMaterial color="#ffffff" metalness={1} roughness={0.15} /></mesh>
      </group>
    </group>
  );
}
