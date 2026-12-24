// Cute monster models, built from their elements: fire gives a flame tuft,
// water a fin, plant leaf sprouts, air little wings, earth rock spikes.
// Each one bounces and opens its mouth on its own notes in the song.
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { ELEMENTS, monsterById } from './island.js';
import { songPos, partSteps, BAR } from './song.js';

function M({ c, ...rest }) { return <meshStandardMaterial color={c} roughness={0.6} {...rest} />; }

const lighten = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s) => Math.min(255, Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
};

function Body({ shape, c, belly }) {
  switch (shape) {
    case 'drop':
      return (
        <group>
          <mesh position={[0, 0.5, 0]} castShadow><sphereGeometry args={[0.45, 20, 16]} /><M c={c} /></mesh>
          <mesh position={[0, 0.98, 0]}><coneGeometry args={[0.32, 0.5, 20]} /><M c={c} /></mesh>
          <mesh position={[0, 0.42, 0.3]} scale={[1, 1, 0.5]}><sphereGeometry args={[0.28, 16, 12]} /><M c={belly} /></mesh>
        </group>
      );
    case 'bean':
      return (
        <group>
          <mesh position={[0, 0.62, 0]} castShadow><capsuleGeometry args={[0.32, 0.5, 8, 16]} /><M c={c} /></mesh>
          <mesh position={[0, 0.5, 0.22]} scale={[1, 1.3, 0.5]}><sphereGeometry args={[0.24, 16, 12]} /><M c={belly} /></mesh>
        </group>
      );
    case 'puff':
      return (
        <group>
          {[[0, 0.55, 0, 0.42], [-0.32, 0.45, -0.05, 0.28], [0.32, 0.45, -0.05, 0.28], [0, 0.85, -0.05, 0.3], [-0.2, 0.75, 0.1, 0.22], [0.2, 0.75, 0.1, 0.22]].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} castShadow><sphereGeometry args={[r, 14, 12]} /><M c={i % 2 ? belly : c} /></mesh>
          ))}
        </group>
      );
    case 'boulder':
      return (
        <group>
          <mesh position={[0, 0.5, 0]} scale={[1.1, 0.95, 1]} castShadow><dodecahedronGeometry args={[0.48, 1]} /><M c={c} flatShading /></mesh>
          <mesh position={[0, 0.4, 0.33]} scale={[1, 0.9, 0.4]}><sphereGeometry args={[0.28, 12, 10]} /><M c={belly} /></mesh>
        </group>
      );
    case 'bird':
      return (
        <group>
          <mesh position={[0, 0.55, 0]} scale={[1, 1.05, 0.95]} castShadow><sphereGeometry args={[0.42, 20, 16]} /><M c={c} /></mesh>
          <mesh position={[0, 0.45, 0.28]} scale={[1, 1.1, 0.5]}><sphereGeometry args={[0.25, 16, 12]} /><M c={belly} /></mesh>
          <mesh position={[0, 0.64, 0.42]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.07, 0.16, 8]} /><M c="#ffb02e" /></mesh>
        </group>
      );
    case 'tall':
      return (
        <group>
          <mesh position={[0, 0.78, 0]} castShadow><capsuleGeometry args={[0.36, 0.8, 8, 16]} /><M c={c} /></mesh>
          <mesh position={[0, 0.62, 0.26]} scale={[1, 1.6, 0.45]}><sphereGeometry args={[0.24, 16, 12]} /><M c={belly} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.42, 0.7, 0.05]} rotation={[0, 0, s * 0.6]}><capsuleGeometry args={[0.07, 0.3, 4, 8]} /><M c={c} /></mesh>)}
        </group>
      );
    default: // blob
      return (
        <group>
          <mesh position={[0, 0.45, 0]} scale={[1.1, 0.9, 1]} castShadow><sphereGeometry args={[0.46, 20, 16]} /><M c={c} /></mesh>
          <mesh position={[0, 0.38, 0.32]} scale={[1, 0.8, 0.45]}><sphereGeometry args={[0.3, 16, 12]} /><M c={belly} /></mesh>
        </group>
      );
  }
}

