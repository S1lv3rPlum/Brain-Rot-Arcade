import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { SAUCES } from '../config/catalog.js';
import { OutfitHat, OutfitFace, OutfitNeck, OutfitTop, OutfitBack, footColor } from './Outfit.jsx';
import { bodyFit, section } from './bodyShape.js';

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

// The four starter faces, each with its own look:
//   googly: big wobbly googly eyes (one bigger than the other)
//   shades: dark sunglasses with a shine, and a cool little smirk
//   mewing: half-closed confident eyes, one raised eyebrow, a sharp V jawline
//   grin:   happy squinty eyes and a big open smile with teeth
// Everything sits in front of the eyes' surface (z 0.42 + 0.13) so it shows
// on every body, including the flat toast.
const INK = '#111';
function Googly({ x, r, wob }) {
  return (
    <group position={[x, 0.97, 0.44]}>
      <mesh><sphereGeometry args={[r, 14, 10]} /><meshStandardMaterial color="#fff" roughness={0.2} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.02]}><torusGeometry args={[r, 0.015, 6, 20]} /><meshStandardMaterial color="#ccc" /></mesh>
      <mesh ref={wob} position={[0, -r * 0.35, r * 0.82]}><sphereGeometry args={[r * 0.48, 10, 8]} /><meshStandardMaterial color={INK} /></mesh>
    </group>
  );
}
// surf(y): how far out the body's front is at face height y, so a mouth or
// jaw sits right on the surface of a round nugget or a flat slice of toast.
function Face({ type, surf }) {
  const z = 0.42;
  const pupilL = useRef();
  const pupilR = useRef();
  useFrame((state) => {
    if (type !== 'googly') return;
    // loose pupils that roll around, like real googly eyes
    const t = state.clock.elapsedTime;
    if (pupilL.current) { pupilL.current.position.x = Math.sin(t * 2.3) * 0.06; pupilL.current.position.y = -0.07 + Math.cos(t * 3.1) * 0.04; }
    if (pupilR.current) { pupilR.current.position.x = Math.sin(t * 1.7 + 2) * 0.05; pupilR.current.position.y = -0.06 + Math.cos(t * 2.6 + 1) * 0.035; }
  });
  const eye = (x) => (
    <group position={[x, 0.95, z]}>
      <mesh><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#fff" /></mesh>
      <mesh position={[0, 0, 0.1]}><sphereGeometry args={[0.06, 8, 6]} /><meshStandardMaterial color={INK} /></mesh>
    </group>
  );
  if (type === 'googly') {
    return (
      <group>
        <Googly x={-0.18} r={0.17} wob={pupilL} />
        <Googly x={0.19} r={0.13} wob={pupilR} />
        <mesh position={[0, 0.72, surf(0.72) + 0.02]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.07, 0.025, 6, 10, Math.PI]} /><meshStandardMaterial color={INK} /></mesh>
      </group>
    );
  }
  if (type === 'shades') {
    return (
      <group>
        <group position={[0, 0.95, Math.max(0.56, surf(0.95) + 0.06)]}>
          <mesh position={[-0.17, 0, 0]}><boxGeometry args={[0.3, 0.17, 0.05]} /><meshStandardMaterial color={INK} roughness={0.15} metalness={0.3} /></mesh>
          <mesh position={[0.17, 0, 0]}><boxGeometry args={[0.3, 0.17, 0.05]} /><meshStandardMaterial color={INK} roughness={0.15} metalness={0.3} /></mesh>
          <mesh position={[0, 0.04, 0]}><boxGeometry args={[0.1, 0.04, 0.05]} /><meshStandardMaterial color={INK} /></mesh>
          {/* shine */}
          {[-0.22, 0.12].map((x) => <mesh key={x} position={[x, 0.03, 0.03]} rotation={[0, 0, -0.6]}><boxGeometry args={[0.03, 0.12, 0.01]} /><meshStandardMaterial color="#fff" emissive="#888" /></mesh>)}
        </group>
        {/* little smirk */}
        <mesh position={[0.05, 0.73, surf(0.73) + 0.02]} rotation={[0, 0, 0.25]}><boxGeometry args={[0.16, 0.035, 0.04]} /><meshStandardMaterial color={INK} /></mesh>
      </group>
    );
  }
  if (type === 'mewing') {
    return (
      <group>
        {eye(-0.17)}
        {eye(0.17)}
        {/* heavy lids: half-closed, very confident */}
        {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 1.0, z + 0.04]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.145, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#5a3a2a" /></mesh>)}
        {/* one eyebrow up */}
        <mesh position={[-0.18, 1.13, surf(1.13) + 0.03]} rotation={[0, 0, 0.12]}><boxGeometry args={[0.22, 0.045, 0.04]} /><meshStandardMaterial color={INK} /></mesh>
        <mesh position={[0.17, 1.17, surf(1.17) + 0.03]} rotation={[0, 0, -0.35]}><boxGeometry args={[0.22, 0.045, 0.04]} /><meshStandardMaterial color={INK} /></mesh>
        {/* the jawline: a sharp V */}
        <mesh position={[-0.14, 0.66, surf(0.66) + 0.02]} rotation={[0, 0, -0.55]}><boxGeometry args={[0.32, 0.045, 0.04]} /><meshStandardMaterial color={INK} /></mesh>
        <mesh position={[0.14, 0.66, surf(0.66) + 0.02]} rotation={[0, 0, 0.55]}><boxGeometry args={[0.32, 0.045, 0.04]} /><meshStandardMaterial color={INK} /></mesh>
        {/* lips pressed, tongue on the roof of the mouth */}
        <mesh position={[0, 0.76, surf(0.76) + 0.02]}><boxGeometry args={[0.12, 0.03, 0.04]} /><meshStandardMaterial color={INK} /></mesh>
      </group>
    );
  }
  if (type === 'grin') {
    return (
      <group>
        {/* happy squinty eyes ^ ^ */}
        {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 0.93, surf(0.93) + 0.02]}><torusGeometry args={[0.08, 0.03, 6, 12, Math.PI]} /><meshStandardMaterial color={INK} /></mesh>)}
        {/* big open smile with teeth and a tongue */}
        <group position={[0, 0.78, surf(0.74) + 0.015]}>
          <mesh rotation={[0, 0, Math.PI]}><circleGeometry args={[0.2, 20, 0, Math.PI]} /><meshStandardMaterial color="#3a0a14" side={2} /></mesh>
          <mesh position={[0, -0.025, 0.005]}><boxGeometry args={[0.34, 0.05, 0.01]} /><meshStandardMaterial color="#fff" /></mesh>
          <mesh position={[0, -0.14, 0.008]}><circleGeometry args={[0.07, 12]} /><meshStandardMaterial color="#ff6f91" /></mesh>
        </group>
        {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0.8, surf(0.8) + 0.006]}><circleGeometry args={[0.06, 12]} /><meshStandardMaterial color="#ff8aa8" transparent opacity={0.6} /></mesh>)}
      </group>
    );
  }
  return <group>{eye(-0.17)}{eye(0.17)}</group>;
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
// pose: 0 standing, 1 sitting, 2 swinging
export default function Character({ look, outfit = {}, spin = false, bounce = 0, emote = 0, pose = 0, movingRef = null, ...props }) {
  const g = useRef();
  const armL = useRef();
  const armR = useRef();
  const footL = useRef();
  const footR = useRef();
  const spinA = useRef(0);

  useFrame((state, dt) => {
    if (!g.current) return;
    if (spin) spinA.current += dt * 0.8;
    // Emotes use the wall clock so dancers on different devices move in sync.
    const t = emote ? (Date.now() % 1e6) / 1000 : state.clock.elapsedTime;
    const moving = movingRef ? movingRef.current.moving : bounce > 0;
    let y = moving && bounce ? Math.abs(Math.sin(t * 10)) * 0.12 * bounce : 0;
    let rz = 0;
    let rx = 0;
    let ry = spinA.current;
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
      case 7: { const s = Math.sin(t * 9); aL = 0.5 + s * 0.6; aR = -0.5 + s * 0.6; rz = -s * 0.15; fL = s * 0.1; fR = -s * 0.1; break; } // floss
      case 8: ry += (t * 9) % (Math.PI * 2); aL = 1.4; aR = -1.4; break; // spin
      case 9: { const k = Math.floor(t * 4) % 2; aL = k ? 1.5 : 0.2; aR = k ? -0.2 : -1.5; rz = k ? 0.08 : -0.08; y = 0.02; break; } // robot
      case 10: { const s = Math.abs(Math.sin(t * 10)); aL = 1.1 - s * 0.6; aR = -1.1 + s * 0.6; break; } // clap
      case 11: rx = 0.25; aL = 2.2 + Math.sin(t * 14) * 0.1; aR = -2.2 - Math.sin(t * 14) * 0.1; y = Math.sin(t * 14) * 0.02; break; // cry
      case 12: aL = 2.4; aR = -2.4; y = Math.abs(Math.sin(t * 4)) * 0.1; break; // heart hands
      case 13: rz = 0.25 + Math.sin(t * 2) * 0.05; aL = 0.1; aR = -0.1; y = Math.sin(t * 2) * 0.02; break; // sleep
      case 14: { const s = Math.abs(Math.sin(t * 6)); aL = 0.3 + s * 2.4; aR = -0.3 - s * 2.4; fL = -s * 0.15; fR = s * 0.15; y = s * 0.25; break; } // jumping jacks
      default: break;
    }
    // sitting: feet forward, hands in the lap; swinging rocks back and forth
    let fy = 0;
    if (pose) {
      y = 0; fL = 0.24; fR = 0.24; fy = 0.06; if (!emote) { aL = 0.12; aR = -0.12; }
      if (pose === 2) { rx = Math.sin(t * 2.4) * 0.35; fL += Math.sin(t * 2.4) * 0.1; fR = fL; }
    }
    g.current.position.y = y;
    g.current.rotation.z = rz;
    g.current.rotation.x = rx;
    g.current.rotation.y = ry;
    if (armL.current) armL.current.rotation.z = -aL; // positive angles swing the arm outward
    if (armR.current) armR.current.rotation.z = -aR;
    if (footL.current) { footL.current.position.z = 0.05 + fL; footL.current.position.y = 0.08 + fy; }
    if (footR.current) { footR.current.position.z = 0.05 + fR; footR.current.position.y = 0.08 + fy; }
  });
  if (!look) return null;
  // Faces, hats, and clothes were drawn for the nugget; fit moves and
  // stretches them onto whichever body this is.
  const fit = bodyFit(look.body);
  // the body's front, in the face's own coordinates (eyes are drawn at height 0.95)
  const surf = (y) => Math.max(0.3, section(fit.shape, fit.eyeY + y - 0.95).z - (fit.eye.z - 0.5));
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
          <Face type={look.face} surf={surf} />
          {o.face && <OutfitFace id={o.face} surf={surf} />}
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
