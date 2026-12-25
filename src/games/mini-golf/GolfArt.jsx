// Sugar Rush Mini Golf: the candy course in 3D.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { holeWalls, moverAt, BALL_R, CUP_R } from './golf.js';

function stripes(a, b, n = 8, rot = false) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = a; g.fillRect(0, 0, 64, 64);
  g.fillStyle = b;
  for (let i = -n; i < n * 2; i++) { g.beginPath(); const x = (i * 64) / n; g.moveTo(x, 0); g.lineTo(x + 32 / n, 0); g.lineTo(x + 32 / n + (rot ? 64 : 0), 64); g.lineTo(x + (rot ? 64 : 0), 64); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function swirl() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#e8202e';
  for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(64, 64); g.arc(64, 64, 64, (i / 8) * Math.PI * 2, (i / 8) * Math.PI * 2 + 0.35); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Fence({ s, tex }) {
  const [x1, z1, x2, z2] = s;
  const len = Math.hypot(x2 - x1, z2 - z1);
  const t = useMemo(() => { const c = tex.clone(); c.needsUpdate = true; c.repeat.set(Math.max(1, len * 2), 1); return c; }, [tex, len]);
  return (
    <mesh position={[(x1 + x2) / 2, 0.16, (z1 + z2) / 2]} rotation={[0, -Math.atan2(z2 - z1, x2 - x1), 0]} castShadow>
      <boxGeometry args={[len + 0.12, 0.32, 0.12]} />
      <meshStandardMaterial map={t} />
    </mesh>
  );
}

const PATCH = { sticky: '#b44be0', ice: '#cdf2ff', river: '#6b3a1e' };

function River({ f }) {
  const m = useRef();
  useFrame(({ clock }) => { if (m.current) m.current.position.y = 0.02 + Math.sin(clock.elapsedTime * 3) * 0.01; });
  return (
    <mesh ref={m} rotation={[-Math.PI / 2, 0, 0]} position={[(f.x0 + f.x1) / 2, 0.02, (f.z0 + f.z1) / 2]}>
      <planeGeometry args={[f.x1 - f.x0, f.z1 - f.z0, 8, 4]} />
      <meshStandardMaterial color={PATCH.river} roughness={0.25} metalness={0.1} />
    </mesh>
  );
}

function Gumdrop({ b, i }) {
  const color = ['#ff4f7b', '#ffd23d', '#3cbf8a', '#3ad1ff', '#b07cff'][i % 5];
  const g = useRef();
  useFrame(({ clock }) => { if (g.current) g.current.scale.y = 1 + Math.sin(clock.elapsedTime * 4 + i) * 0.04; });
  return (
    <group ref={g} position={[b.x, 0, b.z]}>
      <mesh position={[0, b.r * 0.5, 0]} castShadow><sphereGeometry args={[b.r, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={color} roughness={0.35} /></mesh>
      <mesh position={[0, b.r * 0.25, 0]}><cylinderGeometry args={[b.r, b.r, b.r * 0.5, 16]} /><meshStandardMaterial color={color} roughness={0.35} /></mesh>
    </group>
  );
}

function Mover({ m, clock }) {
  const g = useRef(); const wheel = useRef();
  useFrame(() => {
    const p = moverAt(m, clock.current);
    if (g.current) g.current.position.set(p.x, 0, p.z);
    if (wheel.current) wheel.current.rotation.z = -p.ang;
  });
  if (m.type === 'mill') {
    return (
      <group ref={g}>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 1.25, 1, 0]}><cylinderGeometry args={[0.12, 0.16, 2, 8]} /><meshStandardMaterial color="#ff9ecb" /></mesh>)}
        <group ref={wheel} position={[0, 1.25, 0]}>
          <mesh><torusGeometry args={[1.05, 0.2, 12, 32]} /><meshStandardMaterial color="#3cbf8a" roughness={0.35} /></mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} rotation={[0, 0, (i * Math.PI) / 2]} position={[Math.sin((-i * Math.PI) / 2) * 0.6, -Math.cos((-i * Math.PI) / 2) * 0.6, 0]}>
              <boxGeometry args={[0.36, 1.1, 0.08]} /><meshStandardMaterial color={['#ffd23d', '#ff4f7b'][i % 2]} />
            </mesh>
          ))}
        </group>
      </group>
    );
  }
  if (m.gumball) {
    return (
      <group ref={g}>
        <mesh position={[0, 0.3, 0]} castShadow><boxGeometry args={[m.w, 0.6, m.d]} /><meshStandardMaterial color="#e8202e" /></mesh>
        <mesh position={[0, 0.95, 0]}><sphereGeometry args={[0.5, 16, 12]} /><meshStandardMaterial color="#dff6ff" transparent opacity={0.45} /></mesh>
        {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[Math.sin(i * 2.3) * 0.25, 0.8 + (i % 3) * 0.12, Math.cos(i * 2.3) * 0.25]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color={['#ffd23d', '#3ad1ff', '#3cbf8a', '#ff7ad8', '#ff9f43'][i % 5]} /></mesh>)}
        <mesh position={[0, 1.5, 0]}><cylinderGeometry args={[0.14, 0.2, 0.15, 12]} /><meshStandardMaterial color="#e8202e" /></mesh>
      </group>
    );
  }
  return (
    <group ref={g}>
      <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[m.w, 0.4, m.d]} /><meshStandardMaterial color="#6b3a1e" /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * (m.w / 2 + 0.08), 0.2, 0]}><boxGeometry args={[0.16, 0.44, m.d + 0.08]} /><meshStandardMaterial color="#ff4f7b" /></mesh>)}
      {[-0.3, 0, 0.3].map((x) => <mesh key={x} position={[x * m.w, 0.41, 0]}><boxGeometry args={[m.w * 0.25, 0.02, m.d * 0.7]} /><meshStandardMaterial color="#8a5030" /></mesh>)}
    </group>
  );
}

