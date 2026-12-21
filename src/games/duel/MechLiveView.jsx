// Mech Mayhem live: what each kid sees. Your mech walks on your device; the
// fight (health, shots, robots, your friend) comes from the host.
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Joystick from '../../world/Joystick.jsx';
import { Mech } from '../mech-mayhem/MechArt.jsx';
import { Arena, Bots, Effects, aimCamera, placeArrows } from '../mech-mayhem/MechMayhem.jsx';
import { newBattle, step, BOTS } from '../mech-mayhem/engine.js';
import { garageFromSave, WEAPONS, GADGETS } from '../mech-mayhem/parts.js';
import { tidy, ROUND_TIME, WIN_ROUNDS } from './mech.js';

const BOT_KINDS = Object.keys(BOTS);
const SHOT_KINDS = ['bolt', 'rocket', 'plasma', 'homing', 'enemy', 'bubble', 'toast'];
const GLIDE = 110;
const SEND_MS = 90;
const v3 = new THREE.Vector3();
const lerp = (a, b, k) => a + (b - a) * k;
const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const spawnZ = (mode, i) => (mode === 'vs' ? (i ? -16 : 16) : 14);

function Loop({ H, input, labels, onTick }) {
  const { camera, size } = useThree();
  useFrame((_, raw) => {
    const dt = Math.min(0.05, raw);
    const s = H.s;
    const L = H.local; const lm = L.mechs[0];
    const mine = s?.ms?.[H.seat];
    const alive = !mine || mine[8] === 1;
    const ip = input.current;
    const playing = s?.phase === 'play' && !(s.pause > 0) && alive;
    // walk my mech here
    const hadJet = lm.jet; const cdBefore = lm.cdG;
    // in 1v1 the second kid looks from the other end, so the other mech is always up the screen
    const f = H.flip ? -1 : 1;
    step(L, { me: playing ? { mx: f * (ip.stick.x + ip.keyX), mz: f * (ip.stick.y + ip.keyY), gadget: ip.gadget } : {} }, dt);
    if (cdBefore <= 0 && lm.cdG > 0) H.gadgets += 1;
    if (hadJet && !lm.jet) H.slams += 1;
    ip.gadget = false;
    if (!alive && mine) { lm.x = mine[0]; lm.z = mine[1]; }
    // build what the drawings read
    const k = Math.min(1, (performance.now() - H.at) / GLIDE);
    const old = H.prev && H.prev.rc === s?.rc ? H.prev : null;
    const vg = H.vg;
    vg.t += dt;
    if (s) {
      const ob = new Map((old?.bots || []).map((b) => [b[0], b]));
      vg.bots = s.bots.map((b) => { const o = ob.get(b[0]) || b; return { id: b[0], kind: BOT_KINDS[b[1]] || 'drone', x: lerp(o[2], b[2], k), y: lerp(o[3], b[3], k), z: lerp(o[4], b[4], k), yaw: lerpA(o[5], b[5], k), hp: b[6], hurt: b[7] ? 0.1 : 0 }; });
      vg.shots = s.sh.map(([x, y, z, kind]) => ({ x, y, z, kind: SHOT_KINDS[kind] || 'bolt' }));
      vg.booms = s.bm.map(([x, y, z, r, t]) => ({ x, y, z, r, t }));
      vg.rings = s.rg.map(([x, z, r]) => ({ x, z, r }));
      vg.drops = s.dr.map(([x, z]) => ({ x, z }));
      vg.mechs = s.seats.map((id, i) => {
        const m = s.ms[i] || [0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0]; const o = old?.ms?.[i] || m;
        const me = i === H.seat;
        return {
          id, x: me ? lm.x : lerp(o[0], m[0], k), z: me ? lm.z : lerp(o[1], m[1], k), y: me ? lm.y : lerp(o[2], m[2], k),
          yaw: me ? lm.yaw : lerpA(o[3], m[3], k), aim: lerpA(o[4], m[4], k), hp: m[5], max: m[6], shieldT: m[7] ? 1 : 0, alive: m[8] === 1, beamL: m[9] || null, beamR: m[10] || null,
        };
      });
      H.poses.forEach((p, i) => { if (vg.mechs[i]) p.current = vg.mechs[i]; });
    }
    // tell the host
    const now = performance.now();
    if (s?.phase === 'play' && now - H.sentAt > SEND_MS) {
      H.sentAt = now;
      const auto = ip.auto;
      H.send({
        rc: s.rc, x: Math.round(lm.x * 100) / 100, z: Math.round(lm.z * 100) / 100, y: Math.round(lm.y * 100) / 100, yaw: Math.round(lm.yaw * 100) / 100,
        fireL: !!(ip.fireL || auto), fireR: !!(ip.fireR || auto), gadget: H.gadgets, slam: H.slams, build: H.gs.build, levels: H.gs.levels,
      });
    }
    // camera
    aimCamera(camera, size, lm.x, lm.z, H.flip);
    // arrows to robots, or to the other mech in 1v1
    placeArrows(H.arrows, H.s?.mode === 'vs' ? H.vg.mechs.filter((x, i) => i !== H.seat).map((x) => ({ ...x, kind: 'megabot' })) : H.vg.bots, camera, size);
    // floating words
    const pops = s?.pops || [];
    labels.current.forEach((el, i) => {
      if (!el) return;
      const p = pops[i];
      if (!p) { el.style.display = 'none'; return; }
      v3.set(p[1], p[3], p[2]).project(camera);
      el.style.display = 'block'; el.textContent = p[0]; el.className = `gt-pop ${p[5] ? 'big' : ''}`;
      el.style.transform = `translate(-50%, -100%) translate(${(v3.x * 0.5 + 0.5) * size.width}px, ${(-v3.y * 0.5 + 0.5) * size.height}px)`;
    });
    onTick();
  });
  return null;
}

