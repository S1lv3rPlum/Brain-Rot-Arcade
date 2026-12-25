// Goat Town: the 3D screen. You're a goat. Cause chaos.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Joystick from '../../world/Joystick.jsx';
import { updateKid } from '../../lib/api.js';
import { sfx } from '../../lib/sound.js';
import { useExitButton } from '../kit.jsx';
import {
  newGame, step, toSave, points, BOXES, FOUNTAIN, TRAMPOLINES, GOLDEN, STUFF, MISSIONS, HALF,
  SPACE_BOXES, SPACE_HALF, ZERO_G, PADS, LAUNCH_TIME, CLOSET, ANIMALS, CAPES, JET_FUEL, bank, buy, owns, wear,
} from './engine.js';
import { FollowerPet } from '../../world/GamePet.jsx';

const v3 = new THREE.Vector3();

// ---------- the goat (or llama, cat, cow, pig) ----------
const LOOKS = {
  goat: { body: '#f4f0e6', face: '#ffd0c8', size: 1, horns: true, beard: true },
  llama: { body: '#e8d0a8', face: '#f4e4c8', size: 1.05, neck: 0.7, earsUp: true },
  cat: { body: '#ffb050', face: '#ffe0c0', size: 0.85, earsUp: true, cat: true, tail: 'up' },
  cow: { body: '#ffffff', face: '#ffb0c0', size: 1.25, horns: true, spots: true },
  pig: { body: '#ffb0c0', face: '#ff8aa8', size: 1, snout: true, tail: 'curl' },
};
function Hat({ hat }) {
  switch (hat) {
    case 'party': return <mesh position={[0, 0.5, 0.05]} rotation={[0.2, 0, 0]}><coneGeometry args={[0.16, 0.45, 10]} /><meshLambertMaterial color="#ff5c8a" /></mesh>;
    case 'cowboy': return <group position={[0, 0.34, 0.05]}><mesh><cylinderGeometry args={[0.42, 0.42, 0.04, 16]} /><meshLambertMaterial color="#a0622e" /></mesh><mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.18, 0.22, 0.26, 12]} /><meshLambertMaterial color="#a0622e" /></mesh></group>;
    case 'propeller': return <group position={[0, 0.34, 0.05]}><mesh><sphereGeometry args={[0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color="#3cb4ff" /></mesh><mesh name="prop" position={[0, 0.24, 0]}><boxGeometry args={[0.6, 0.02, 0.08]} /><meshLambertMaterial color="#ffd23d" /></mesh></group>;
    case 'tophat': return <group position={[0, 0.34, 0.05]}><mesh><cylinderGeometry args={[0.3, 0.3, 0.03, 14]} /><meshLambertMaterial color="#1b1622" /></mesh><mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.17, 0.17, 0.38, 14]} /><meshLambertMaterial color="#1b1622" /></mesh></group>;
    case 'crown': return <group position={[0, 0.38, 0.05]}><mesh><cylinderGeometry args={[0.2, 0.2, 0.14, 10, 1, true]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} roughness={0.3} side={THREE.DoubleSide} /></mesh>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[Math.cos((i / 5) * Math.PI * 2) * 0.2, 0.12, Math.sin((i / 5) * Math.PI * 2) * 0.2]}><coneGeometry args={[0.04, 0.12, 4]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} roughness={0.3} /></mesh>)}</group>;
    case 'helmet': return <mesh position={[0, 0.05, 0.15]}><sphereGeometry args={[0.48, 16, 12]} /><meshStandardMaterial color="#cfefff" transparent opacity={0.35} roughness={0.1} /></mesh>;
    default: return null;
  }
}
function Glasses({ glasses }) {
  if (glasses === 'none') return null;
  const c = glasses === 'shades' ? '#1b1622' : glasses === 'heart' ? '#ff5c8a' : '#3a2a1a';
  const lens = glasses === 'nerd' ? '#cfefff' : c;
  return (
    <group position={[0, 0.18, 0.47]}>
      {[-0.13, 0.13].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[glasses === 'nerd' ? 0.16 : 0.14, glasses === 'nerd' ? 0.14 : 0.1, 0.03]} /><meshLambertMaterial color={lens} transparent={glasses === 'nerd'} opacity={0.6} /></mesh>)}
      <mesh><boxGeometry args={[0.4, 0.025, 0.02]} /><meshLambertMaterial color={c} /></mesh>
    </group>
  );
}
export function Goat({ g }) {
  const root = useRef(); const body = useRef(); const head = useRef(); const legs = useRef([]); const tongue = useRef(); const flame = useRef(); const cape = useRef(); const hatRef = useRef();
  const w = g.wear;
  const L = LOOKS[w.animal] || LOOKS.goat;
  useFrame(() => {
    const gt = g.goat;
    root.current.position.set(gt.x, gt.y - gt.r, gt.z);
    root.current.rotation.y = gt.yaw;
    // pigs roll like a bowling ball
    body.current.rotation.x = gt.rolling ? -g.t * 14 : -gt.flip * Math.PI * 2;
    head.current.rotation.x = gt.butting > 0 ? 0.6 : 0;
    const sp = Math.hypot(gt.vx, gt.vz);
    const sw = gt.onGround && !gt.skating ? Math.sin(g.t * 14) * Math.min(1, sp / 5) * 0.6 : 0.5;
    legs.current.forEach((l, i) => { if (l) l.rotation.x = (i % 3 === 0 ? 1 : -1) * sw; });
    if (flame.current) { flame.current.visible = gt.jetting; flame.current.scale.y = 0.8 + Math.random() * 0.6; }
    if (cape.current) cape.current.rotation.x = -0.2 - Math.min(1, sp / 8) * 0.9 + Math.sin(g.t * 10) * 0.05;
    const prop = hatRef.current?.getObjectByName('prop');
    if (prop) prop.rotation.y = g.t * 20;
    const held = gt.tongue && [...g.stuff, ...g.people].find((o) => o.id === gt.tongue);
    tongue.current.visible = !!held;
    if (held) {
      const mx = gt.x + Math.sin(gt.yaw) * 0.95; const mz = gt.z + Math.cos(gt.yaw) * 0.95; const my = gt.y + 0.55 + (L.neck || 0);
      const d = Math.hypot(held.x - mx, held.y - my, held.z - mz);
      tongue.current.position.set((mx + held.x) / 2, (my + held.y) / 2, (mz + held.z) / 2);
      tongue.current.scale.set(1, Math.max(0.1, d), 1);
      tongue.current.lookAt(held.x, held.y, held.z);
      tongue.current.rotateX(Math.PI / 2);
    }
  });
  const c = L.body;
  const neck = L.neck || 0;
  return (
    <>
      <group ref={root}>
        <group scale={L.size}>
          <group ref={body} position={[0, 0.75, 0]}>
            <mesh><boxGeometry args={[0.7, 0.6, 1.1]} /><meshLambertMaterial color={c} /></mesh>
            {L.spots && [[0.36, 0.05, 0.2], [-0.36, 0.1, -0.2], [0.36, -0.05, -0.3], [0, 0.31, 0]].map(([x, y, z], i) => <mesh key={i} position={[x, y, z]}><boxGeometry args={[x ? 0.02 : 0.35, x ? 0.3 : 0.02, 0.35]} /><meshLambertMaterial color="#1b1622" /></mesh>)}
            {L.tail === 'up' && <mesh position={[0, 0.35, -0.6]} rotation={[-0.5, 0, 0]}><cylinderGeometry args={[0.06, 0.08, 0.7, 6]} /><meshLambertMaterial color={c} /></mesh>}
            {L.tail === 'curl' && <mesh position={[0, 0.1, -0.6]}><torusGeometry args={[0.1, 0.035, 6, 10]} /><meshLambertMaterial color={c} /></mesh>}
            {!L.tail && <mesh position={[0, 0.05, -0.62]}><sphereGeometry args={[0.12, 8, 8]} /><meshLambertMaterial color={c} /></mesh>}
            {neck > 0 && <mesh position={[0, 0.5, 0.5]}><boxGeometry args={[0.28, 0.9, 0.28]} /><meshLambertMaterial color={c} /></mesh>}
            <group ref={head} position={[0, 0.35 + neck, 0.6]}>
              <mesh position={[0, 0.05, 0.15]}><boxGeometry args={[0.42, 0.42, 0.5]} /><meshLambertMaterial color={c} /></mesh>
              <mesh position={[0, -0.05, 0.43]}><boxGeometry args={L.snout ? [0.24, 0.2, 0.14] : [0.32, 0.26, 0.2]} /><meshLambertMaterial color={L.face} /></mesh>
              {L.snout && [-0.05, 0.05].map((x) => <mesh key={x} position={[x, -0.05, 0.51]}><boxGeometry args={[0.04, 0.06, 0.02]} /><meshBasicMaterial color="#8a3a4a" /></mesh>)}
              {[-0.13, 0.13].map((x) => <mesh key={x} position={[x, 0.18, 0.4]}><sphereGeometry args={[0.07, 8, 8]} /><meshBasicMaterial color={L.cat ? '#7af07a' : '#ffe36b'} /></mesh>)}
              {[-0.13, 0.13].map((x) => <mesh key={x} position={[x, 0.18, 0.46]}><boxGeometry args={L.cat ? [0.03, 0.1, 0.02] : [0.1, 0.03, 0.02]} /><meshBasicMaterial color="#1b1622" /></mesh>)}
              {L.horns && [-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.12, 0.38, 0.02]} rotation={[-0.6, 0, sx * 0.2]}><coneGeometry args={[0.06, w.animal === 'cow' ? 0.22 : 0.35, 6]} /><meshLambertMaterial color={w.animal === 'cow' ? '#f0e8d0' : '#8a7a60'} /></mesh>)}
              {L.earsUp
                ? [-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.14, 0.36, 0.08]}><coneGeometry args={[0.08, 0.22, 4]} /><meshLambertMaterial color={c} /></mesh>)
                : [-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.27, 0.12, 0.05]} rotation={[0, 0, -sx * 1.2]}><boxGeometry args={[0.08, 0.22, 0.12]} /><meshLambertMaterial color={c} /></mesh>)}
              {L.beard && <mesh position={[0, -0.28, 0.35]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.07, 0.25, 6]} /><meshLambertMaterial color="#d8d0c0" /></mesh>}
              {L.cat && [-1, 1].map((sx) => <mesh key={sx} position={[sx * 0.22, -0.05, 0.5]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.008, 0.008, 0.3, 4]} /><meshBasicMaterial color="#1b1622" /></mesh>)}
              <group ref={hatRef}><Hat hat={w.hat} /></group>
              <Glasses glasses={w.glasses} />
            </group>
            {CAPES[w.cape]?.color && <group ref={cape} position={[0, 0.3, 0.35]}><mesh position={[0, -0.05, -0.45]}><boxGeometry args={[0.8, 0.04, 0.9]} /><meshLambertMaterial color={CAPES[w.cape].color} /></mesh></group>}
            {w.power === 'jetpack' && (
              <group position={[0, 0.35, -0.2]}>
                {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 0, 0]}><cylinderGeometry args={[0.12, 0.12, 0.5, 10]} /><meshLambertMaterial color="#c0c8d8" /></mesh>)}
                <mesh ref={flame} position={[0, -0.4, 0]} rotation={[Math.PI, 0, 0]} visible={false}><coneGeometry args={[0.2, 0.5, 8]} /><meshBasicMaterial color="#ffb02e" /></mesh>
              </group>
            )}
            {[[-0.22, 0.4], [0.22, 0.4], [-0.22, -0.4], [0.22, -0.4]].map(([x, z], i) => (
              <group key={i} position={[x, -0.3, z]} ref={(el) => { legs.current[i] = el; }}>
                <mesh position={[0, -0.25, 0]}><boxGeometry args={[0.14, 0.5, 0.14]} /><meshLambertMaterial color={c} /></mesh>
                <mesh position={[0, -0.47, 0]}><boxGeometry args={[0.15, 0.08, 0.15]} /><meshLambertMaterial color={w.animal === 'pig' ? '#c07080' : '#3a3030'} /></mesh>
              </group>
            ))}
          </group>
          {w.power === 'skateboard' && (
            <group position={[0, 0.06, 0]}>
              <mesh><boxGeometry args={[0.6, 0.06, 1.5]} /><meshLambertMaterial color="#ff5c8a" /></mesh>
              <mesh position={[0, 0, -0.85]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.12, 0.35, 8]} /><meshLambertMaterial color="#ffb02e" /></mesh>
            </group>
          )}
        </group>
      </group>
      <Balloon g={g} />
      <mesh ref={tongue} visible={false}><cylinderGeometry args={[0.06, 0.06, 1, 6]} /><meshLambertMaterial color="#ff7a9a" /></mesh>
    </>
  );
}
function Balloon({ g }) {
  const r = useRef();
  useFrame(() => {
    const gt = g.goat;
    r.current.visible = g.wear.power === 'balloon' && (gt.gliding || !gt.onGround);
    r.current.position.set(gt.x, gt.y + 2.2, gt.z);
  });
  return (
    <group ref={r}>
      <mesh position={[0, 0.4, 0]} scale={[1, 1.2, 1]}><sphereGeometry args={[0.5, 14, 10]} /><meshLambertMaterial color="#ff5c5c" /></mesh>
      <mesh position={[0, -0.6, 0]}><cylinderGeometry args={[0.01, 0.01, 1.6, 4]} /><meshBasicMaterial color="#fff" /></mesh>
    </group>
  );
}