function Lollipop({ x, z, c }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.9, 0]}><cylinderGeometry args={[0.05, 0.05, 1.8, 6]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh position={[0, 2, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.5, 0.5, 0.15, 20]} /><meshStandardMaterial color={c} /></mesh>
    </group>
  );
}

export function Hole({ h, clock }) {
  const cane = useMemo(() => stripes('#ffffff', '#e8202e', 4), []);
  const pep = useMemo(() => swirl(), []);
  const walls = useMemo(() => holeWalls(h), [h]);
  const [x0, z0, x1, z1] = h.bounds;
  const decor = useMemo(() => {
    const out = [];
    const cols = ['#ff4f7b', '#ffd23d', '#3ad1ff', '#b07cff', '#3cbf8a'];
    for (let z = z0; z <= z1; z += 3.5) { out.push({ x: x0 - 1.4, z, c: cols[out.length % 5] }); out.push({ x: x1 + 1.4, z: z + 1.7, c: cols[(out.length + 2) % 5] }); }
    return out;
  }, [x0, z0, x1, z1]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, -0.02, (z0 + z1) / 2]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#ffd6ec" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]} receiveShadow><planeGeometry args={[x1 - x0, z1 - z0]} /><meshStandardMaterial color="#5fd39a" /></mesh>
      {(h.blocks || []).map(([bx0, bz0, bx1, bz1], i) => (
        <group key={i}>
          <mesh position={[(bx0 + bx1) / 2, 0.35, (bz0 + bz1) / 2]} castShadow><boxGeometry args={[bx1 - bx0, 0.7, bz1 - bz0]} /><meshStandardMaterial color="#ff9ecb" /></mesh>
          <mesh position={[(bx0 + bx1) / 2, 0.72, (bz0 + bz1) / 2]}><boxGeometry args={[bx1 - bx0 + 0.06, 0.06, bz1 - bz0 + 0.06]} /><meshStandardMaterial color="#ffffff" /></mesh>
          {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[bx0 + 0.4 + ((k * 1.37) % (bx1 - bx0 - 0.8)), 0.8, bz0 + 0.4 + ((k * 2.71) % (bz1 - bz0 - 0.8))]}><sphereGeometry args={[0.12, 8, 6]} /><meshStandardMaterial color={['#ffd23d', '#3ad1ff', '#3cbf8a', '#b07cff'][k % 4]} /></mesh>)}
        </group>
      ))}
      {walls.map((s, i) => <Fence key={i} s={s} tex={cane} />)}
      {(h.floor || []).map((f, i) => (f.type === 'river' ? <River key={i} f={f} /> : (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[(f.x0 + f.x1) / 2, 0.01, (f.z0 + f.z1) / 2]}>
          <planeGeometry args={[f.x1 - f.x0, f.z1 - f.z0]} /><meshStandardMaterial color={PATCH[f.type]} roughness={f.type === 'ice' ? 0.1 : 0.3} metalness={f.type === 'ice' ? 0.2 : 0} />
        </mesh>
      )))}
      {(h.ramps || []).map((r, i) => (
        <mesh key={i} position={[(r.x0 + r.x1) / 2, 0.1, (r.z0 + r.z1) / 2]} rotation={[0.18, 0, 0]}>
          <boxGeometry args={[r.x1 - r.x0, 0.12, r.z1 - r.z0]} /><meshStandardMaterial map={pep} />
        </mesh>
      ))}
      {(h.bumpers || []).map((b, i) => <Gumdrop key={i} b={b} i={i} />)}
      {(h.rings || []).map((r, i) => (
        <group key={i} position={[r.x, 0, r.z]}>
          <mesh position={[0, 0.85, 0]}><torusGeometry args={[0.85, 0.28, 14, 32]} /><meshStandardMaterial color={r.color} roughness={0.3} /></mesh>
        </group>
      ))}
      {(h.movers || []).map((m, i) => <Mover key={i} m={m} clock={clock} />)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[h.tee[0], 0.012, h.tee[1]]}><circleGeometry args={[0.45, 20]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[h.cup[0], 0.014, h.cup[1]]}><circleGeometry args={[CUP_R, 24]} /><meshStandardMaterial color="#1b1622" /></mesh>
      <group position={[h.cup[0] + 0.05, 0, h.cup[1]]}>
        <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.03, 0.03, 1.6, 6]} /><meshStandardMaterial map={cane} /></mesh>
        <mesh position={[0.25, 1.45, 0]}><boxGeometry args={[0.5, 0.3, 0.02]} /><meshStandardMaterial color="#ffd23d" /></mesh>
      </group>
      {decor.map((d, i) => <Lollipop key={i} {...d} />)}
    </group>
  );
}