// how tall the top of the head is, by shape
const TOP = { drop: 1.2, bean: 1.12, puff: 1.12, boulder: 0.95, bird: 0.95, tall: 1.4, blob: 0.86 };

function Feature({ el, top, c }) {
  switch (el) {
    case 'fire':
      return (
        <group position={[0, top - 0.05, -0.02]}>
          <mesh position={[0, 0.12, 0]}><coneGeometry args={[0.13, 0.32, 10]} /><meshStandardMaterial color="#ff8a2a" emissive="#ff5a00" emissiveIntensity={0.6} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.1, 0.06, 0]} rotation={[0, 0, s * -0.4]}><coneGeometry args={[0.08, 0.22, 8]} /><meshStandardMaterial color="#ffd23d" emissive="#ffaa00" emissiveIntensity={0.5} /></mesh>)}
        </group>
      );
    case 'water':
      return <mesh position={[0, top * 0.62, -0.38]} rotation={[0.2, 0, 0]} scale={[0.25, 1, 1]}><coneGeometry args={[0.25, 0.5, 3]} /><M c={lighten(c, 0.25)} /></mesh>;
    case 'plant':
      return (
        <group position={[0, top - 0.02, 0]}>
          <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.015, 0.02, 0.16, 5]} /><M c="#2f8a3f" /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.1, 0.16, 0]} rotation={[0, 0, s * -0.9]} scale={[1, 0.35, 0.6]}><sphereGeometry args={[0.13, 10, 8]} /><M c="#4cc96a" /></mesh>)}
        </group>
      );
    case 'air':
      return (
        <group>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.46, top * 0.6, -0.12]} rotation={[0, s * 0.5, s * 0.5]} scale={[1, 0.6, 0.12]}><sphereGeometry args={[0.24, 12, 10]} /><M c="#ffffff" transparent opacity={0.9} /></mesh>
          ))}
        </group>
      );
    case 'earth':
      return (
        <group>
          {[[0, top * 0.85, -0.25], [-0.2, top * 0.7, -0.32], [0.2, top * 0.7, -0.32]].map((p, i) => (
            <mesh key={i} position={p} rotation={[-0.6, 0, 0]}><coneGeometry args={[0.09, 0.22, 5]} /><M c="#8a7a6a" flatShading /></mesh>
          ))}
        </group>
      );
    default: return null;
  }
}

// a stable 0..1 number per monster kind, for little differences
const hash = (s) => ([...s].reduce((h, ch) => (h * 33 + ch.charCodeAt(0)) >>> 0, 5) % 1000) / 1000;