// ---------- stuff ----------
function Thing({ kind }) {
  const c = STUFF[kind].color;
  switch (kind) {
    case 'trash': return <group><mesh><cylinderGeometry args={[0.38, 0.32, 0.85, 10]} /><meshLambertMaterial color={c} /></mesh><mesh position={[0, 0.46, 0]}><cylinderGeometry args={[0.42, 0.42, 0.08, 10]} /><meshLambertMaterial color="#5a6a6a" /></mesh></group>;
    case 'cone': return <group><mesh><coneGeometry args={[0.26, 0.6, 10]} /><meshLambertMaterial color={c} /></mesh><mesh position={[0, -0.05, 0]}><cylinderGeometry args={[0.18, 0.2, 0.08, 10]} /><meshLambertMaterial color="#fff" /></mesh></group>;
    case 'barrel': return <mesh><cylinderGeometry args={[0.42, 0.42, 0.95, 12]} /><meshLambertMaterial color={c} /></mesh>;
    case 'crate': return <mesh><boxGeometry args={[0.85, 0.85, 0.85]} /><meshLambertMaterial color={c} /></mesh>;
    case 'ball': return <mesh><sphereGeometry args={[0.45, 14, 10]} /><meshLambertMaterial color={c} /></mesh>;
    case 'melon': return <mesh scale={[1, 0.85, 1.25]}><sphereGeometry args={[0.36, 12, 10]} /><meshLambertMaterial color={c} /></mesh>;
    case 'gnome': return <group><mesh position={[0, -0.05, 0]}><sphereGeometry args={[0.22, 10, 8]} /><meshLambertMaterial color="#3a78c0" /></mesh><mesh position={[0, 0.12, 0]}><sphereGeometry args={[0.14, 10, 8]} /><meshLambertMaterial color="#ffd0b0" /></mesh><mesh position={[0, 0.34, 0]}><coneGeometry args={[0.15, 0.36, 8]} /><meshLambertMaterial color={c} /></mesh><mesh position={[0, 0.02, 0.1]}><coneGeometry args={[0.1, 0.2, 8]} /><meshLambertMaterial color="#fff" /></mesh></group>;
    case 'hay': return <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.55, 0.55, 1, 12]} /><meshLambertMaterial color={c} /></mesh>;
    case 'moonrock': return <mesh><dodecahedronGeometry args={[0.45, 0]} /><meshLambertMaterial color={c} /></mesh>;
    case 'plushie': return <group><mesh><sphereGeometry args={[0.38, 12, 10]} /><meshLambertMaterial color={c} /></mesh>{[-0.13, 0.13].map((x) => <mesh key={x} position={[x, 0.1, 0.33]}><sphereGeometry args={[0.08, 8, 8]} /><meshBasicMaterial color="#1b1622" /></mesh>)}<mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.02, 0.02, 0.3, 4]} /><meshLambertMaterial color={c} /></mesh><mesh position={[0, 0.66, 0]}><sphereGeometry args={[0.06, 6, 6]} /><meshBasicMaterial color="#ffd23d" /></mesh></group>;
    case 'canister': return <group><mesh><cylinderGeometry args={[0.3, 0.3, 0.8, 12]} /><meshLambertMaterial color={c} /></mesh><mesh><cylinderGeometry args={[0.31, 0.31, 0.15, 12]} /><meshLambertMaterial color="#ff8a2a" /></mesh></group>;
    default: return null;
  }
}
export function Stuff({ g }) {
  const refs = useRef({});
  useFrame(() => {
    for (const s of g.stuff) {
      const el = refs.current[s.id];
      if (!el) continue;
      el.position.set(s.x, s.y, s.z);
      el.rotation.set(s.rx, s.ry, s.rz);
    }
  });
  return g.stuff.map((s) => <group key={s.id} ref={(el) => { refs.current[s.id] = el; }}><Thing kind={s.kind} /></group>);
}

