// Live mini golf view: both balls on the same hole, take turns putting.
// Rolls are replayed here from the host's numbers with the same physics.
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sfx } from '../../lib/sound.js';
import { HOLES, COURSE_PAR, newBall, shoot, step, scoreName } from '../mini-golf/golf.js';
import { Hole, Ball, AimArrow } from '../mini-golf/GolfArt.jsx';
import { seatOf, cardOf } from './golf.js';

const PULL = 150;
const STEP = 1 / 60; // must match simulate() in golf.js
export const SEAT_COLORS = ['#ff5fa8', '#3cb4ff'];
const v3 = new THREE.Vector3();
const yawTo = (b, h) => Math.atan2(b.x - h.cup[0], b.z - h.cup[1]);
const list = (a) => (Array.isArray(a) ? a : a && typeof a === 'object' ? Object.values(a) : []);

function Rig({ live, cam, clock, overview }) {
  useFrame(({ camera, size }, dt) => {
    const L = live.current;
    const h = HOLES[L.hole];
    clock.current = (Date.now() - L.holeAt) / 1000 + L.offset;
    // replay the roll in fixed steps so it lands where the host said
    const r = L.roll;
    if (r && r.ball.moving) {
      r.acc += Math.min(dt, 0.1);
      while (r.acc >= STEP && r.ball.moving) {
        const evs = step(h, r.ball, r.t, STEP);
        r.t += STEP; r.acc -= STEP;
        for (const e of evs) {
          if (e === 'bump') sfx.point(); else if (e === 'wall') sfx.tap();
          else if (e === 'splash') { sfx.bonk(); L.say('🍫 Splash! +1 stroke'); } else if (e === 'sink') sfx.win();
        }
      }
      if (!r.ball.moving) L.rollDone();
    }
    L.sync();
    const far = size.width < size.height ? 1.35 : 1;
    if (overview) {
      const [x0, z0, x1, z1] = h.bounds;
      v3.set((x0 + x1) / 2, Math.max(x1 - x0, z1 - z0) * 1.25 * far, (z0 + z1) / 2 + 2);
      camera.position.lerp(v3, 0.1);
      camera.lookAt((x0 + x1) / 2, 0, (z0 + z1) / 2);
      return;
    }
    const b = L.focus();
    const y = cam.current.yaw;
    v3.set(b.x + Math.sin(y) * 4.6 * far, 3.1 * far, b.z + Math.cos(y) * 4.6 * far);
    camera.position.lerp(v3, b.moving ? 0.06 : 0.1);
    camera.lookAt(b.x - Math.sin(y) * 2, 0, b.z - Math.cos(y) * 2);
  });
  return null;
}

