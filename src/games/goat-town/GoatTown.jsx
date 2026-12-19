// Goat Town: the 3D screen. You're a goat. Cause chaos.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Joystick from '../../world/Joystick.jsx';
import { updateKid } from '../../lib/api.js';
import { sfx } from '../../lib/sound.js';
import {
  newGame, step, toSave, points, BOXES, FOUNTAIN, TRAMPOLINES, GOLDEN, STUFF, MISSIONS, HALF,
} from './engine.js';

const v3 = new THREE.Vector3();

// ---------- the goat ----------
function Goat({ g }) {
  const root = useRef(); const body = useRef(); const head = useRef(); const legs = useRef([]); const tongue = useRef();
  useFrame(() => {
    const gt = g.goat;
    root.current.position.set(gt.x, gt.y - 0.6, gt.z);
    root.current.rotation.y = gt.yaw;
    body.current.rotation.x = -gt.flip * Math.PI * 2;
    head.current.rotation.x = gt.butting > 0 ? 0.6 : 0;
    const sp = Math.hypot(gt.vx, gt.vz);
    const sw = gt.onGround ? Math.sin(g.t * 14) * Math.min(1, sp / 5) * 0.6 : 0.5;
    legs.current.forEach((l, i) => { if (l) l.rotation.x = (i % 3 === 0 ? 1 : -1) * sw; });
    // the tongue stretches to whatever it's holding
    const held = gt.tongue && [...g.stuff, ...g.people].find((o) => o.id === gt.tongue);
    tongue.current.visible = !!held;
    if (held) {
      const mx = gt.x + Math.sin(gt.yaw) * 0.95; const mz = gt.z + Math.cos(gt.yaw) * 0.95; const my = gt.y + 0.55;
      const d = Math.hypot(held.x - mx, held.y - my, held.z - mz);
      tongue.current.position.set((mx + held.x) / 2, (my + held.y) / 2, (mz + held.z) / 2);
      tongue.current.scale.set(1, Math.max(0.1, d), 1);
      tongue.current.lookAt(held.x, held.y, held.z);
      tongue.current.rotateX(Math.PI / 2);
    }
  });
  const white = '#f4f0e6';
  return (
    <>
      <group ref={root}>
        <group ref={body} position={[0, 0.75, 0]}>
          <mesh position={[0, 0, 0]}><boxGeometry args={[0.7, 0.6, 1.1]} /><meshLambertMaterial color={white} /></mesh>
          <mesh position={[0, 0.05, -0.62]}><sphereGeometry args={[0.12, 8, 8]} /><meshLambertMaterial color={white} /></mesh>
          <group ref={head} position={[0, 0.35, 0.6]}>
            <mesh position={[0, 0.05, 0.15]}><boxGeometry args={[0.42, 0.42, 0.5]} /><meshLambertMaterial color={white} /></mesh>
            <mesh position={[0, -0.05, 0.43]}><boxGeometry args={[0.32, 0.26, 0.2]} /><meshLambertMaterial color="#ffd0c8" /></mesh>
            <mesh position={[-0.13, 0.18, 0.4]}><sphereGeometry args={[0.07, 8, 8]} /><meshBasicMaterial color="#ffe36b" /></mesh>
            <mesh position={[0.13, 0.18, 0.4]}><sphereGeometry args={[0.07, 8, 8]} /><meshBasicMaterial color="#ffe36b" /></mesh>
            <mesh position={[-0.13, 0.18, 0.46]}><boxGeometry args={[0.1, 0.03, 0.02]} /><meshBasicMaterial color="#1b1622" /></mesh>
            <mesh position={[0.13, 0.18, 0.46]}><boxGeometry args={[0.1, 0.03, 0.02]} /><meshBasicMaterial color="#1b1622" /></mesh>
            <mesh position={[-0.12, 0.38, 0.02]} rotation={[-0.6, 0, -0.2]}><coneGeometry args={[0.06, 0.35, 6]} /><meshLambertMaterial color="#8a7a60" /></mesh>
            <mesh position={[0.12, 0.38, 0.02]} rotation={[-0.6, 0, 0.2]}><coneGeometry args={[0.06, 0.35, 6]} /><meshLambertMaterial color="#8a7a60" /></mesh>
            <mesh position={[-0.27, 0.12, 0.05]} rotation={[0, 0, 1.2]}><boxGeometry args={[0.08, 0.22, 0.12]} /><meshLambertMaterial color={white} /></mesh>
            <mesh position={[0.27, 0.12, 0.05]} rotation={[0, 0, -1.2]}><boxGeometry args={[0.08, 0.22, 0.12]} /><meshLambertMaterial color={white} /></mesh>
            <mesh position={[0, -0.28, 0.35]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.07, 0.25, 6]} /><meshLambertMaterial color="#d8d0c0" /></mesh>
          </group>
          {[[-0.22, 0.4], [0.22, 0.4], [-0.22, -0.4], [0.22, -0.4]].map(([x, z], i) => (
            <group key={i} position={[x, -0.3, z]} ref={(el) => { legs.current[i] = el; }}>
              <mesh position={[0, -0.25, 0]}><boxGeometry args={[0.14, 0.5, 0.14]} /><meshLambertMaterial color={white} /></mesh>
              <mesh position={[0, -0.47, 0]}><boxGeometry args={[0.15, 0.08, 0.15]} /><meshLambertMaterial color="#3a3030" /></mesh>
            </group>
          ))}
        </group>
      </group>
      <mesh ref={tongue} visible={false}><cylinderGeometry args={[0.06, 0.06, 1, 6]} /><meshLambertMaterial color="#ff7a9a" /></mesh>
    </>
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
    default: return null;
  }
}
function Stuff({ g }) {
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
        <mesh position={[0, 1.25, 0]}><sphereGeometry args={[0.3, 12, 10]} /><meshLambertMaterial color="#f0c8a0" /></mesh>
        <mesh position={[-0.1, 1.3, 0.26]}><sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color="#1b1622" /></mesh>
        <mesh position={[0.1, 1.3, 0.26]}><sphereGeometry args={[0.04, 6, 6]} /><meshBasicMaterial color="#1b1622" /></mesh>
        {p.mayor
          ? <group position={[0, 1.6, 0]}><mesh><cylinderGeometry args={[0.2, 0.2, 0.4, 12]} /><meshLambertMaterial color="#1b1622" /></mesh><mesh position={[0, -0.18, 0]}><cylinderGeometry args={[0.34, 0.34, 0.04, 12]} /><meshLambertMaterial color="#1b1622" /></mesh></group>
          : <mesh position={[0, 1.45, -0.05]}><sphereGeometry args={[0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshLambertMaterial color={['#4a2a10', '#ffd060', '#1b1622', '#a04a20'][p.id % 4]} /></mesh>}
      </group>
    </group>
  );
}
function People({ g }) {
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
function Box({ b }) {
  const sign = useMemo(() => (b.sign ? signTexture(b.sign, b.roof) : null), [b.sign, b.roof]);
  return (
    <group position={[b.x, 0, b.z]}>
      <mesh position={[0, b.h / 2, 0]}><boxGeometry args={[b.w * 2, b.h, b.d * 2]} /><meshLambertMaterial color={b.color} /></mesh>
      {!b.wall && !b.crate && <mesh position={[0, b.h + 0.1, 0]}><boxGeometry args={[b.w * 2 + 0.3, 0.2, b.d * 2 + 0.3]} /><meshLambertMaterial color={b.roof} /></mesh>}
      {!b.wall && !b.crate && !b.lickable && b.id !== 'tower' && [-1, 1].map((s) => (
        <mesh key={s} position={[s * b.w * 0.5, b.h * 0.55, b.d + 0.02]}><planeGeometry args={[1.2, 1.2]} /><meshLambertMaterial color="#cfefff" /></mesh>
      ))}
      {!b.wall && !b.crate && !b.lickable && b.id !== 'tower' && <mesh position={[0, 1.1, b.d + 0.02]}><planeGeometry args={[1.3, 2.2]} /><meshLambertMaterial color="#7a4a2a" /></mesh>}
      {sign && <mesh position={[0, b.h * (b.id === 'tower' ? 0.8 : 0.85), b.d + 0.03]}><planeGeometry args={[Math.min(4, b.w * 1.6), 1.4]} /><meshBasicMaterial map={sign} /></mesh>}
      {b.lickable && (
        <>
          <mesh position={[b.w + 0.02, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[2.4, 1]} /><meshBasicMaterial color="#ff7ad8" /></mesh>
          <mesh position={[0, b.h + 0.8, 0]}><coneGeometry args={[0.45, 0.9, 10]} /><meshLambertMaterial color="#e0a043" /></mesh>
          <mesh position={[0, b.h + 1.35, 0]}><sphereGeometry args={[0.45, 12, 10]} /><meshLambertMaterial color="#ffb0d8" /></mesh>
          {[[-0.9, -1.8], [0.9, -1.8], [-0.9, 1.8], [0.9, 1.8]].map(([x, z], i) => <mesh key={i} position={[x, 0.35, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 0.3, 12]} /><meshLambertMaterial color="#2a2433" /></mesh>)}
        </>
      )}
      {b.id === 'tower' && [-1, 1].flatMap((sx) => [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} position={[sx * 1.6, 3, sz * 1.6]}><boxGeometry args={[0.3, 6, 0.3]} /><meshLambertMaterial color="#8a96a0" /></mesh>))}
    </group>
  );
}
function Town({ g }) {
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
      {trees.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 1, 0]}><cylinderGeometry args={[0.25, 0.3, 2, 8]} /><meshLambertMaterial color="#8a5a30" /></mesh>
          <mesh position={[0, 2.6, 0]}><sphereGeometry args={[1.3, 10, 8]} /><meshLambertMaterial color={i % 2 ? '#3a9a4a' : '#4ab85a'} /></mesh>
        </group>
      ))}
      {GOLDEN.map((gg) => (
        <group key={gg.id} position={[gg.x, gg.y, gg.z]} ref={(el) => { gold.current[gg.id] = el; }} scale={0.7}>
          <mesh><boxGeometry args={[0.6, 0.45, 0.9]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} roughness={0.3} transparent /></mesh>
          <mesh position={[0, 0.35, 0.45]}><boxGeometry args={[0.35, 0.35, 0.4]} /><meshStandardMaterial color="#ffd23d" metalness={0.6} roughness={0.3} transparent /></mesh>
          <mesh position={[0, 0.62, 0.38]}><coneGeometry args={[0.06, 0.3, 6]} /><meshStandardMaterial color="#ffb000" transparent /></mesh>
        </group>
      ))}
    </>
  );
}