// ---------- people ----------
function Person({ p, setRef }) {
  return (
    <group ref={setRef}>
      <group name="tilt">
        <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.32, 0.36, 0.9, 10]} /><meshLambertMaterial color={p.color} /></mesh>
        <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.3, 0.3, 0.3, 10]} /><meshLambertMaterial color="#3a3a5a" /></mesh>
        <mesh position={[0, 1.25, 0]}><sphereGeometry args={[0.3, 12, 10]} /><meshLambertMaterial color={p.alien ? p.color : '#f0c8a0'} /></mesh>
        <mesh position={[-0.1, 1.3, 0.26]}><sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color="#1b1622" /></mesh>
        <mesh position={[0.1, 1.3, 0.26]}><sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color="#1b1622" /></mesh>
        {p.alien && (
          <>
            {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 1.6, 0]} rotation={[0, 0, x * 2]}><cylinderGeometry args={[0.02, 0.02, 0.4, 4]} /><meshLambertMaterial color={p.color} /></mesh>)}
            {[-0.2, 0.2].map((x) => <mesh key={`b${x}`} position={[x * 1.3, 1.8, 0]}><sphereGeometry args={[0.07, 8, 8]} /><meshBasicMaterial color="#ffd23d" /></mesh>)}
            <mesh position={[0, 1.3, 0.24]}><sphereGeometry args={[0.1, 8, 8]} /><meshBasicMaterial color="#1b1622" /></mesh>
          </>
        )}
        {p.alien ? null : p.mayor
          ? <group position={[0, 1.6, 0]}><mesh><cylinderGeometry args={[0.2, 0.2, 0.4, 12]} /><meshLambertMaterial color="#1b1622" /></mesh><mesh position={[0, -0.18, 0]}><cylinderGeometry args={[0.34, 0.34, 0.04, 12]} /><meshLambertMaterial color="#1b1622" /></mesh></group>
          : <mesh position={[0, 1.45, -0.05]}><sphereGeometry args={[0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color={['#4a2a10', '#ffd060', '#1b1622', '#a04a20'][p.id % 4]} /></mesh>}
      </group>
    </group>
  );
}
export function People({ g }) {
  const refs = useRef({});
  useFrame(() => {
    for (const p of g.people) {
      const el = refs.current[p.id];
      if (!el) continue;
      el.position.set(p.x, p.y - 0.45, p.z);
      const tilt = el.getObjectByName('tilt');
      if (p.state === 'walk') {
        el.rotation.y = p.face;
        tilt.rotation.set(0, 0, 0);
        tilt.position.y = Math.abs(Math.sin(g.t * 9 + p.id)) * 0.08;
      } else {
        // flopped over like a noodle, the way they got pushed
        el.rotation.y = p.tiltAxis;
        tilt.rotation.set(0, 0, -p.tilt);
        tilt.position.y = 0;
      }
    }
  });
  return g.people.map((p) => <Person key={p.id} p={p} setRef={(el) => { refs.current[p.id] = el; }} />);
}

