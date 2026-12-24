import { BusStopModel, TeleporterModel } from './Decades.jsx';
import { useMemo } from 'react';
import * as THREE from 'three';
import { tileUrl } from '../icons/places.js';
import HouseExterior from '../house/HouseExterior.jsx';

// A signpost with the place's icon, so kids can spot each building from afar.
function SignPost({ id, color, position }) {
  const texture = useMemo(() => {
    const t = new THREE.TextureLoader().load(tileUrl(id, color, 256));
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [id, color]);
  return (
    <group position={position}>
      <mesh position={[0, 1, 0]} castShadow><cylinderGeometry args={[0.08, 0.08, 2, 8]} /><meshStandardMaterial color="#6b4a2a" /></mesh>
      <mesh position={[0, 2.35, 0]}><boxGeometry args={[1.5, 1.5, 0.08]} /><meshStandardMaterial color="#1b0b3a" /></mesh>
      <mesh position={[0, 2.35, 0.05]}><planeGeometry args={[1.4, 1.4]} /><meshBasicMaterial map={texture} transparent /></mesh>
    </group>
  );
}

// Placeholder 3D buildings. Each one faces the plaza. Games, shops, and houses
// each get their own simple look; themed models (giant fry box, arcade
// cabinet, and so on) replace these over time.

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
      <mesh position={[0, 0.7, 2.9]}><boxGeometry args={[5, 0.25, 0.04]} /><meshStandardMaterial color="#ffcc00" emissive="#664400" /></mesh>
      {[-1.8, 1.8].map((x) => (
        <mesh key={x} position={[x, 0.4, 3.2]}><coneGeometry args={[0.3, 0.8, 8]} /><meshStandardMaterial color="#ff7a1a" /></mesh>
      ))}
    </group>
  );
}

function GameHall({ color, test }) {
  return (
    <group>
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow><boxGeometry args={[4.2, 3.6, 4.2]} /><meshStandardMaterial color={color} flatShading /></mesh>
      <mesh position={[0, 4.2, 0]} castShadow><coneGeometry args={[3.3, 1.6, 4]} /><meshStandardMaterial color="#ffffff" flatShading /></mesh>
      <mesh position={[0, 1, 2.12]}><boxGeometry args={[1.2, 2, 0.1]} /><meshStandardMaterial color="#1b0b3a" /></mesh>
      <mesh position={[0, 0.03, 3.4]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1, 24]} /><meshStandardMaterial color="#3cf0b4" emissive="#1a8060" /></mesh>
      {test && <mesh position={[1.6, 3.2, 2.2]}><boxGeometry args={[1.4, 0.7, 0.1]} /><meshStandardMaterial color="#ff7a1a" emissive="#552200" /></mesh>}
    </group>
  );
}

// "Future game!" sign, drawn once and shared by every empty lot.
let futureSign;
function futureSignTexture() {
  if (futureSign) return futureSign;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f3e6c4';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#5a3a1a';
  g.textAlign = 'center';
  g.font = '900 44px "Lilita One", Arial, sans-serif';
  g.fillText('FUTURE', 128, 56);
  g.fillText('GAME!', 128, 104);
  futureSign = new THREE.CanvasTexture(c);
  futureSign.colorSpace = THREE.SRGBColorSpace;
  return futureSign;
}

// Empty lot for a future game: a sign and a few cones on a dirt pad.
function FutureLot() {
  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[2.6, 20]} /><meshStandardMaterial color="#b89a6a" /></mesh>
      <mesh position={[0, 0.7, 1.6]}><boxGeometry args={[0.12, 1.4, 0.12]} /><meshStandardMaterial color="#7a5a2a" /></mesh>
      <mesh position={[0, 1.5, 1.6]}><boxGeometry args={[1.8, 0.9, 0.08]} /><meshStandardMaterial color="#f3e6c4" /></mesh>
      <mesh position={[0, 1.5, 1.645]}><planeGeometry args={[1.7, 0.85]} /><meshStandardMaterial map={futureSignTexture()} /></mesh>
      {[[-1.6, 0.6], [1.6, 0.6], [-1.2, -1.4], [1.2, -1.4]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.3, z]}><coneGeometry args={[0.22, 0.6, 10]} /><meshStandardMaterial color="#ff7a1a" /></mesh>
      ))}
    </group>
  );
}