// ---------- camera, game loop, floating text ----------
function Loop({ g, input, cam, onTick, labels }) {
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
    step(g, { mx, mz, jump: ip.jump, butt: ip.butt, lick: ip.lick, sprint: ip.sprint }, dt);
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

export default function GoatTown({ kid, household, onEnd }) {
  const game = useRef(null);
  if (!game.current) game.current = newGame(Math.random, kid?.goat || {});
  const g = game.current;
  const input = useRef({ stick: { x: 0, y: 0 }, keyX: 0, keyY: 0, jump: false, butt: false, lick: false, sprint: false });
  const stick = useRef({ x: 0, y: 0 });
  const cam = useRef({ yaw: Math.PI, idle: 0 });
  const labels = useRef({ says: [], pops: [] });
  const [hud, setHud] = useState({ score: 0, mult: 1, found: g.found.size, done: g.done.size });
  const [panel, setPanel] = useState(kid?.goat ? null : 'help');
  const [toast, setToast] = useState('');
  const lastHud = useRef(0);
  const keys = useRef(new Set());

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
    if (now - lastHud.current > 120) {
      lastHud.current = now;
      setHud({ score: Math.round(g.score), mult: g.mult, found: g.found.size, done: g.done.size });
    }
  };

  useEffect(() => {
    const down = (e) => {
      if (KEYS[e.code]) { keys.current.add(e.code); e.preventDefault(); }
      if (e.code === 'Space') { input.current.jump = true; e.preventDefault(); }
      if (e.code === 'KeyF' || e.code === 'KeyJ') input.current.butt = true;
      if (e.code === 'KeyE' || e.code === 'KeyK') input.current.lick = true;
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
  }, []);

  // drag on the town to turn the camera
  const drag = useRef(null);
  const hold = (key) => ({
    onPointerDown: (e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); input.current[key] = true; if (key === 'butt') sfx.bonk?.(); },
    onPointerUp: () => { input.current[key] = false; },
    onPointerCancel: () => { input.current[key] = false; },
    onPointerLeave: () => { if (key !== 'lick') input.current[key] = false; },
  });
  const leave = () => { save(); onEnd(points(g)); };

  return (
    <div className="gt" onPointerDown={(e) => { drag.current = { x: e.clientX, id: e.pointerId }; }}
      onPointerMove={(e) => { if (drag.current?.id === e.pointerId) { cam.current.yaw -= (e.clientX - drag.current.x) * 0.008; cam.current.idle = 0; drag.current.x = e.clientX; } }}
      onPointerUp={() => { drag.current = null; }}>
      <Canvas camera={{ fov: 55, position: [0, 6, 20] }} dpr={[1, 1.5]}>
        <color attach="background" args={['#9fdcff']} />
        <fog attach="fog" args={['#9fdcff', 60, 140]} />
        <hemisphereLight args={['#ffffff', '#6a9a4a', 1.1]} />
        <directionalLight position={[20, 30, 10]} intensity={1.2} />
        <Town g={g} />
        <Stuff g={g} />
        <People g={g} />
        <Goat g={g} />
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
        <button className="small secondary" aria-label="How to play" onClick={() => setPanel('help')}>❓</button>
        <button className="small" onClick={leave}>Done</button>
      </div>
      <div onPointerDown={(e) => e.stopPropagation()}><Joystick input={stick} /></div>
      <div className="gt-btns" onPointerDown={(e) => e.stopPropagation()}>
        <button className="gt-btn lick" {...hold('lick')}>👅<small>Lick</small></button>
        <button className="gt-btn butt" {...hold('butt')}>💥<small>Bonk</small></button>
        <button className="gt-btn jump" {...hold('jump')}>⬆️<small>Jump</small></button>
        <button className={`gt-btn run ${input.current.sprint ? 'on' : ''}`} onClick={() => { input.current.sprint = !input.current.sprint; setHud((h) => ({ ...h })); }}>💨<small>Run</small></button>
      </div>
      {toast && <div className="kd-toast">{toast}</div>}
      {panel && (
        <div className="ff-sheet" onPointerDown={(e) => e.stopPropagation()} onClick={() => setPanel(null)}>
          <div className="ff-sheet-in" onClick={(e) => e.stopPropagation()}>
            {panel === 'help' && (
              <>
                <h2>🐐 Welcome to Goat Town!</h2>
                <ul className="ff-help">
                  <li><b>Stick</b> to walk, <b>💨 Run</b> to go fast. Drag the town to look around.</li>
                  <li><b>💥 Bonk</b> to headbutt stuff and people. They flop like noodles (then get right back up).</li>
                  <li><b>👅 Lick</b>: hold it to grab things with your tongue and drag them. Let go to toss!</li>
                  <li><b>⬆️ Jump</b>, then jump again in the air to do a flip.</li>
                  <li>Do chaos fast for a <b>combo</b> (up to ×5)!</li>
                  <li>Do <b>✅ missions</b> and find <b>🐐 golden goats</b> for big points. Bounce on trampolines to reach roofs!</li>
                </ul>
                <p className="muted ff-center">Keyboard: WASD/arrows, Space jump, F bonk, E lick, Shift run</p>
                <button onClick={() => setPanel(null)}>Let's goat! 🐐</button>
              </>
            )}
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