// ---------- the town ----------
function signTexture(text, bg) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 96);
  x.fillStyle = '#fff'; x.font = 'bold 64px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 128, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function Box({ b, space }) {
  const sign = useMemo(() => (b.sign ? signTexture(b.sign, b.roof) : null), [b.sign, b.roof]);
  return (
    <group position={[b.x, 0, b.z]}>
      <mesh position={[0, b.h / 2, 0]}><boxGeometry args={[b.w * 2, b.h, b.d * 2]} /><meshLambertMaterial color={b.color} /></mesh>
      {!b.wall && !b.crate && <mesh position={[0, b.h + 0.1, 0]}><boxGeometry args={[b.w * 2 + 0.3, 0.2, b.d * 2 + 0.3]} /><meshLambertMaterial color={b.roof} /></mesh>}
      {!space && !b.wall && !b.crate && !b.lickable && b.id !== 'tower' && [-1, 1].map((s) => (
        <mesh key={s} position={[s * b.w * 0.5, b.h * 0.55, b.d + 0.02]}><planeGeometry args={[1.2, 1.2]} /><meshLambertMaterial color="#cfefff" /></mesh>
      ))}
      {!space && !b.wall && !b.crate && !b.lickable && b.id !== 'tower' && <mesh position={[0, 1.1, b.d + 0.02]}><planeGeometry args={[1.3, 2.2]} /><meshLambertMaterial color="#7a4a2a" /></mesh>}
      {sign && <mesh position={[0, b.h * (b.id === 'tower' ? 0.8 : 0.85), b.d + 0.03]}><planeGeometry args={[Math.min(4, b.w * 1.6), 1.4]} /><meshBasicMaterial map={sign} /></mesh>}
      {b.id === 'truck' && (
        <>
          <mesh position={[b.w + 0.02, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[2.4, 1]} /><meshBasicMaterial color="#ff7ad8" /></mesh>
          <mesh position={[0, b.h + 0.8, 0]}><coneGeometry args={[0.45, 0.9, 10]} /><meshLambertMaterial color="#e0a043" /></mesh>
          <mesh position={[0, b.h + 1.35, 0]}><sphereGeometry args={[0.45, 12, 10]} /><meshLambertMaterial color="#ffb0d8" /></mesh>
          {[[-0.9, -1.8], [0.9, -1.8], [-0.9, 1.8], [0.9, 1.8]].map(([x, z], i) => <mesh key={i} position={[x, 0.35, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 0.3, 12]} /><meshLambertMaterial color="#2a2433" /></mesh>)}
        </>
      )}
      {b.id === 'fridge' && <mesh position={[0, b.h * 0.6, b.d + 0.02]}><planeGeometry args={[0.12, 0.6]} /><meshLambertMaterial color="#8a96a0" /></mesh>}
      {b.id === 'dish' && <mesh position={[0, b.h + 0.6, 0]} rotation={[-0.6, 0, 0]}><sphereGeometry args={[2.4, 16, 8, 0, Math.PI * 2, 0, 1.1]} /><meshLambertMaterial color="#f0f4ff" side={THREE.DoubleSide} /></mesh>}
      {b.id === 'reactor' && <mesh position={[0, b.h + 1, 0]}><sphereGeometry args={[1.2, 16, 12]} /><meshBasicMaterial color="#3cf0ff" /></mesh>}
      {b.id === 'tower' && [-1, 1].flatMap((sx) => [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} position={[sx * 1.6, 3, sz * 1.6]}><boxGeometry args={[0.3, 6, 0.3]} /><meshLambertMaterial color="#8a96a0" /></mesh>))}
    </group>
  );
}
export function Town({ g }) {
  const gold = useRef({});
  useFrame(() => {
    for (const gg of GOLDEN) {
      const el = gold.current[gg.id];
      if (!el) continue;
      el.rotation.y = g.t * 2;
      el.position.y = gg.y + Math.sin(g.t * 3) * 0.15;
      el.children.forEach((c) => { if (c.material) c.material.opacity = g.found.has(gg.id) ? 0.25 : 1; });
    }
  });
  const trees = useMemo(() => {
    const out = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const r = HALF - 2 - (i % 3);
      out.push([Math.cos(a) * r, Math.sin(a) * r, 0.8 + (i % 4) * 0.25]);
    }
    return out;
  }, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[400, 400]} /><meshLambertMaterial color="#7ccf4a" /></mesh>
      {/* roads */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[7, HALF * 2]} /><meshLambertMaterial color="#9a9aa8" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.011, 0]}><planeGeometry args={[HALF * 2, 7]} /><meshLambertMaterial color="#9a9aa8" /></mesh>
      {/* fountain */}
      <mesh position={[FOUNTAIN.x, 0.25, FOUNTAIN.z]}><cylinderGeometry args={[FOUNTAIN.r, FOUNTAIN.r + 0.2, 0.5, 24, 1, true]} /><meshLambertMaterial color="#c8c0b8" side={THREE.DoubleSide} /></mesh>
      <mesh position={[FOUNTAIN.x, 0.3, FOUNTAIN.z]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[FOUNTAIN.r - 0.05, 24]} /><meshLambertMaterial color="#5ac8f0" /></mesh>
      <mesh position={[FOUNTAIN.x + 2.4, 1.2, FOUNTAIN.z]}><cylinderGeometry args={[0.3, 0.4, 2.4, 10]} /><meshLambertMaterial color="#c8c0b8" /></mesh>
      <mesh position={[FOUNTAIN.x + 2.4, 2.5, FOUNTAIN.z]}><sphereGeometry args={[0.5, 12, 8]} /><meshLambertMaterial color="#9fe0ff" /></mesh>
      {TRAMPOLINES.map((t) => (
        <group key={t.id} position={[t.x, 0, t.z]}>
          <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[t.r, t.r, 0.12, 20]} /><meshLambertMaterial color="#2a2433" /></mesh>
          <mesh position={[0, 0.36, 0]}><torusGeometry args={[t.r, 0.12, 6, 20]} /><meshLambertMaterial color="#3cb4ff" /></mesh>
        </group>
      ))}
      {BOXES.map((b) => <Box key={b.id} b={b} />)}
      <Pad g={g} pad={PADS.town} />
      <group position={[PADS.town.x + 3.5, 0, PADS.town.z]}>
        <mesh position={[0, 3, 0]}><cylinderGeometry args={[0.9, 1.1, 6, 14]} /><meshLambertMaterial color="#f0f4ff" /></mesh>
        <mesh position={[0, 6.8, 0]}><coneGeometry args={[0.9, 1.8, 14]} /><meshLambertMaterial color="#e8402f" /></mesh>
        {[0, 1, 2].map((i) => <mesh key={i} position={[Math.cos((i / 3) * Math.PI * 2) * 1.1, 0.8, Math.sin((i / 3) * Math.PI * 2) * 1.1]} rotation={[0, -(i / 3) * Math.PI * 2, 0]}><boxGeometry args={[0.8, 1.6, 0.1]} /><meshLambertMaterial color="#e8402f" /></mesh>)}
        <mesh position={[0, 4, 0.92]}><circleGeometry args={[0.35, 14]} /><meshLambertMaterial color="#9fd8ff" /></mesh>
      </group>
      {trees.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.25, 0.3, 2, 8]} /><meshLambertMaterial color="#8a5a30" /></mesh>
          <mesh position={[0, 2.6, 0]}><sphereGeometry args={[1.3, 10, 8]} /><meshLambertMaterial color={i % 2 ? '#3a9a4a' : '#4ab85a'} /></mesh>
        </group>
      ))}
      {GOLDEN.filter((gg) => gg.zone === 'town').map((gg) => (
        <group key={gg.id} position={[gg.x, gg.y, gg.z]} ref={(el) => { gold.current[gg.id] = el; }} scale={0.7}>
          <mesh><boxGeometry args={[0.6, 0.45, 0.9]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} roughness={0.3} transparent /></mesh>
          <mesh position={[0, 0.35, 0.45]}><boxGeometry args={[0.35, 0.35, 0.4]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} roughness={0.3} transparent /></mesh>
          <mesh position={[0, 0.62, 0.38]}><coneGeometry args={[0.06, 0.3, 6]} /><meshStandardMaterial color="#ffb000" transparent /></mesh>
        </group>
      ))}
    </>
  );
}

