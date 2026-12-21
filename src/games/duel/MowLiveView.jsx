// Mow Town live: what each kid sees. Your mower drives (and mows) on your
// device right away; the host's lawn, the dog, the gnomes and your friend's
// mower come in a few times a second.
import { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import Joystick from '../../world/Joystick.jsx';
import { Lawn, Flowers, Yard, Stuff, Mower, Dog, Clippings } from '../mow-town/MowArt.jsx';
import { MowLoop, useMowKeys } from '../mow-town/MowTown.jsx';
import { newJob, step, progress, FINISH_AT } from '../mow-town/engine.js';
import { shopFromSave, mowerStats } from '../mow-town/shop.js';
import { tidy, mergeLawn, lawnFor } from './mow.js';

const GLIDE = 200;
const SEND_MS = 100;
const lerp = (a, b, k) => a + (b - a) * k;
const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

export default function MowLiveView({ state: raw, me, names, send, kid }) {
  const R = useRef(null);
  if (!R.current) {
    const shop = shopFromSave(kid?.mow);
    const look = { mower: shop.mower, color: shop.color, pattern: shop.pattern, hat: shop.hat, levels: shop.levels };
    R.current = { shop, look, g: null, raw: null, s: null, prev: null, at: 0, sentAt: 0, finish: false, friendPose: { current: null }, myPose: { current: null }, seenLawn: '' };
  }
  const H = R.current;
  H.send = send;
  if (raw !== H.raw) { H.raw = raw; H.prev = H.s; H.s = tidy(raw); H.at = performance.now(); }
  const s = H.s;
  const seat = Math.max(0, (s?.seats || []).indexOf(me));
  const friend = seat === 0 ? 1 : 0;
  // my own copy of the lawn (same layout as the host's), with just my mower
  if (!H.g && s) {
    const lawn = lawnFor(s.mode);
    H.g = newJob(lawn, [{ id: me, st: mowerStats(H.shop) }]);
    H.g.noDog = true;
    const m = H.g.mowers[0];
    m.x = (seat - (s.seats.length - 1) / 2) * 2.5;
    H.myPose.current = m;
  }
  const g = H.g;
  const input = useRef({ stick: { x: 0, y: 0 }, keyX: 0, keyY: 0 });
  const stick = useRef({ x: 0, y: 0 });
  const labels = useRef([]);
  const [, force] = useState(0);
  const last = useRef(0);
  useMowKeys(input);
  if (!g) return <div className="gt mt" />;

  const stepFn = (gg, inp, dt) => {
    const cur = H.s;
    const playing = cur?.phase === 'play';
    step(gg, playing ? { [me]: inp } : {}, dt);
    if (!cur) return;
    // what the host has mowed (both of us), the dog, gnomes, sprinklers
    if (cur.lawn !== H.seenLawn) { H.seenLawn = cur.lawn; mergeLawn(gg, cur.lawn); }
    const m = gg.mowers[0];
    const mine = cur.ms[seat];
    if (mine) { m.bag = Math.round(mine[4] * m.st.bag); m.hat = mine[5] === 1; }
    const k = Math.min(1, (performance.now() - H.at) / GLIDE);
    const old = H.prev?.ms?.[friend];
    const f = cur.ms[friend];
    if (f) { const o = old || f; H.friendPose.current = { x: lerp(o[0], f[0], k), z: lerp(o[1], f[1], k), yaw: lerpA(o[2], f[2], k), speed: f[3], hat: f[5] === 1 }; }
    if (cur.dog && gg.dog) {
      const o = H.prev?.dog || cur.dog;
      Object.assign(gg.dog, { x: lerp(o[0], cur.dog[0], k), z: lerp(o[1], cur.dog[1], k), yaw: lerpA(o[2], cur.dog[2], k), hat: cur.dog[3] >= 0 ? cur.seats[cur.dog[3]] : null });
    }
    cur.gn.forEach((x, i) => { const gn = gg.gnomes[i]; if (gn) { gn.x = x[0]; gn.y = x[1]; gn.z = x[2]; gn.down = x[3] === 1; gn.vy = null; } });
    cur.sp.forEach((a, i) => { if (gg.sprinklers[i]) gg.sprinklers[i].a = a; });
    // tell the host where I am
    const now = performance.now();
    if (playing && now - H.sentAt > SEND_MS) {
      H.sentAt = now;
      H.send({ x: Math.round(m.x * 100) / 100, z: Math.round(m.z * 100) / 100, yaw: Math.round(m.yaw * 100) / 100, speed: Math.round(m.speed * 10) / 10, look: H.look, finish: H.finish });
    }
  };
  const onTick = () => {
    input.current.stick = stick.current;
    g.events = [];
    const now = performance.now();
    if (now - last.current > 200) { last.current = now; force((n) => n + 1); }
  };
  const lawn = lawnFor(s?.mode);
  const fLook = s?.looks?.[friend];
  const p = Math.max(s?.prog || 0, progress(g));
  const mine = s?.ms?.[seat];
  const countdown = s?.phase === 'countdown' ? Math.max(0, (s.startAt - Date.now()) / 1000) : 0;
  const hats = Object.fromEntries((s?.seats || []).map((id, i) => [id, s.looks?.[i]?.hat || 'cap']));
  return (
    <div className="gt mt">
      <Canvas camera={{ fov: 50, position: [0, 14, 20] }} dpr={[1, 1.5]}>
        <color attach="background" args={['#bfe8ff']} />
        <hemisphereLight args={['#ffffff', '#5a8a3a', 1.15]} />
        <directionalLight position={[10, 20, 10]} intensity={1.1} />
        <Yard g={g} />
        <Lawn g={g} />
        <Flowers g={g} />
        <Stuff g={g} />
        <Dog g={g} hats={hats} />
        <Mower type={H.look.mower} color={H.look.color} pattern={H.look.pattern} hat={H.look.hat} poseRef={H.myPose} />
        {fLook && <Mower key={`${fLook.mower}${fLook.color}${fLook.pattern}${fLook.hat}`} type={fLook.mower} color={fLook.color} pattern={fLook.pattern} hat={fLook.hat} poseRef={H.friendPose} />}
        <Clippings g={g} />
        <MowLoop g={g} me={me} input={input} labels={labels} onTick={onTick} stepFn={stepFn} />
      </Canvas>
      <div className="gt-labels">{Array.from({ length: 10 }, (_, i) => <div key={i} className="gt-pop" ref={(el) => { labels.current[i] = el; }} />)}</div>
      <div className="mt-hud">
        <span className="pill">{lawn.who} with {names[friend] || 'Friend'}</span>
        <div className="mt-bar"><i style={{ width: `${p * 100}%` }} /><span>🌱 {Math.floor(p * 100)}% mowed</span></div>
        <div className={`mt-bar bag ${(mine?.[4] || 0) >= 1 ? 'full' : ''}`}><i style={{ width: `${(mine?.[4] || 0) * 100}%` }} /><span>🛍️ Bag</span></div>
        {p >= FINISH_AT && !H.finish && <button className="small" onClick={() => { H.finish = true; force((n) => n + 1); }}>✅ Finish</button>}
      </div>
      {countdown > 0 && <div className="gt-launch">{Math.ceil(countdown)}</div>}
      {mine && mine[5] === 0 && <div className="kd-toast">🐶 The dog has your hat! Catch him!</div>}
      <div><Joystick input={stick} /></div>
    </div>
  );
}
