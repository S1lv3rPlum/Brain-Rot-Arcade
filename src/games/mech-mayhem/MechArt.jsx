// 3D drawings for Mech Mayhem: your mech (any parts, any paint), the robots,
// and the giant bosses. Simple shapes, bright colors.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const M = ({ c, ...p }) => <meshLambertMaterial color={c} {...p} />;

// the body's paint job as a texture: main color + pattern in the accent color
function paintTexture(main, accent, pattern) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = main; x.fillRect(0, 0, 128, 128);
  x.fillStyle = accent;
  if (pattern === 'stripes') { x.fillRect(44, 0, 14, 128); x.fillRect(70, 0, 14, 128); }
  if (pattern === 'checks') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) x.fillRect(i * 16, j * 16, 16, 16);
  if (pattern === 'camo') { x.globalAlpha = 0.8; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse((i * 47) % 128, (i * 83) % 128, 16, 10, i, 0, 7); x.fill(); } x.globalAlpha = 1; }
  if (pattern === 'stars') { x.font = '28px sans-serif'; for (let i = 0; i < 6; i++) x.fillText('★', (i * 41) % 110, 30 + ((i * 37) % 100)); }
  if (pattern === 'flames') { x.beginPath(); x.moveTo(0, 128); for (let i = 0; i <= 8; i++) x.lineTo(i * 16, i % 2 ? 50 : 80); x.lineTo(128, 128); x.fill(); x.fillStyle = '#ffd23d'; x.beginPath(); x.moveTo(0, 128); for (let i = 0; i <= 8; i++) x.lineTo(i * 16, i % 2 ? 80 : 100); x.lineTo(128, 128); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function emojiTexture(e) {
  const c = document.createElement('canvas'); c.width = 96; c.height = 96;
  const x = c.getContext('2d');
  x.font = '76px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 48, 54);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Weapon({ id, accent }) {
  switch (id) {
    case 'blaster': return <group><mesh position={[0, 0, 0.7]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.2, 1.4, 10]} /><M c="#5a6070" /></mesh><mesh position={[0, 0, 1.45]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.15, 10]} /><M c={accent} /></mesh></group>;
    case 'rockets': return <group position={[0, 0.1, 0.3]}><mesh><boxGeometry args={[0.8, 0.7, 0.9]} /><M c="#5a6070" /></mesh>{[[-0.2, 0.17], [0.2, 0.17], [-0.2, -0.17], [0.2, -0.17]].map(([a, b], i) => <mesh key={i} position={[a, b, 0.46]}><circleGeometry args={[0.12, 10]} /><meshBasicMaterial color="#ff5c5c" /></mesh>)}</group>;
    case 'laser': return <group><mesh position={[0, 0, 0.8]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.12, 0.25, 1.6, 10]} /><M c="#c0c8d8" /></mesh><mesh position={[0, 0, 1.65]}><sphereGeometry args={[0.16, 10, 8]} /><meshBasicMaterial color="#ff3c6a" /></mesh></group>;
    case 'plasma': return <group><mesh position={[0, 0, 0.6]}><sphereGeometry args={[0.5, 14, 10]} /><M c="#5a6070" /></mesh><mesh position={[0, 0, 1.1]}><sphereGeometry args={[0.28, 12, 10]} /><meshBasicMaterial color="#b07aff" /></mesh></group>;
    case 'homing': return <group position={[0, 0.1, 0.4]}><mesh><boxGeometry args={[0.6, 0.6, 1.1]} /><M c="#4a5060" /></mesh>{[-0.14, 0.14].map((a) => <mesh key={a} position={[a, 0.35, 0.1]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.1, 0.5, 8]} /><M c="#fff" /></mesh>)}</group>;
    default: return null;
  }
}