function Shop({ color, id }) {
  if (id === 'event-stage') {
    return (
      <group>
        <mesh position={[0, 0.4, 0]} receiveShadow castShadow><cylinderGeometry args={[3.2, 3.4, 0.8, 24, 1, false, -Math.PI / 2, Math.PI]} /><meshStandardMaterial color={color} /></mesh>
        <mesh position={[0, 2.6, -1.6]} castShadow><boxGeometry args={[6, 4.4, 0.3]} /><meshStandardMaterial color="#2c1460" /></mesh>
        {[-2.4, 2.4].map((x) => <mesh key={x} position={[x, 3.6, -1]}><sphereGeometry args={[0.3, 10, 8]} /><meshStandardMaterial color="#fff6b0" emissive="#aa9a30" /></mesh>)}
      </group>
    );
  }
  if (id === 'hall-of-fame') {
    return (
      <group>
        <mesh position={[0, 0.3, 0]} receiveShadow><boxGeometry args={[5, 0.6, 4]} /><meshStandardMaterial color="#e8e2d0" /></mesh>
        {[-1.8, -0.6, 0.6, 1.8].map((x) => <mesh key={x} position={[x, 2, 1.6]} castShadow><cylinderGeometry args={[0.25, 0.25, 2.8, 10]} /><meshStandardMaterial color="#f7f3e8" /></mesh>)}
        <mesh position={[0, 2, -0.4]} castShadow><boxGeometry args={[4.6, 3.4, 3]} /><meshStandardMaterial color="#f7f3e8" /></mesh>
        <mesh position={[0, 4.1, 0.2]} castShadow><coneGeometry args={[3.4, 1.2, 4]} /><meshStandardMaterial color={color} metalness={0.4} roughness={0.4} /></mesh>
      </group>
    );
  }
  // Classic shopfront with a striped awning.
  return (
    <group>
      <mesh position={[0, 1.6, 0]} castShadow receiveShadow><boxGeometry args={[4.4, 3.2, 3.6]} /><meshStandardMaterial color="#fff4e0" flatShading /></mesh>
      <mesh position={[0, 3.45, 0]} castShadow><boxGeometry args={[4.6, 0.5, 3.8]} /><meshStandardMaterial color={color} /></mesh>
      {[-1.65, -0.55, 0.55, 1.65].map((x, i) => (
        <mesh key={x} position={[x, 2.75, 2.2]} rotation={[0.5, 0, 0]}><boxGeometry args={[1.1, 0.06, 1.2]} /><meshStandardMaterial color={i % 2 ? '#ffffff' : color} /></mesh>
      ))}
      <mesh position={[0, 1, 1.82]}><boxGeometry args={[1.2, 2, 0.08]} /><meshStandardMaterial color="#5a3a1a" /></mesh>
      <mesh position={[-1.4, 1.5, 1.82]}><boxGeometry args={[1, 1, 0.06]} /><meshStandardMaterial color="#bfe8ff" emissive="#224455" /></mesh>
      <mesh position={[1.4, 1.5, 1.82]}><boxGeometry args={[1, 1, 0.06]} /><meshStandardMaterial color="#bfe8ff" emissive="#224455" /></mesh>
    </group>
  );
}

function House({ owner, mine, mailFlag }) {
  return (
    <group>
      <HouseExterior house={owner?.house} color={owner?.character?.color} locked={!!owner?.doorLocked} mailFlag={mailFlag} statue={owner ? owner.statue || null : undefined} />
      {/* a gold star over your own house so you can find it */}
      {mine && <mesh position={[0, 0.05, 3.6]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.35, 5]} /><meshBasicMaterial color="#ffcc33" /></mesh>}
    </group>
  );
}

// The plaza Suggestion Box: a big friendly mailbox with a lightbulb on top.
function SuggestionBoxModel() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow><boxGeometry args={[0.2, 1, 0.2]} /><meshStandardMaterial color="#555" /></mesh>
      <mesh position={[0, 1.35, 0]} castShadow><boxGeometry args={[1.2, 0.8, 0.9]} /><meshStandardMaterial color="#3d6bff" flatShading /></mesh>
      <mesh position={[0, 1.75, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.45, 0.45, 1.2, 16, 1, false, 0, Math.PI]} /><meshStandardMaterial color="#3d6bff" flatShading /></mesh>
      <mesh position={[0, 1.45, 0.46]}><boxGeometry args={[0.7, 0.1, 0.02]} /><meshStandardMaterial color="#1b0b3a" /></mesh>
      <mesh position={[0.65, 1.55, 0.1]}><boxGeometry args={[0.06, 0.6, 0.12]} /><meshStandardMaterial color="#ffcc33" /></mesh>
      <mesh position={[0, 2.55, 0]}><sphereGeometry args={[0.28, 14, 10]} /><meshStandardMaterial color="#fff6b0" emissive="#ffdd33" emissiveIntensity={0.9} /></mesh>
      <mesh position={[0, 2.25, 0]}><cylinderGeometry args={[0.12, 0.14, 0.18, 10]} /><meshStandardMaterial color="#999" metalness={0.6} /></mesh>
    </group>
  );
}

export default function Building({ spot, mine, mailFlag }) {
  if (spot.state === 'none') return null;
  if (spot.kind === 'box') return <group position={[spot.x, 0, spot.z]} rotation={[0, spot.rot, 0]}><SuggestionBoxModel /></group>;
  if (spot.kind === 'bus') return <group position={[spot.x, 0, spot.z]} rotation={[0, spot.rot, 0]}><BusStopModel /></group>;
  if (spot.kind === 'tele') return <group position={[spot.x, 0, spot.z]}><TeleporterModel /></group>;
  let body;
  if (spot.kind === 'house') body = <House owner={spot.owner} mine={mine} mailFlag={mailFlag} />;
  else if (spot.state === 'future') body = <FutureLot />;
  else if (spot.state === 'construction') body = <Scaffold color={spot.kind === 'game' ? spot.game.color : spot.shop.color} />;
  else if (spot.kind === 'shop') body = <Shop color={spot.shop.color} id={spot.shop.id} />;
  else body = <GameHall color={spot.game.color} test={spot.state === 'test'} />;
  const showSign = spot.kind !== 'house' && spot.state !== 'future';
  const color = spot.kind === 'game' ? spot.game?.color : spot.shop?.color;
  const signAt = spot.id === 'event-stage' ? [3.8, 0, 1.2] : [2.9, 0, 2.9];
  return (
    <group position={[spot.x, 0, spot.z]} rotation={[0, spot.rot, 0]}>
      {body}
      {showSign && <SignPost id={spot.id} color={color} position={signAt} />}
    </group>
  );
}