// the launch pad: glows while you're blasting off
function Pad({ g, pad }) {
  const ring = useRef();
  useFrame(() => {
    const k = g.launch / LAUNCH_TIME;
    ring.current.scale.setScalar(1 + k * 0.4);
    ring.current.material.color.set(k > 0 ? '#ffb02e' : '#ffd23d');
  });
  return (
    <group position={[pad.x, 0, pad.z]}>
      <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[pad.r, pad.r, 0.12, 24]} /><meshLambertMaterial color="#3a3a4a" /></mesh>
      <mesh ref={ring} position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[pad.r - 0.4, pad.r - 0.15, 24]} /><meshBasicMaterial color="#ffd23d" /></mesh>
      <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.6, 3]} /><meshBasicMaterial color="#ffd23d" /></mesh>
    </group>
  );
}

export function Space({ g }) {
  const gold = useRef({});
  useFrame(() => {
    for (const gg of GOLDEN) {
      const el = gold.current[gg.id];
      if (!el) continue;
      el.rotation.y = g.t * 2;
      el.children.forEach((c) => { if (c.material) c.material.opacity = g.found.has(gg.id) ? 0.25 : 1; });
    }
  });
  const stars = useMemo(() => {
    const pts = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) {
      const u = Math.random() * 2 - 1; const a = Math.random() * Math.PI * 2; const r = 180;
      pts[i * 3] = Math.sqrt(1 - u * u) * Math.cos(a) * r; pts[i * 3 + 1] = Math.abs(u) * r * 0.9 + 5; pts[i * 3 + 2] = Math.sqrt(1 - u * u) * Math.sin(a) * r;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    return geo;
  }, []);
  return (
    <>
      <points geometry={stars}><pointsMaterial color="#ffffff" size={0.9} sizeAttenuation={false} /></points>
      <mesh position={[-60, 40, -120]}><sphereGeometry args={[30, 32, 24]} /><meshLambertMaterial color="#3a8af0" emissive="#123a7a" /></mesh>
      <mesh position={[-50, 52, -95]}><sphereGeometry args={[9, 16, 12]} /><meshLambertMaterial color="#5ac85a" emissive="#1a4a1a" /></mesh>
      <mesh position={[70, 30, 60]}><sphereGeometry args={[6, 16, 12]} /><meshLambertMaterial color="#d8d0c8" emissive="#3a3a3a" /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[SPACE_HALF * 2 + 4, SPACE_HALF * 2 + 4]} /><meshLambertMaterial color="#5a6070" /></mesh>
      {Array.from({ length: 15 }, (_, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-SPACE_HALF + i * 4.3, 0.01, 0]}><planeGeometry args={[0.08, SPACE_HALF * 2]} /><meshBasicMaterial color="#3a404a" /></mesh>)}
      {SPACE_BOXES.map((b) => <Box key={b.id} b={b} space />)}
      <mesh position={[ZERO_G.x, ZERO_G.h / 2, ZERO_G.z]}><boxGeometry args={[ZERO_G.w * 2, ZERO_G.h, ZERO_G.d * 2]} /><meshBasicMaterial color="#b08aff" transparent opacity={0.12} depthWrite={false} /></mesh>
      <mesh position={[ZERO_G.x, 0.02, ZERO_G.z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[ZERO_G.w * 2, ZERO_G.d * 2]} /><meshBasicMaterial color="#8a6cff" /></mesh>
      <Pad g={g} pad={PADS.space} />
      {GOLDEN.filter((gg) => gg.zone === 'space').map((gg) => (
        <group key={gg.id} position={[gg.x, gg.y, gg.z]} ref={(el) => { gold.current[gg.id] = el; }} scale={0.7}>
          <mesh><boxGeometry args={[0.6, 0.45, 0.9]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} roughness={0.3} transparent /></mesh>
          <mesh position={[0, 0.35, 0.45]}><boxGeometry args={[0.35, 0.35, 0.4]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} roughness={0.3} transparent /></mesh>
        </group>
      ))}
    </>
  );
}