export function MonsterModel({ k, lv = 1, sing = true, still = false }) {
  const def = monsterById(k);
  const g = useRef(); const mouth = useRef();
  const steps = useMemo(() => partSteps(def?.part), [def?.part]);
  const h = hash(k);
  useFrame(({ clock }) => {
    if (!g.current) return;
    const t = clock.elapsedTime;
    let pulse = 0;
    const pos = sing ? songPos() : null;
    if (pos != null && pos >= 0 && steps.length) {
      const inBar = pos % BAR;
      let last = -99;
      for (const s of steps) if (s <= inBar) last = s;
      if (last < 0) last = steps[steps.length - 1] - BAR;
      pulse = Math.exp(-(inBar - last) * 1.1);
    }
    const bob = still ? 0 : Math.sin(t * 2 + h * 6) * 0.03;
    g.current.scale.set(1 + pulse * 0.12, 1 - pulse * 0.1 + bob, 1 + pulse * 0.12);
    if (mouth.current) mouth.current.scale.set(1, 0.25 + pulse * 1.4, 1);
  });
  if (!def) return null;
  const c = ELEMENTS[def.els[0]].color;
  const belly = def.els[1] ? lighten(ELEMENTS[def.els[1]].color, 0.35) : lighten(c, 0.55);
  const top = TOP[def.shape] || 1;
  const eyeY = top * 0.62;
  const front = def.shape === 'tall' ? 0.36 : def.shape === 'bean' ? 0.31 : def.shape === 'puff' ? 0.4 : 0.42;
  const oneEye = h > 0.7;
  const size = 1 + (lv - 1) * 0.05;
  return (
    <group scale={size}>
      <group ref={g}>
        <Body shape={def.shape} c={c} belly={belly} />
        {def.els.map((el) => <Feature key={el} el={el} top={top} c={c} />)}
        {def.els[2] && [[-0.25, 0.55], [0.28, 0.4], [0.05, 0.75]].map(([x, y], i) => (
          <mesh key={i} position={[x, y * top, -0.32]}><sphereGeometry args={[0.06, 8, 6]} /><M c={ELEMENTS[def.els[2]].color} /></mesh>
        ))}
        {(oneEye ? [0] : [-0.14, 0.14]).map((x) => (
          <group key={x} position={[x, eyeY, front]}>
            <mesh><sphereGeometry args={[oneEye ? 0.15 : 0.1, 14, 12]} /><M c="#ffffff" /></mesh>
            <mesh position={[0, 0, oneEye ? 0.11 : 0.07]}><sphereGeometry args={[oneEye ? 0.07 : 0.05, 10, 8]} /><M c="#1b1622" /></mesh>
            <mesh position={[0.025, 0.03, oneEye ? 0.16 : 0.11]}><sphereGeometry args={[0.018, 6, 5]} /><meshBasicMaterial color="#ffffff" /></mesh>
          </group>
        ))}
        <mesh ref={mouth} position={[0, eyeY - 0.2, front - 0.02]}><sphereGeometry args={[0.08, 12, 8]} /><M c="#5a1a2a" /></mesh>
        {[-0.16, 0.16].map((x) => <mesh key={x} position={[x, 0.06, 0.12]} scale={[1, 0.6, 1.3]}><sphereGeometry args={[0.1, 10, 8]} /><M c={c} /></mesh>)}
      </group>
      {lv >= 10 && <mesh position={[0, top + 0.45, 0]}><octahedronGeometry args={[0.1]} /><meshStandardMaterial color="#ffd23d" emissive="#ffd23d" emissiveIntensity={0.7} /></mesh>}
    </group>
  );
}

// The island: a grassy disc on the sea with spots for monsters.
export function slotPos(i, n) {
  // rings: 6 inside, then 12 around
  if (i < 6) { const a = (i / 6) * Math.PI * 2 + 0.3; return [Math.sin(a) * 2.2, Math.cos(a) * 2.2]; }
  const j = i - 6; const a = (j / 12) * Math.PI * 2;
  return [Math.sin(a) * 4.2, Math.cos(a) * 4.2 * (n > 0 ? 1 : 1)];
}
export function Island({ slots }) {
  const r = slots > 6 ? 5.4 : 3.6;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]}><circleGeometry args={[30, 48]} /><meshStandardMaterial color="#3da8ff" /></mesh>
      <mesh position={[0, -0.2, 0]} receiveShadow><cylinderGeometry args={[r + 0.4, r, 0.4, 40]} /><meshStandardMaterial color="#e8d49a" /></mesh>
      <mesh position={[0, 0.0, 0]} receiveShadow><cylinderGeometry args={[r, r + 0.1, 0.08, 40]} /><meshStandardMaterial color="#6cc24a" /></mesh>
      {slots <= 6 && [[-2.9, -2.6], [3.1, -2.2], [0, -3.2]].filter(([x, z]) => Math.hypot(x, z) < r - 0.3).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.07, 0.1, 1.2, 6]} /><meshStandardMaterial color="#8a5a2a" /></mesh>
          <mesh position={[0, 1.3, 0]}><sphereGeometry args={[0.45, 10, 8]} /><meshStandardMaterial color="#2f9a4a" /></mesh>
        </group>
      ))}
    </group>
  );
}