export function Ball({ ballRef, color = '#ffffff' }) {
  const g = useRef();
  useFrame(() => {
    const b = ballRef.current;
    if (!g.current || !b) return;
    g.current.visible = !b.sunk;
    g.current.position.set(b.x, BALL_R + b.y, b.z);
    g.current.rotation.x -= b.vz * 0.02; g.current.rotation.z += b.vx * 0.02;
  });
  return <mesh ref={g} castShadow><sphereGeometry args={[BALL_R, 16, 12]} /><meshStandardMaterial color={color} roughness={0.3} /></mesh>;
}

// the aiming arrow: aim.current = { dx, dz, power } or null
export function AimArrow({ ballRef, aim }) {
  const g = useRef(); const mat = useRef(); const shaft = useRef(); const head = useRef();
  useFrame(() => {
    const a = aim.current; const b = ballRef.current;
    if (!g.current) return;
    g.current.visible = !!a && a.power > 0.02 && !!b && !b.moving && !b.sunk;
    if (!g.current.visible) return;
    const len = 0.5 + a.power * 3.2;
    g.current.position.set(b.x, 0.06, b.z);
    g.current.rotation.y = Math.atan2(a.dx, a.dz);
    shaft.current.scale.set(1, len, 1); shaft.current.position.z = len / 2;
    head.current.position.z = len + 0.18;
    mat.current.color.setHSL(0.33 - a.power * 0.33, 0.9, 0.5);
    head.current.material = mat.current;
  });
  return (
    <group ref={g}>
      <mesh ref={shaft} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.06, 1, 8]} /><meshStandardMaterial ref={mat} color="#3cbf8a" emissive="#222" /></mesh>
      <mesh ref={head} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.16, 0.36, 10]} /><meshStandardMaterial color="#3cbf8a" /></mesh>
    </group>
  );
}