// Legs that actually step (walker, spider), roll (treads) or bob (hover).
// anim.current = { t, moving }
function Legs({ id, main, anim }) {
  const legs = useRef([]); const wheels = useRef([]); const hover = useRef(); const hip = useRef();
  useFrame((_, dt) => {
    const { t, moving } = anim.current;
    const sw = moving ? Math.sin(t * 9) * 0.55 : 0;
    legs.current.forEach((l, i) => { if (l) l.rotation.x = (id === 'spider' ? 0.5 : 0) + (i % 2 ? sw : -sw) * (id === 'spider' ? 0.5 : 1); });
    if (hip.current) hip.current.position.y = moving ? Math.abs(Math.sin(t * 9)) * 0.12 : 0;
    wheels.current.forEach((w) => { if (w && moving) w.rotation.x += dt * 8; });
    if (hover.current) hover.current.position.y = 0.6 + Math.sin(t * 4) * 0.12;
  });
  if (id === 'treads') return <group>{[-0.9, 0.9].map((x) => <group key={x} position={[x, 0.45, 0]}><mesh><boxGeometry args={[0.6, 0.9, 2.4]} /><M c="#2a2433" /></mesh>{[-0.8, 0, 0.8].map((z, i) => <mesh key={z} ref={(el) => { wheels.current[(x > 0 ? 3 : 0) + i] = el; }} position={[x > 0 ? 0.31 : -0.31, 0, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.32, 0.32, 0.05, 6]} /><M c="#8a96a0" /></mesh>)}</group>)}<mesh position={[0, 1, 0]}><boxGeometry args={[1.4, 0.4, 1.6]} /><M c={main} /></mesh></group>;
  if (id === 'hover') return <group ref={hover} position={[0, 0.6, 0]}><mesh><cylinderGeometry args={[1.3, 0.9, 0.5, 16]} /><M c={main} /></mesh><mesh position={[0, -0.3, 0]}><cylinderGeometry args={[0.9, 0.6, 0.15, 16]} /><meshBasicMaterial color="#5ad8ff" /></mesh></group>;
  if (id === 'spider') return <group position={[0, 0.9, 0]}><group ref={hip}>{[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; return <group key={i} rotation={[0, a, 0]}><group ref={(el) => { legs.current[i] = el; }} rotation={[0.5, 0, 0]}><mesh position={[0, 0.05, 0.9]}><boxGeometry args={[0.22, 0.22, 1.4]} /><M c="#3a3a4a" /></mesh><mesh position={[0, -0.5, 1.55]}><boxGeometry args={[0.2, 1, 0.2]} /><M c="#3a3a4a" /></mesh></group></group>; })}<mesh><sphereGeometry args={[0.6, 12, 10]} /><M c={main} /></mesh></group></group>;
  return <group ref={hip}>{[-0.5, 0.5].map((x, i) => <group key={x} ref={(el) => { legs.current[i] = el; }} position={[x, 1.6, 0]}><mesh position={[0, -0.6, 0]}><boxGeometry args={[0.4, 1.2, 0.5]} /><M c="#3a3a4a" /></mesh><mesh position={[0, -1.3, 0.15]}><boxGeometry args={[0.6, 0.25, 0.9]} /><M c={main} /></mesh></group>)}</group>;
}