// ---------- camera, game loop, floating text ----------
export function Loop({ g, input, cam, onTick, labels, stepFn = step }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3());
  useFrame((_, dtRaw) => {
    const dt = Math.min(0.05, dtRaw);
    const ip = input.current;
    // stick "up" = away from the camera
    const c = cam.current;
    const jx = ip.stick.x + ip.keyX; const jy = ip.stick.y + ip.keyY;
    // forward is where the camera looks; right is the camera's right
    const mx = Math.sin(c.yaw) * -jy - Math.cos(c.yaw) * jx;
    const mz = Math.cos(c.yaw) * -jy + Math.sin(c.yaw) * jx;
    // a quick tap counts even if the finger lifts before the next frame
    const butt = ip.butt || ip.buttTap; const lick = ip.lick || ip.lickTap;
    ip.buttTap = false; ip.lickTap = false;
    stepFn(g, { mx, mz, jump: ip.jump, butt, lick, sprint: ip.sprint }, dt);
    // the camera trails behind the goat unless you've been turning it
    const gt = g.goat;
    c.idle += dt;
    if (c.idle > 1.5 && Math.hypot(gt.vx, gt.vz) > 2) {
      let d = gt.yaw - c.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      c.yaw += d * Math.min(1, dt * 1.5);
    }
    const dist = 9; const height = 4.5;
    v3.set(gt.x - Math.sin(c.yaw) * dist, Math.max(gt.y + height, 2), gt.z - Math.cos(c.yaw) * dist);
    camera.position.lerp(v3, 0.15);
    look.current.lerp(v3.set(gt.x, gt.y + 1, gt.z), 0.3);
    camera.lookAt(look.current);
    // floating words over heads
    const place = (el, x, y, z) => {
      v3.set(x, y, z).project(camera);
      if (v3.z > 1 || Math.abs(v3.x) > 1.2 || Math.abs(v3.y) > 1.2) { el.style.display = 'none'; return; }
      el.style.display = 'block';
      el.style.transform = `translate(-50%, -100%) translate(${(v3.x * 0.5 + 0.5) * size.width}px, ${(-v3.y * 0.5 + 0.5) * size.height}px)`;
    };
    const L = labels.current;
    if (L) {
      g.people.forEach((p, i) => { const el = L.says[i]; if (!el) return; if (p.sayT > 0) { el.textContent = p.say; place(el, p.x, p.y + 1.9, p.z); } else el.style.display = 'none'; });
      for (let i = 0; i < L.pops.length; i++) { const el = L.pops[i]; const p = g.pops[i]; if (!el) continue; if (p) { el.textContent = p.text; el.className = `gt-pop ${p.big ? 'big' : ''}`; el.style.opacity = Math.min(1, p.t); place(el, p.x, p.y, p.z); } else el.style.display = 'none'; }
    }
    onTick();
  });
  return null;
}

const KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

