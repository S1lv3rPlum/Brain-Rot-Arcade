// Sugar Rush Mini Golf (1998): 9 candy holes. Put your finger down, pull
// back and aim (the arrow grows with power), then let go to putt.
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sfx } from '../../lib/sound.js';
import { useExitButton } from '../kit.jsx';
import { FollowerPet } from '../../world/GamePet.jsx';
import { HOLES, COURSE_PAR, MAX_STROKES, newBall, shoot, step, holePoints, scoreName } from './golf.js';
import { Hole, Ball, AimArrow } from './GolfArt.jsx';

const PULL = 150; // px of pull for a full-power putt
const v3 = new THREE.Vector3();

function Rig({ ballRef, cam, h, clock, onEvents, overview }) {
  useFrame(({ camera, size }, dt) => {
    const d = Math.min(dt, 0.05);
    clock.current += d;
    const b = ballRef.current;
    if (b.moving) onEvents(step(h, b, clock.current, d));
    const far = size.width < size.height ? 1.35 : 1;
    if (overview) {
      const [x0, z0, x1, z1] = h.bounds;
      v3.set((x0 + x1) / 2, Math.max(x1 - x0, z1 - z0) * 1.25 * far, (z0 + z1) / 2 + 2);
      camera.position.lerp(v3, 0.1);
      camera.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2);
      return;
    }
    const y = cam.current.yaw;
    v3.set(b.x + Math.sin(y) * 4.6 * far, 3.1 * far, b.z + Math.cos(y) * 4.6 * far);
    camera.position.lerp(v3, b.moving ? 0.06 : 0.12);
    camera.lookAt(b.x - Math.sin(y) * 2, 0, b.z - Math.cos(y) * 2);
  });
  return null;
}

// camera starts behind the ball, looking at the cup
const yawTo = (b, h) => Math.atan2(b.x - h.cup[0], b.z - h.cup[1]);

