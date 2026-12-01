import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SAUCES } from '../config/catalog.js';
import { OutfitHat, OutfitFace, OutfitNeck, OutfitTop, OutfitBack, footColor } from './Outfit.jsx';
import { bodyFit } from './bodyShape.js';

// A chunky low-poly character built from simple shapes.
// look = { body, face, color, sauce, hat }
function Body({ type, color, golden }) {
  const mat = golden
    ? <meshStandardMaterial color="#ffcc33" metalness={0.7} roughness={0.25} emissive="#553300" flatShading />
    : <meshStandardMaterial color={color} flatShading roughness={0.8} />;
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

function Arm({ side, armRef, color }) {
  return (
    <group ref={armRef} position={[side * 0.01, 0, 0]}>
      <mesh position={[side * 0.1, -0.22, 0]}>
        <capsuleGeometry args={[0.09, 0.34, 4, 8]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
    </group>
  );
}

// Emote numbers match EMOTES in catalog.js (1-based):
// 1 wave, 2 dance, 3 high-five, 4 griddy, 5 mewing, 6 laugh.
export default function Character({ look, outfit = {}, spin = false, bounce = 0, emote = 0, movingRef = null, ...props }) {
  const g = useRef();
  const armL = useRef();
  const armR = useRef();
  const footL = useRef();
  const footR = useRef();

  useFrame((state, dt) => {
    if (!g.current) return;
    if (spin) g.current.rotation.y += dt * 0.8;
    // Emotes use the wall clock so dancers on different devices move in sync.
    const t = emote ? (Date.now() % 1e6) / 1000 : state.clock.elapsedTime;
    const moving = movingRef ? movingRef.current.moving : bounce > 0;
    let y = moving && bounce ? Math.abs(Math.sin(t * 10)) * 0.12 * bounce : 0;
    let rz = 0;
    let rx = 0;
    let aL = 0.25; // arm angle out from the body (0 = straight down)
    let aR = -0.25;
    let fL = 0;
    let fR = 0;
    if (moving) { aL = 0.25 + Math.sin(t * 10) * 0.3; aR = -0.25 + Math.sin(t * 10) * 0.3; }
    switch (emote) {
      case 1: aR = -2.6 + Math.sin(t * 12) * 0.4; break;
      case 2: rz = Math.sin(t * 12) * 0.25; aL = 1.2 + Math.sin(t * 12) * 0.6; aR = -1.2 + Math.sin(t * 12) * 0.6; break;
      case 3: aL = 2.8; aR = -2.8; y = Math.abs(Math.sin(t * 7)) * 0.35; break;
      case 4: fL = Math.sin(t * 16) * 0.18; fR = -fL; rz = Math.sin(t * 8) * 0.12; aL = 0.6 + Math.sin(t * 16) * 0.8; aR = -0.6 + Math.sin(t * 16) * 0.8; break;
      case 5: rx = -0.3; aL = 0.9; aR = -0.9; y = Math.sin(t * 3) * 0.03; break;
      case 6: y = Math.abs(Math.sin(t * 22)) * 0.08; rx = -0.15; aL = 0.5 + Math.sin(t * 22) * 0.15; aR = -0.5 - Math.sin(t * 22) * 0.15; break;
      default: break;
    }
    g.current.position.y = y;
    g.current.rotation.z = rz;
    g.current.rotation.x = rx;
    if (armL.current) armL.current.rotation.z = -aL; // positive angles swing the arm outward
    if (armR.current) armR.current.rotation.z = -aR;
    if (footL.current) footL.current.position.z = 0.05 + fL;
    if (footR.current) footR.current.position.z = 0.05 + fR;
  });
  if (!look) return null;
  // Faces, hats, and clothes were drawn for the nugget; fit moves and
  // stretches them onto whichever body this is.
  const fit = bodyFit(look.body);
  const sx = fit.shoulder.x + 0.02;
  const o = outfit || {};
  const feet = footColor(o.feet);
  const footMat = (side) => (feet === 'rainbow'
    ? <meshStandardMaterial color={side < 0 ? '#ff5c8a' : '#3cf0b4'} emissive={side < 0 ? '#551122' : '#115533'} />
    : <meshStandardMaterial color={feet || '#2c1460'} metalness={o.feet === 'knight-boots' ? 0.6 : 0} roughness={0.5} />);
  return (
    <group {...props}>
      <group ref={g}>
        <Body type={look.body} color={look.color} golden={o.body === 'golden-glow'} />
        <group position={[0, fit.eyeY - 0.95, fit.eye.z - 0.5]}>
          <Face type={look.face} />
          {o.face && <OutfitFace id={o.face} />}
        </group>
        <group position={[0, fit.top - 1.32, 0]}><Sauce type={look.sauce} /></group>
        <group position={[0, fit.hatY, 0]} scale={fit.hatScale}>
          <group position={[0, -1.28, 0]}>{o.hat ? <OutfitHat id={o.hat} /> : <Hat type={look.hat} />}</group>
        </group>
        {o.neck && <group position={[0, fit.neckY - 0.62, 0]}><OutfitNeck id={o.neck} sec={fit.neck} /></group>}
        {o.top && <OutfitTop id={o.top} fit={fit} />}
        {o.back && <group position={[0, fit.shape.c - 0.75, 0.48 - fit.chestMax.z]}><OutfitBack id={o.back} /></group>}
        <group position={[-sx, fit.shoulderY, 0]}><Arm side={-1} armRef={armL} color={look.color} /></group>
        <group position={[sx, fit.shoulderY, 0]}><Arm side={1} armRef={armR} color={look.color} /></group>
        {/* little feet */}
        <mesh ref={footL} position={[-0.22, 0.08, 0.05]}><boxGeometry args={[0.2, o.feet === 'knight-boots' ? 0.26 : 0.16, 0.3]} />{footMat(-1)}</mesh>
        <mesh ref={footR} position={[0.22, 0.08, 0.05]}><boxGeometry args={[0.2, o.feet === 'knight-boots' ? 0.26 : 0.16, 0.3]} />{footMat(1)}</mesh>
      </group>
    </group>
  );
}