export default function GolfLiveView({ state, me, names, send }) {
  const seat = seatOf(state, me);
  const mine = seat - 1;
  const hole = state.hole || 0;
  const h = HOLES[hole];
  const balls = list(state.balls);
  const sunk = list(state.sunk);
  const strokes = list(state.strokes);
  const shot = state.shot || { n: 0 };
  const turn = state.turn ?? 0;
  const [rolling, setRolling] = useState(false);
  const [msg, setMsg] = useState('');
  const [overview, setOverview] = useState(false);
  const [pending, setPending] = useState(false);
  const [now, setNow] = useState(Date.now());
  const cam = useRef({ yaw: 0 });
  const clock = useRef(0);
  const aim = useRef(null);
  const drag = useRef(null);
  const turning = useRef(0);
  const ballRefs = [useRef(newBall(h)), useRef(newBall(h))];
  const msgT = useRef(0);
  const say = (m) => { setMsg(m); clearTimeout(msgT.current); msgT.current = setTimeout(() => setMsg(''), 1800); };
  useEffect(() => () => clearTimeout(msgT.current), []);

  // everything the 3D loop needs, kept fresh every render
  const live = useRef({ offset: 0, roll: null, lastShot: shot.n, hole: -1 });
  const L = live.current;
  L.say = say;
  L.holeAt = state.holeAt || state.startAt || Date.now();
  L.sync = () => {
    [0, 1].forEach((i) => {
      const b = ballRefs[i].current;
      if (L.roll && L.roll.who === i) { Object.assign(b, L.roll.ball); return; }
      const p = balls[i] || { x: h.tee[0], z: h.tee[1] };
      Object.assign(b, { x: p.x, z: p.z, y: 0, vx: 0, vz: 0, moving: false, sunk: !!sunk[i] });
    });
    // two balls on the same spot: scoot the waiting one aside so both show
    const [b0, b1] = ballRefs.map((r) => r.current);
    if (!b0.sunk && !b1.sunk && Math.hypot(b0.x - b1.x, b0.z - b1.z) < 0.36) {
      const w = L.roll ? 1 - L.roll.who : 1 - turn;
      ballRefs[w].current.x += 0.4;
    }
  };
  L.focus = () => ballRefs[L.roll ? L.roll.who : turn].current;
  L.rollDone = () => {
    const r = L.roll; L.roll = null; setRolling(false);
    const s = live.current.state;
    if (!s) return;
    const i = r.who; const n = list(s.strokes)[i];
    const who = i === mine ? 'You' : names[i] || 'Them';
    if (r.shot.in) say(`${who}: ${scoreName(n, HOLES[s.hole].par)} ${n === 1 ? '🏆' : '⛳'}`);
    else if (r.shot.picked) say(`${who}: picked up 🍬`);
    // point the camera at whoever goes next
    const nb = list(s.balls)[s.turn ?? 0];
    if (nb) cam.current.yaw = yawTo(nb, HOLES[s.hole]);
  };
  L.state = state;

  // a new hole: reset the camera and clock
  if (L.hole !== hole) {
    L.hole = hole; L.offset = 0; L.roll = null;
    const b = balls[turn] || { x: h.tee[0], z: h.tee[1] };
    cam.current.yaw = yawTo(b, h);
  }
  // a new shot came in: replay it
  useEffect(() => {
    if (!shot.n || shot.n === L.lastShot) return;
    L.lastShot = shot.n;
    setPending(false); setOverview(false);
    const b = { ...newBall(h), x: shot.from.x, z: shot.from.z, last: [shot.from.x, shot.from.z] };
    shoot(b, shot.dx, shot.dz, shot.p);
    // line the clock up with the shooter's so the windmill matches
    L.offset = shot.t0 - (Date.now() - L.holeAt) / 1000;
    L.roll = { who: shot.who, ball: b, t: shot.t0, acc: 0, shot };
    setRolling(true);
    if (shot.who !== mine) sfx.tap();
  }, [shot.n]); // eslint-disable-line react-hooks/exhaustive-deps

  // hold-to-turn camera and a slow clock for the countdown
  useEffect(() => {
    let raf;
    const loop = () => { if (turning.current) cam.current.yaw += turning.current * 0.035; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => { cancelAnimationFrame(raf); clearInterval(iv); };
  }, []);

  const myTurn = state.phase === 'play' && turn === mine && !sunk[mine] && !rolling && !pending && !(sunk[0] && sunk[1]) && !(shot.until > now + 50 && L.roll);
  const down = (e) => {
    if (!myTurn) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x; const dy = e.clientY - d.y;
    const y = cam.current.yaw;
    const fx = -Math.sin(y); const fz = -Math.cos(y);
    const rx = Math.cos(y); const rz = -Math.sin(y);
    aim.current = { dx: rx * -dx + fx * dy, dz: rz * -dx + fz * dy, power: Math.min(1, Math.hypot(dx, dy) / PULL) };
  };
  const up = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const a = aim.current; aim.current = null;
    if (!a || a.power < 0.06 || !myTurn) return;
    setPending(true);
    sfx.tap();
    send({ shot: { s: Date.now(), dx: a.dx, dz: a.dz, p: a.power, t: Math.max(0, clock.current) } });
  };
  // if the shot got lost, let them try again
  useEffect(() => {
    if (!pending) return undefined;
    const t = setTimeout(() => setPending(false), 4000);
    return () => clearTimeout(t);
  }, [pending]);

  const name = (i) => (i === mine ? 'You' : names[i] || 'Friend');
  const total = (i) => cardOf(state, i).reduce((a, b) => a + b, 0);
  const holeOver = sunk[0] && sunk[1] && !rolling;
  const count = state.phase === 'countdown' ? Math.max(1, Math.ceil((state.startAt - now) / 1000)) : 0;

  return (
    <div className="gt golf" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <Canvas shadows camera={{ fov: 55, position: [0, 6, 10] }} dpr={[1, 1.5]}>
        <color attach="background" args={['#bfe8ff']} />
        <hemisphereLight args={['#ffffff', '#ffb8d8', 1.1]} />
        <directionalLight position={[6, 12, 8]} intensity={1.2} castShadow />
        <Rig live={live} cam={cam} clock={clock} overview={overview} />
        <Hole key={hole} h={h} clock={clock} />
        <Ball ballRef={ballRefs[0]} color={SEAT_COLORS[0]} />
        <Ball ballRef={ballRefs[1]} color={SEAT_COLORS[1]} />
        {mine >= 0 && <AimArrow ballRef={ballRefs[mine]} aim={aim} />}
      </Canvas>
      <div className="golf-hud">
        <span className="pill">⛳ {hole + 1}/9 · {h.name} · Par {h.par}</span>
        {[0, 1].map((i) => (
          <span key={i} className="pill" style={{ borderBottom: `3px solid ${SEAT_COLORS[i]}` }}>
            {name(i)}: {strokes[i] || 0}{sunk[i] ? ' ✅' : ''} · {total(i)}
          </span>
        ))}
      </div>
      {count > 0 && <div className="golf-msg">{count}</div>}
      {state.phase === 'play' && !holeOver && !rolling && !pending && (
        <div className="golf-tip">{myTurn ? '👆 Your turn! Pull back to aim' : `⏳ ${name(turn)}'s turn`}</div>
      )}
      {msg && <div className="golf-msg">{msg}</div>}
      {holeOver && state.phase === 'play' && (
        <div className="golf-intro">
          <h2>Hole {hole + 1} done!</h2>
          {[0, 1].map((i) => <p key={i}><b style={{ color: SEAT_COLORS[i] }}>●</b> {name(i)}: {strokes[i]} ({scoreName(strokes[i], h.par)})</p>)}
          <p className="small">{hole + 1 < HOLES.length ? 'Next hole coming up…' : 'Adding up the scores…'}</p>
        </div>
      )}
      {state.phase === 'done' && (
        <div className="golf-final">
          <table className="golf-card">
            <thead><tr><th>Hole</th>{HOLES.map((_, i) => <th key={i}>{i + 1}</th>)}<th>Tot</th></tr></thead>
            <tbody>
              <tr><td>Par</td>{HOLES.map((x, i) => <td key={i}>{x.par}</td>)}<td>{COURSE_PAR}</td></tr>
              {[0, 1].map((p) => (
                <tr key={p}><td style={{ color: SEAT_COLORS[p] }}>{name(p)}</td>{cardOf(state, p).map((n, i) => <td key={i} className={n < HOLES[i].par ? 'good' : n > HOLES[i].par ? 'bad' : ''}>{n}</td>)}<td><b>{total(p)}</b></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="golf-btns" onPointerDown={(e) => e.stopPropagation()}>
        <button className="gt-btn" aria-label="Turn left" onPointerDown={() => { turning.current = 1; }} onPointerUp={() => { turning.current = 0; }} onPointerLeave={() => { turning.current = 0; }}>⟲</button>
        <button className={`gt-btn ${overview ? 'on' : ''}`} aria-label="See the whole hole" onClick={() => setOverview((o) => !o)}>👁️</button>
        <button className="gt-btn" aria-label="Turn right" onPointerDown={() => { turning.current = -1; }} onPointerUp={() => { turning.current = 0; }} onPointerLeave={() => { turning.current = 0; }}>⟳</button>
      </div>
    </div>
  );
}