export function useGoatKeys(input) {
  const keys = useRef(new Set());
  useEffect(() => {
    const down = (e) => {
      if (KEYS[e.code]) { keys.current.add(e.code); e.preventDefault(); }
      if (e.code === 'Space') { input.current.jump = true; e.preventDefault(); }
      if (e.code === 'KeyF' || e.code === 'KeyJ') input.current.butt = true;
      if (e.code === 'KeyE' || e.code === 'KeyK') { input.current.lick = true; input.current.lickTap = true; }
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.current.sprint = true;
      sync();
    };
    const up = (e) => {
      keys.current.delete(e.code);
      if (e.code === 'Space') input.current.jump = false;
      if (e.code === 'KeyF' || e.code === 'KeyJ') input.current.butt = false;
      if (e.code === 'KeyE' || e.code === 'KeyK') input.current.lick = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.current.sprint = false;
      sync();
    };
    const sync = () => {
      let x = 0; let y = 0;
      for (const k of keys.current) { x += KEYS[k][0]; y += KEYS[k][1]; }
      input.current.keyX = x; input.current.keyY = y;
    };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [input]);
}

// stick + buttons
export function GoatControls({ input, stick, holding }) {
  const [, force] = useState(0);
  const hold = (key) => ({
    onPointerDown: (e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); input.current[key] = true; input.current[`${key}Tap`] = true; },
    onPointerUp: () => { input.current[key] = false; },
    onPointerCancel: () => { input.current[key] = false; },
    onPointerLeave: () => { input.current[key] = false; },
  });
  return (
    <>
      <Joystick input={stick} floating />
      <div className="gt-btns" onPointerDown={(e) => e.stopPropagation()}>
        <button className={`gt-btn lick ${holding ? 'on' : ''}`} {...hold('lick')}>{holding ? '✋' : '👅'}<small>{holding ? 'Drop' : 'Lick'}</small></button>
        <button className="gt-btn butt" {...hold('butt')}>💥<small>Bonk</small></button>
        <button className="gt-btn jump" {...hold('jump')}>⬆️<small>Jump</small></button>
        <button className={`gt-btn run ${input.current.sprint ? 'on' : ''}`} onClick={() => { input.current.sprint = !input.current.sprint; force((n) => n + 1); }}>💨<small>Run</small></button>
      </div>
    </>
  );
}

// drag the town to turn the camera
export function useCameraDrag(cam) {
  const drag = useRef(null);
  return {
    onPointerDown: (e) => { drag.current = { x: e.clientX, id: e.pointerId }; },
    onPointerMove: (e) => { if (drag.current?.id === e.pointerId) { cam.current.yaw -= (e.clientX - drag.current.x) * 0.008; cam.current.idle = 0; drag.current.x = e.clientX; } },
    onPointerUp: () => { drag.current = null; },
  };
}

