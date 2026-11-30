// A placeholder building per game. Open buildings are solid and colorful;
// coming-soon ones are construction sites. Each game gets its own themed
// model later (giant fry box, arcade cabinet, and so on).

function Scaffold({ color }) {
  const poles = [];
  for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) poles.push([x, z]);
  return (
    <group>
      <mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[3.6, 2.4, 3.6]} /><meshStandardMaterial color={color} transparent opacity={0.35} /></mesh>
      {poles.map(([x, z], i) => (
        <mesh key={i} position={[x, 2.5, z]}><cylinderGeometry args={[0.08, 0.08, 5, 6]} /><meshStandardMaterial color="#c9c9d6" /></mesh>
      ))}
      {[1.5, 3.2, 4.8].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 2.2]}><boxGeometry args={[4.5, 0.12, 0.12]} /><meshStandardMaterial color="#c9c9d6" /></mesh>
          <mesh position={[0, y, -2.2]}><boxGeometry args={[4.5, 0.12, 0.12]} /><meshStandardMaterial color="#c9c9d6" /></mesh>
        </group>
      ))}
      {/* caution tape */}
      <mesh position={[0, 0.7, 2.9]}><boxGeometry args={[5, 0.25, 0.04]} /><meshStandardMaterial color="#ffcc00" emissive="#664400" /></mesh>
      {[-1.8, 1.8].map((x) => (
        <mesh key={x} position={[x, 0.4, 3.2]}><coneGeometry args={[0.3, 0.8, 8]} /><meshStandardMaterial color="#ff7a1a" /></mesh>
      ))}
    </group>
  );
}

function Open({ color, test }) {
  return (
    <group>
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow><boxGeometry args={[4.2, 3.6, 4.2]} /><meshStandardMaterial color={color} flatShading /></mesh>
      <mesh position={[0, 4.2, 0]} castShadow><coneGeometry args={[3.3, 1.6, 4]} /><meshStandardMaterial color="#ffffff" flatShading /></mesh>
      <mesh position={[0, 1, 2.12]}><boxGeometry args={[1.2, 2, 0.1]} /><meshStandardMaterial color="#1b0b3a" /></mesh>
      {/* glowing doorstep pad */}
      <mesh position={[0, 0.03, 3.4]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1, 24]} /><meshStandardMaterial color="#3cf0b4" emissive="#1a8060" /></mesh>
      {test && (
        <group position={[1.6, 3.2, 2.2]}>
          <mesh><boxGeometry args={[1.4, 0.7, 0.1]} /><meshStandardMaterial color="#ff7a1a" emissive="#552200" /></mesh>
        </group>
      )}
    </group>
  );
}

export default function Building({ spot, state }) {
  if (state === 'none') return null;
  return (
    <group position={[spot.x, 0, spot.z]} rotation={[0, spot.rot, 0]}>
      {state === 'construction' ? <Scaffold color={spot.game.color} /> : <Open color={spot.game.color} test={state === 'test'} />}
    </group>
  );
}