export default function MechLiveView({ state: raw, me, names, send, kid }) {
  const R = useRef(null);
  if (!R.current) {
    const gs = garageFromSave(kid?.mech);
    R.current = {
      gs, local: newBattle([{ id: 'me', build: gs.build, levels: gs.levels }], Math.random, { waves: false }),
      raw: null, s: null, prev: null, at: 0, rc: -1, seat: 0, gadgets: 0, slams: 0, sentAt: 0,
      vg: { t: 0, bots: [], shots: [], booms: [], rings: [], drops: [], mechs: [] }, poses: [{ current: null }, { current: null }], arrows: [],
    };
  }
  const H = R.current;
  H.send = send;
  if (raw !== H.raw) { H.raw = raw; H.prev = H.s; H.s = tidy(raw); H.at = performance.now(); }
  const s = H.s;
  H.seat = Math.max(0, (s?.seats || []).indexOf(me));
  const mode = s?.mode || 'vs';
  H.flip = mode === 'vs' && H.seat === 1;
  // new round: back to my starting spot
  if (s && s.rc !== H.rc) {
    H.rc = s.rc;
    const lm = H.local.mechs[0];
    lm.x = (s.seats.length > 1 ? (H.seat - 0.5) * 5 : 0); lm.z = spawnZ(mode, H.seat); lm.y = 0; lm.vy = 0; lm.jet = 0; lm.yaw = H.seat ? 0 : Math.PI;
  }
  const input = useRef({ stick: { x: 0, y: 0 }, keyX: 0, keyY: 0, fireL: false, fireR: false, gadget: false, auto: true });
  const stick = useRef({ x: 0, y: 0 });
  const labels = useRef([]);
  const [, force] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    const keys = new Set();
    const sync = () => { let x = 0; let y = 0; for (const k of keys) { x += KEYS[k][0]; y += KEYS[k][1]; } input.current.keyX = x; input.current.keyY = y; };
    const down = (e) => { if (KEYS[e.code]) { keys.add(e.code); sync(); e.preventDefault(); } if (e.code === 'Space') { input.current.gadget = true; e.preventDefault(); } if (e.code === 'KeyJ') input.current.fireL = true; if (e.code === 'KeyK') input.current.fireR = true; };
    const up = (e) => { keys.delete(e.code); sync(); if (e.code === 'KeyJ') input.current.fireL = false; if (e.code === 'KeyK') input.current.fireR = false; };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);
  const onTick = () => {
    input.current.stick = stick.current;
    const now = performance.now();
    if (now - last.current > 150) { last.current = now; force((n) => n + 1); }
  };
  const hold = (key) => ({ onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); input.current[key] = true; }, onPointerUp: () => { input.current[key] = false; }, onPointerCancel: () => { input.current[key] = false; } });

  const friend = H.seat === 0 ? 1 : 0;
  const mine = s?.ms?.[H.seat];
  const boss = (s?.bots || []).find((b) => BOTS[BOT_KINDS[b[1]]]?.boss);
  const build = H.gs.build;
  const friendBuild = s?.bd?.[friend];
  const lm = H.local.mechs[0];
  const countdown = s?.phase === 'countdown' ? Math.max(0, (s.startAt - Date.now()) / 1000) : 0;
  return (
    <div className="gt mm">
      <Canvas camera={{ fov: 50, position: [0, 26, 34] }} dpr={[1, 1.5]}>
        <color attach="background" args={['#1b1f2e']} />
        <hemisphereLight args={['#ffffff', '#40485a', 1.1]} />
        <directionalLight position={[10, 30, 15]} intensity={1.2} />
        <Arena />
        <Mech build={build} poseRef={H.poses[H.seat]} />
        {friendBuild && <Mech key={JSON.stringify(friendBuild)} build={friendBuild} poseRef={H.poses[friend]} />}
        <Bots g={H.vg} />
        <Effects g={H.vg} />
        <Loop H={H} input={input} labels={labels} onTick={onTick} />
      </Canvas>
      <div className="gt-labels">{Array.from({ length: 6 }, (_, i) => <div key={i} className="gt-pop" ref={(el) => { labels.current[i] = el; }} />)}</div>
      <div className="mm-hud">
        <div className="mm-hp"><i style={{ width: `${((mine?.[5] || 0) / (mine?.[6] || 1)) * 100}%` }} /><span>❤️ {mine?.[5] ?? '…'}</span></div>
        {mode === 'vs'
          ? <><span className="pill">{names[0] || 'P1'} {s?.wins?.[0] || 0} – {s?.wins?.[1] || 0} {names[1] || 'P2'}</span><span className="pill">⏱ {Math.ceil(s?.roundT ?? ROUND_TIME)}</span></>
          : <><span className="pill">🌊 Wave {s?.wave || 1}</span><span className="pill">🪙 {s?.coins || 0}</span><span className="pill">💥 {s?.kills || 0}</span></>}
      </div>
      {boss && <div className="mm-boss"><b>{BOTS[BOT_KINDS[boss[1]]].name}</b><div className="mm-hp boss"><i style={{ width: `${boss[6]}%` }} /></div></div>}
      {countdown > 0 && <div className="gt-launch">{Math.ceil(countdown)}</div>}
      {mode === 'vs' && (s?.pause || 0) > 0 && (
        <div className="gt-launch mm-banner">{s.lastWinner === -2 ? 'Tie round!' : s.lastWinner === H.seat ? 'You win the round! 🏆' : `${names[s.lastWinner] || 'Friend'} wins the round!`}<br /><small>First to {WIN_ROUNDS} wins</small></div>
      )}
      {mine && mine[8] === 0 && (s?.pause || 0) <= 0 && <div className="gt-launch mm-banner">{mode === 'team' ? '💥 Down! Back up next wave' : '💥 KO!'}</div>}
      <div className="gt-labels">{Array.from({ length: 6 }, (_, i) => <div key={i} className="mm-arrow" ref={(el) => { H.arrows[i] = el; }}>➤</div>)}</div>
      <div><Joystick input={stick} /></div>
      {!input.current.auto && <div className="mm-auto-off">🎯 Auto-fire is OFF: hold your arm buttons to shoot</div>}
      <div className="gt-btns mm-btns">
        <button className={`gt-btn butt ${input.current.auto ? '' : 'mm-glow'}`} {...hold('fireL')}>{WEAPONS[build.left].emoji}<small>Left</small></button>
        <button className={`gt-btn jump ${input.current.auto ? '' : 'mm-glow'}`} {...hold('fireR')}>{WEAPONS[build.right].emoji}<small>Right</small></button>
        <button className="gt-btn lick" onPointerDown={() => { input.current.gadget = true; }} disabled={lm.cdG > 0}>{GADGETS[build.gadget].emoji}<small>{lm.cdG > 0 ? Math.ceil(lm.cdG) : GADGETS[build.gadget].name.split(' ').pop()}</small></button>
        <button className={`gt-btn run ${input.current.auto ? 'on' : ''}`} onClick={() => { input.current.auto = !input.current.auto; force((n) => n + 1); }}>🎯<small>{input.current.auto ? 'Auto ON' : 'Auto OFF'}</small></button>
      </div>
    </div>
  );
}