export default function GoatTown({ kid, household, onEnd, exitRef }) {
  const game = useRef(null);
  if (!game.current) game.current = newGame(Math.random, kid?.goat || {});
  const g = game.current;
  if (import.meta.env.DEV && typeof window !== 'undefined') window.__goat = g; // for testing in a browser
  const input = useRef({ stick: { x: 0, y: 0 }, keyX: 0, keyY: 0, jump: false, butt: false, lick: false, sprint: false });
  const stick = useRef({ x: 0, y: 0 });
  const cam = useRef({ yaw: Math.PI, idle: 0 });
  const labels = useRef({ says: [], pops: [] });
  const look = () => Object.values(g.wear).join('-');
  const [hud, setHud] = useState({ score: 0, mult: 1, found: g.found.size, done: g.done.size, zone: g.zone, zones: 0, look: look(), launch: 0 });
  const [panel, setPanel] = useState(kid?.goat ? null : 'help');
  const [toast, setToast] = useState('');
  const lastHud = useRef(0);

  // save new golden goats and missions right away
  const saved = useRef({ found: g.found.size, done: g.done.size });
  const save = () => { if (kid) updateKid(household, kid.id, { goat: toSave(g, kid.goat) }).catch(() => {}); };
  const onTick = () => {
    input.current.stick = stick.current;
    if (g.newFound.length || g.newDone.length) {
      const m = g.newDone.length ? MISSIONS.find((x) => x.id === g.newDone[g.newDone.length - 1]) : null;
      setToast(m ? `✅ ${m.text}!` : '🐐 You found a golden goat!');
      sfx.win();
      setTimeout(() => setToast(''), 2600);
      g.newFound = []; g.newDone = [];
    }
    if (g.found.size !== saved.current.found || g.done.size !== saved.current.done) {
      saved.current = { found: g.found.size, done: g.done.size };
      save();
    }
    const now = performance.now();
    if (now - lastHud.current > 120 || g.zone !== hud.zone || !!g.goat.tongue !== !!hud.holding) {
      lastHud.current = now;
      setHud({ score: Math.round(g.score), mult: g.mult, found: g.found.size, done: g.done.size, zone: g.zone, zones: g.zoneChanged, look: look(), launch: g.launch, holding: !!g.goat.tongue });
    }
  };

  useGoatKeys(input);

  const dragProps = useCameraDrag(cam);
  const leave = (goBack) => { save(); const pts = points(g); if (pts > 0 || !goBack) onEnd(pts); else goBack(); };
  useExitButton(exitRef, leave);

  return (
    <div className="gt" {...dragProps}>
      <Canvas camera={{ fov: 55, position: [0, 6, 20] }} dpr={[1, 1.5]}>
        {hud.zone === 'space'
          ? <><color attach="background" args={['#05051a']} /><hemisphereLight args={['#ffffff', '#3a3a5a', 1.0]} /><directionalLight position={[-20, 30, -10]} intensity={1.3} /><Space g={g} /></>
          : <><color attach="background" args={['#9fdcff']} /><fog attach="fog" args={['#9fdcff', 60, 140]} /><hemisphereLight args={['#ffffff', '#6a9a4a', 1.1]} /><directionalLight position={[20, 30, 10]} intensity={1.2} /><Town g={g} /></>}
        <Stuff g={g} key={`s${hud.zones}`} />
        <People g={g} key={`p${hud.zones}`} />
        <Goat g={g} key={`goat-${hud.look}`} />
        <FollowerPet kid={kid} get={() => ({ x: g.goat.x, z: g.goat.z, yaw: g.goat.yaw, ground: g.goat.onGround ? g.goat.y - g.goat.r : 0 })} back={0.9} side={1.5} scale={1.05} />
        <Loop g={g} input={input} cam={cam} onTick={onTick} labels={labels} />
      </Canvas>
      <div className="gt-labels">
        {g.people.map((p, i) => <div key={p.id} className="gt-say" ref={(el) => { labels.current.says[i] = el; }} />)}
        {Array.from({ length: 12 }, (_, i) => <div key={i} className="gt-pop" ref={(el) => { labels.current.pops[i] = el; }} />)}
      </div>
      <div className="gt-hud" onPointerDown={(e) => e.stopPropagation()}>
        <span className="pill">💥 {hud.score.toLocaleString()}</span>
        {hud.mult > 1 && <span className="pill gt-combo">×{hud.mult}</span>}
        <button className="small secondary" onClick={() => setPanel('missions')}>✅ {hud.done}/{MISSIONS.length}</button>
        <span className="pill">🐐 {hud.found}/{GOLDEN.length}</span>
        <button className="small secondary" onClick={() => setPanel('closet')}>🛍️ {bank(g).toLocaleString()}</button>
        <button className="small secondary" aria-label="How to play" onClick={() => setPanel('help')}>❓</button>
      </div>
      <GoatControls input={input} stick={stick} holding={hud.holding} />
      {hud.launch > 0 && <div className="gt-launch">{hud.zone === 'town' ? '🚀' : '🌎'} {Math.max(1, Math.ceil(LAUNCH_TIME - hud.launch))}…</div>}
      {g.wear.power === 'jetpack' && g.goat.fuel < JET_FUEL && <div className="gt-fuel"><i style={{ width: `${(g.goat.fuel / JET_FUEL) * 100}%` }} /></div>}
      {toast && <div className="kd-toast">{toast}</div>}
      {panel && (
        <div className="ff-sheet" onPointerDown={(e) => e.stopPropagation()} onClick={() => setPanel(null)}>
          <div className="ff-sheet-in" onClick={(e) => e.stopPropagation()}>
            {panel === 'help' && (
              <>
                <h2>🐐 Welcome to Goat Town!</h2>
                <ul className="ff-help">
                  <li><b>Touch anywhere</b> and slide your finger to walk. <b>💨 Run</b> to go fast. Slide a second finger to look around.</li>
                  <li><b>💥 Bonk</b> to headbutt stuff and people. They flop like noodles (then get right back up).</li>
                  <li><b>👅 Lick</b>: tap to grab something with your tongue and drag it. Tap again to drop it.</li>
                  <li><b>YEET</b>: while you're holding something, hit 💥 Bonk to send it flying!</li>
                  <li><b>⬆️ Jump</b>, then jump again in the air to do a flip.</li>
                  <li>Do chaos fast for a <b>combo</b> (up to ×5)!</li>
                  <li>Do <b>✅ missions</b> and find <b>🐐 golden goats</b> for big points. Bounce on trampolines to reach roofs!</li>
                  <li>Stand on the <b>🚀 rocket pad</b> (by the big rocket) to blast off to the space station. Low gravity!</li>
                  <li><b>🛍️ Goat Closet:</b> spend your chaos points on new animals, powers, hats and capes.</li>
                </ul>
                <p className="muted ff-center">Keyboard: WASD/arrows, Space jump, F bonk, E lick, Shift run</p>
                <button onClick={() => setPanel(null)}>Let's goat! 🐐</button>
              </>
            )}
            {panel === 'closet' && <Closet g={g} onChange={() => { save(); setHud((h) => ({ ...h, look: look() })); }} />}
            {panel === 'missions' && (
              <>
                <h2>✅ Missions</h2>
                <div className="ff-chores">
                  {MISSIONS.map((m) => {
                    const done = g.done.has(m.id);
                    return (
                      <div key={m.id} className={done ? 'done' : ''}>
                        <span>{done ? '✅' : '⬜'}</span><b>{m.text}</b>
                        {!done && m.goal > 1 && <small>{Math.min(m.goal, g.stats[m.stat])}/{m.goal}</small>}
                      </div>
                    );
                  })}
                </div>
                <p className="ff-center">Each mission is worth 300 points the first time. 🐐 Golden goats are worth 250!</p>
                <button onClick={() => setPanel(null)}>Back to chaos</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const CLOSET_TABS = [['animal', '🐾 Animals'], ['power', '⚡ Powers'], ['hat', '🎩 Hats'], ['glasses', '😎 Glasses'], ['cape', '🦸 Capes']];
function Closet({ g, onChange }) {
  const [tab, setTab] = useState('animal');
  const [, force] = useState(0);
  const items = CLOSET[tab];
  return (
    <>
      <h2>🛍️ Goat Closet</h2>
      <p className="ff-center">You have <b>🪙 {bank(g).toLocaleString()}</b> chaos points to spend</p>
      <div className="gt-tabs">{CLOSET_TABS.map(([id, name]) => <button key={id} className={tab === id ? '' : 'secondary'} onClick={() => setTab(id)}>{name}</button>)}</div>
      <div className="ff-seeds">
        {Object.entries(items).map(([id, it]) => {
          const mine = owns(g, tab, id);
          const on = g.wear[tab] === id;
          return (
            <button key={id} className={on ? 'gt-on' : ''} disabled={!mine && bank(g) < it.cost}
              onClick={() => {
                if (!mine && !buy(g, tab, id)) return;
                wear(g, tab, id); sfx.point(); force((n) => n + 1); onChange();
              }}>
              <span>{it.emoji}</span><b>{it.name}</b>
              {(tab === 'animal' || tab === 'power') && it.about && <small>{it.about}</small>}
              <small>{on ? '✓ Wearing' : mine ? 'Tap to wear' : `🪙 ${it.cost.toLocaleString()}`}</small>
            </button>
          );
        })}
      </div>
      {tab === 'animal' && <p className="muted ff-center">{ANIMALS[g.wear.animal].emoji} You're a {ANIMALS[g.wear.animal].name.toLowerCase()}!</p>}
    </>
  );
}