// A mech. pose: { yaw, aim, t, moving, shield, hurt } (read each frame from a ref when live)
export function Mech({ build, poseRef, scale = 1 }) {
  const root = useRef(); const top = useRef(); const shield = useRef(); const flame = useRef();
  const p = build.paint;
  const skin = useMemo(() => paintTexture(p.main, p.accent, p.pattern), [p.main, p.accent, p.pattern]);
  const decal = useMemo(() => emojiTexture(p.decal), [p.decal]);
  const legsY = build.legs === 'treads' ? 1.2 : build.legs === 'hover' ? 1.1 : build.legs === 'spider' ? 1.3 : 1.7;
  const bw = build.body === 'titan' ? 2.1 : build.body === 'scout' ? 1.4 : 1.75;
  const bh = build.body === 'titan' ? 1.5 : build.body === 'scout' ? 1 : 1.25;
  const tRef = useRef(0);
  const anim = useRef({ t: 0, moving: false, x: 0, z: 0 });
  useFrame((_, dt) => {
    tRef.current += dt;
    const ps = poseRef?.current;
    const a = anim.current;
    a.t = tRef.current;
    if (!ps) { root.current.rotation.y = tRef.current * 0.6; a.moving = true; return; }
    // walking if it moved since last frame
    a.moving = Math.hypot(ps.x - a.x, ps.z - a.z) > dt * 0.8; a.x = ps.x; a.z = ps.z;
    root.current.position.set(ps.x, ps.y || 0, ps.z);
    root.current.rotation.y = ps.yaw;
    top.current.rotation.y = (ps.aim ?? ps.yaw) - ps.yaw;
    shield.current.visible = (ps.shieldT || 0) > 0;
    if (flame.current) flame.current.visible = (ps.y || 0) > 0.1;
    root.current.visible = ps.alive !== false;
  });
  return (
    <group ref={root} scale={scale}>
      <Legs id={build.legs} main={p.main} anim={anim} />
      <group ref={top} position={[0, legsY, 0]}>
        <mesh position={[0, bh / 2 + 0.1, 0]}><boxGeometry args={[bw, bh, bw * 0.9]} /><meshLambertMaterial map={skin} /></mesh>
        <mesh position={[0, bh + 0.35, 0.25]}><boxGeometry args={[bw * 0.55, 0.5, bw * 0.45]} /><M c={p.accent} /></mesh>
        <mesh position={[0, bh + 0.38, 0.25 + bw * 0.23]}><planeGeometry args={[bw * 0.45, 0.3]} /><meshBasicMaterial color="#9fe8ff" /></mesh>
        <mesh position={[0, bh * 0.45, bw * 0.45 + 0.01]}><planeGeometry args={[0.7, 0.7]} /><meshBasicMaterial map={decal} transparent /></mesh>
        <group position={[-(bw / 2 + 0.35), bh * 0.6, 0]}><Weapon id={build.left} accent={p.accent} /></group>
        <group position={[bw / 2 + 0.35, bh * 0.6, 0]}><Weapon id={build.right} accent={p.accent} /></group>
        {build.gadget === 'jets' && <group position={[0, bh * 0.5, -bw * 0.5]}>{[-0.35, 0.35].map((x) => <mesh key={x} position={[x, 0, -0.1]}><cylinderGeometry args={[0.2, 0.25, 0.9, 10]} /><M c="#8a96a0" /></mesh>)}<mesh ref={flame} position={[0, -0.7, -0.1]} rotation={[Math.PI, 0, 0]} visible={false}><coneGeometry args={[0.35, 0.8, 8]} /><meshBasicMaterial color="#ffb02e" /></mesh></group>}
        {build.gadget === 'repair' && <mesh position={[bw * 0.6, bh + 0.9, -0.3]}><boxGeometry args={[0.4, 0.2, 0.4]} /><M c="#3cbf6a" /></mesh>}
        {build.gadget === 'shield' && <mesh position={[0, bh + 0.7, -0.4]}><cylinderGeometry args={[0.05, 0.05, 0.8, 6]} /><M c="#5ad8ff" /></mesh>}
      </group>
      <mesh ref={shield} position={[0, 1.8, 0]} visible={false}><sphereGeometry args={[2.4, 20, 14]} /><meshBasicMaterial color="#5ad8ff" transparent opacity={0.25} depthWrite={false} /></mesh>
    </group>
  );
}