export default function MiniGolf({ kid, onEnd, exitRef }) {
  const [hole, setHole] = useState(0);
  const h = HOLES[hole];
  const ballRef = useRef(newBall(h));
  const clock = useRef(0);
  const cam = useRef({ yaw: yawTo(ballRef.current, h) });
  const aim = useRef(null);
  const drag = useRef(null);
  const [strokes, setStrokes] = useState(0);
  const [card, setCard] = useState([]); // strokes per finished hole
  const [msg, setMsg] = useState('');
  const [phase, setPhase] = useState('intro'); // intro, aim, roll, sunk, done
  const [overview, setOverview] = useState(false);
  const [, force] = useState(0);
  const strokesRef = useRef(0);
  const turning = useRef(0);
  const timers = useRef([]);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // hold the arrow buttons to turn the camera
  useEffect(() => {
    let raf;
    const loop = () => { if (turning.current) { cam.current.yaw += turning.current * 0.035; } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const finishHole = (n) => {
    const name = scoreName(n, h.par);
    setMsg(`${name} ${n === 1 ? '🏆' : n < h.par ? '🎉' : ''}`);
    const next = [...card, n];
    setCard(next);
    setPhase('sunk');
    later(() => {
      setMsg('');
      if (hole + 1 >= HOLES.length) { setPhase('done'); return; }
      const nh = HOLES[hole + 1];
      ballRef.current = newBall(nh); clock.current = 0;
      cam.current.yaw = yawTo(ballRef.current, nh);
      strokesRef.current = 0; setStrokes(0); setHole(hole + 1); setPhase('intro'); setOverview(false);
    }, 2200);
  };

  const onEvents = (evs) => {
    for (const e of evs) {
      if (e === 'bump') sfx.point();
      else if (e === 'wall') sfx.tap();
      else if (e === 'jump') sfx.hop?.();
      else if (e === 'splash') {
        sfx.bonk(); strokesRef.current += 1; setStrokes(strokesRef.current);
        setMsg('🍫 Splash! +1 stroke'); later(() => setMsg(''), 1500); setPhase('aim');
      } else if (e === 'sink') { sfx.win(); finishHole(strokesRef.current); }
      else if (e === 'stop') {
        if (strokesRef.current >= MAX_STROKES) { setMsg('Picked up! 🍬'); finishHole(MAX_STROKES + 1); } else setPhase('aim');
      }
    }
    if (evs.length) force((n) => n + 1);
  };

  // pull back and aim
  const down = (e) => {
    if (phase !== 'aim' || ballRef.current.moving) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x; const dy = e.clientY - d.y;
    const y = cam.current.yaw;
    // on screen, up is the way the camera looks; pulling down shoots up
    const fx = -Math.sin(y); const fz = -Math.cos(y); // forward
    const rx = Math.cos(y); const rz = -Math.sin(y); // right
    const sx = rx * -dx + fx * dy; const sz = rz * -dx + fz * dy;
    aim.current = { dx: sx, dz: sz, power: Math.min(1, Math.hypot(dx, dy) / PULL) };
  };
  const up = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const a = aim.current; aim.current = null;
    if (!a || a.power < 0.06) return;
    shoot(ballRef.current, a.dx, a.dz, a.power);
    strokesRef.current += 1; setStrokes(strokesRef.current);
    setPhase('roll'); setOverview(false);
    sfx.tap();
  };

  const points = card.reduce((s, n, i) => s + holePoints(n, HOLES[i].par), 0);
  const total = card.reduce((a, b) => a + b, 0);
  const parSoFar = card.reduce((s, _, i) => s + HOLES[i].par, 0);
  const leave = (goBack) => { if (points > 0) onEnd(points); else goBack(); };
  useExitButton(exitRef, leave);
  const rel = (n) => (n === 0 ? 'E' : n > 0 ? `+${n}` : `${n}`);

  if (phase === 'done') {
    return (
      <div className="screen golf-done">
        <h1>⛳ Course done!</h1>
        <table className="golf-card">
          <thead><tr><th>Hole</th>{HOLES.map((_, i) => <th key={i}>{i + 1}</th>)}<th>Total</th></tr></thead>
          <tbody>
            <tr><td>Par</td>{HOLES.map((x, i) => <td key={i}>{x.par}</td>)}<td>{COURSE_PAR}</td></tr>
            <tr><td>You</td>{card.map((n, i) => <td key={i} className={n < HOLES[i].par ? 'good' : n > HOLES[i].par ? 'bad' : ''}>{n}</td>)}<td><b>{total}</b></td></tr>
          </tbody>
        </table>
        <p>{rel(total - COURSE_PAR)} for the course · {points} points</p>
        <button onClick={() => onEnd(points)}>Get my tickets 🎟️</button>
      </div>
    );
  }

  return (
    <div className="gt golf" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <Canvas shadows camera={{ fov: 55, position: [0, 6, 10] }} dpr={[1, 1.5]}>
        <color attach="background" args={['#bfe8ff']} />
        <hemisphereLight args={['#ffffff', '#ffb8d8', 1.1]} />
        <directionalLight position={[6, 12, 8]} intensity={1.2} castShadow />
        <Rig ballRef={ballRef} cam={cam} h={h} clock={clock} onEvents={onEvents} overview={overview} />
        <Hole key={hole} h={h} clock={clock} />
        <Ball ballRef={ballRef} />
        <AimArrow ballRef={ballRef} aim={aim} />
        <FollowerPet kid={kid} get={() => { const b = ballRef.current; return { x: b.x, z: b.z, yaw: cam.current.yaw + Math.PI }; }} back={-1.2} side={1.4} scale={1} />
      </Canvas>
      <div className="golf-hud">
        <span className="pill">⛳ {hole + 1}/9 · {h.name}</span>
        <span className="pill">Par {h.par} · Strokes {strokes}</span>
        <span className="pill">{rel(total - parSoFar)}</span>
      </div>
      {phase === 'intro' && (
        <div className="golf-intro" onPointerDown={(e) => e.stopPropagation()}>
          <h2>Hole {hole + 1}: {h.name}</h2>
          <p>Par {h.par}</p>
          {hole === 0 && <p className="small">Put your finger down, <b>pull back</b> and aim. The arrow grows as you pull. Let go to putt!</p>}
          <button onClick={() => { sfx.tap(); setPhase('aim'); }}>Let&apos;s putt! ⛳</button>
        </div>
      )}
      {phase === 'aim' && !overview && <div className="golf-tip">👆 Pull back to aim</div>}
      {msg && <div className="golf-msg">{msg}</div>}
      <div className="golf-btns" onPointerDown={(e) => e.stopPropagation()}>
        <button className="gt-btn" aria-label="Turn left" onPointerDown={() => { turning.current = 1; }} onPointerUp={() => { turning.current = 0; }} onPointerLeave={() => { turning.current = 0; }}>⟲</button>
        <button className={`gt-btn ${overview ? 'on' : ''}`} aria-label="See the whole hole" onClick={() => setOverview((o) => !o)}>👁️</button>
        <button className="gt-btn" aria-label="Turn right" onPointerDown={() => { turning.current = -1; }} onPointerUp={() => { turning.current = 0; }} onPointerLeave={() => { turning.current = 0; }}>⟳</button>
      </div>
    </div>
  );
}