// ---------------- robots and bosses ----------------
export function BotModel({ kind }) {
  switch (kind) {
    case 'drone': return <group><mesh><sphereGeometry args={[0.6, 12, 10]} /><M c="#c0c8d8" /></mesh><mesh position={[0, 0, 0.5]}><sphereGeometry args={[0.22, 10, 8]} /><meshBasicMaterial color="#ff3c3c" /></mesh><mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.8, 0.06, 6, 16]} /><M c="#5a6070" /></mesh></group>;
    case 'walker': return <group><mesh position={[0, 1.6, 0]}><boxGeometry args={[1.3, 1, 1.1]} /><M c="#8a6cff" /></mesh><mesh position={[0, 1.7, 0.56]}><planeGeometry args={[0.8, 0.25]} /><meshBasicMaterial color="#ff3c3c" /></mesh>{[-0.4, 0.4].map((x) => <mesh key={x} position={[x, 0.6, 0]}><boxGeometry args={[0.3, 1.2, 0.4]} /><M c="#4a4a5a" /></mesh>)}<mesh position={[0.8, 1.6, 0.4]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.12, 0.12, 0.9, 8]} /><M c="#4a4a5a" /></mesh></group>;
    case 'roller': return <group position={[0, 0.8, 0]}><mesh><sphereGeometry args={[0.8, 14, 10]} /><M c="#ff8a2a" /></mesh>{[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.cos(i) * 0.8, Math.sin(i * 2) * 0.5, Math.sin(i) * 0.8]}><coneGeometry args={[0.12, 0.35, 6]} /><M c="#2a2433" /></mesh>)}<mesh position={[0, 0.2, 0.75]}><sphereGeometry args={[0.15, 8, 8]} /><meshBasicMaterial color="#ff3c3c" /></mesh></group>;
    case 'tank': return <group><mesh position={[0, 0.6, 0]}><boxGeometry args={[2.4, 1, 3]} /><M c="#5a7a4a" /></mesh><mesh position={[0, 1.4, 0]}><boxGeometry args={[1.4, 0.7, 1.4]} /><M c="#6a8a5a" /></mesh><mesh position={[0, 1.4, 1.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 1.6, 10]} /><M c="#3a4a30" /></mesh></group>;
    case 'megabot': return (
      <group scale={2.2}>
        <mesh position={[0, 2.3, 0]}><boxGeometry args={[2, 1.6, 1.4]} /><M c="#c0503a" /></mesh>
        <mesh position={[0, 3.5, 0]}><boxGeometry args={[1.1, 0.8, 1]} /><M c="#8a96a0" /></mesh>
        <mesh position={[0, 3.55, 0.51]}><planeGeometry args={[0.9, 0.25]} /><meshBasicMaterial color="#ffd23d" /></mesh>
        {[-1.4, 1.4].map((x) => <mesh key={x} position={[x, 2.3, 0.3]}><boxGeometry args={[0.6, 1.6, 0.6]} /><M c="#8a96a0" /></mesh>)}
        {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 0.75, 0]}><boxGeometry args={[0.6, 1.5, 0.7]} /><M c="#4a4a5a" /></mesh>)}
      </group>
    );
    case 'duck': return (
      <group scale={2.6}>
        <mesh position={[0, 1, 0]} scale={[1, 0.8, 1.3]}><sphereGeometry args={[1.2, 18, 14]} /><M c="#ffd23d" /></mesh>
        <mesh position={[0, 2.2, 0.7]}><sphereGeometry args={[0.75, 16, 12]} /><M c="#ffd23d" /></mesh>
        <mesh position={[0, 2.05, 1.4]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.4, 12, 8]} /><M c="#ff8a2a" /></mesh>
        {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 2.45, 1.25]}><sphereGeometry args={[0.12, 8, 8]} /><meshBasicMaterial color="#1b1622" /></mesh>)}
        <mesh position={[0, 1.4, -1.3]} rotation={[-0.6, 0, 0]}><coneGeometry args={[0.4, 0.7, 8]} /><M c="#ffd23d" /></mesh>
      </group>
    );
    case 'toast': return (
      <group scale={2.4}>
        <mesh position={[0, 2.2, 0]}><boxGeometry args={[2.2, 2.4, 0.6]} /><M c="#e8b060" /></mesh>
        <mesh position={[0, 2.2, 0.31]}><planeGeometry args={[1.8, 2]} /><M c="#f8dca0" /></mesh>
        <mesh position={[0, 3.45, 0]}><cylinderGeometry args={[1.1, 1.1, 0.6, 16, 1, false, 0, Math.PI]} /><M c="#c88a40" /></mesh>
        {[-0.45, 0.45].map((x) => <mesh key={x} position={[x, 2.6, 0.33]}><sphereGeometry args={[0.18, 10, 8]} /><meshBasicMaterial color="#1b1622" /></mesh>)}
        <mesh position={[0, 2, 0.33]}><boxGeometry args={[0.7, 0.12, 0.02]} /><meshBasicMaterial color="#8a3a1a" /></mesh>
        <mesh position={[0.4, 1.4, 0.35]}><boxGeometry args={[0.6, 0.4, 0.05]} /><meshBasicMaterial color="#fff3a0" /></mesh>
        {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 0.5, 0]}><boxGeometry args={[0.3, 1, 0.3]} /><M c="#c88a40" /></mesh>)}
        {[-1.3, 1.3].map((x) => <mesh key={x} position={[x, 2.2, 0]} rotation={[0, 0, x > 0 ? -0.5 : 0.5]}><boxGeometry args={[0.3, 1.2, 0.3]} /><M c="#c88a40" /></mesh>)}
      </group>
    );
    default: return null;
  }
}
