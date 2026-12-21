// Goat Town live: what each kid sees. Your goat moves on your device; the
// town and your friend's goat come from the host and glide between updates.
import { useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Goat, Stuff, People, Town, Space, Loop, GoatControls, useGoatKeys, useCameraDrag } from '../goat-town/GoatTown.jsx';
import { newLocalGoat, localZone, step, toSave, STUFF, GOLDEN, LAUNCH_TIME } from '../goat-town/engine.js';
import { updateKid } from '../../lib/api.js';
import { tidy, MATCH_TIME } from './goat.js';

const KINDS = Object.keys(STUFF);
const STATES = ['walk', 'flop', 'up'];
const GLIDE = 125;
const SEND_MS = 100;
const lerp = (a, b, k) => a + (b - a) * k;
const lerpAngle = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

function wearOf(str) {
  const [animal, power, hat, glasses, cape] = String(str || '').split(',');
  return { animal: animal || 'goat', power: power || 'none', hat: hat || 'none', glasses: glasses || 'none', cape: cape || 'none' };
}

export default function GoatLiveView({ state: raw, me, names, send, kid, household }) {
  const S = useRef(null);
  if (!S.current) {
    const local = newLocalGoat(kid?.goat || {});
    S.current = {
      local, raw: null, s: null, prev: null, at: 0, zc: -1, butts: 0, licks: 0, lickWas: false, sentAt: 0,
      // what the drawing parts read every frame
      vg: { t: 0, stuff: [], people: [], pops: [], goats: [], goat: local.goat, wear: local.wear, found: local.found, launch: 0 },
      fg: { t: 0, goat: { x: 0, y: -50, z: 0, yaw: 0, flip: 0, vx: 0, vz: 0, onGround: true, r: 0.6 }, wear: wearOf(''), stuff: [], people: [] },
      saved: local.found.size + local.done.size,
    };
  }
  const H = S.current;
  const state = raw === H.raw ? H.s : tidy(raw);
  if (raw !== H.raw) {
    H.raw = raw;
    H.prev = H.s; H.s = state; H.at = performance.now();
  }
  const s = H.s;
  const seat = Math.max(0, (s?.seats || []).indexOf(me));
  const n = (s?.seats || []).length || 2;
  const friendSeat = seat === 0 ? 1 : 0;
  const friendName = names[friendSeat] || 'Friend';
  // a trip on the rocket: everyone moves
  if (s && s.zc !== H.zc) { H.zc = s.zc; localZone(H.local, s.zone, seat, n); }

  const input = useRef({ stick: { x: 0, y: 0 }, keyX: 0, keyY: 0, jump: false, butt: false, lick: false, sprint: false });
  const stick = useRef({ x: 0, y: 0 });
  const cam = useRef({ yaw: Math.PI, idle: 0 });
  const labels = useRef({ says: [], pops: [] });
  const [, force] = useState(0);
  const lastHud = useRef(0);
  useGoatKeys(input);
  const dragProps = useCameraDrag(cam);

  // every frame: walk my goat, glide everything else, tell the host where I am
  const stepFn = (vg, inp, dt) => {
    const L = H.local;
    const wasBonking = L.goat.butting > 0;
    const playing = H.s?.phase === 'play';
    step(L, playing ? inp : {}, dt);
    if (!wasBonking && L.goat.butting > 0) H.butts += 1;
    if (playing && inp.lick && !H.lickWas) H.licks += 1;
    H.lickWas = !!inp.lick;
    const cur = H.s; const old = H.prev;
    if (!cur) return;
    const k = Math.min(1, (performance.now() - H.at) / GLIDE);
    const before = new Map((old?.zc === cur.zc ? old.st : []).map((x) => [x[0], x]));
    vg.t = L.t;
    vg.stuff = cur.st.map((x) => {
      const o = before.get(x[0]) || x;
      return { id: x[0], kind: KINDS[x[1]] || 'crate', x: lerp(o[2], x[2], k), y: lerp(o[3], x[3], k), z: lerp(o[4], x[4], k), rx: x[5], ry: x[6], rz: x[7] };
    });
    const pBefore = new Map((old?.zc === cur.zc ? old.pp : []).map((x) => [x[0], x]));
    vg.people = cur.pp.map((x) => {
      const o = pBefore.get(x[0]) || x;
      return {
        id: x[0], x: lerp(o[1], x[1], k), y: lerp(o[2], x[2], k), z: lerp(o[3], x[3], k), state: STATES[x[4]] || 'walk', tilt: x[5], tiltAxis: x[6], face: lerpAngle(o[7], x[7], k),
        color: x[8], mayor: !!(x[9] & 1), alien: !!(x[9] & 2), say: x[10], sayT: x[10] ? 1 : 0,
      };
    });
    vg.pops = cur.pops.map(([text, x, y, z, t, big]) => ({ text, x, y, z, t, big: !!big }));
    vg.launch = cur.launch;
    vg.goat = L.goat; vg.wear = L.wear; vg.found = L.found;
    // my tongue: what the host says I'm holding
    L.goat.tongue = cur.tg[seat] || null;
    // my friend
    const f = cur.gp[friendSeat]; const fo = (old?.gp || [])[friendSeat] || f;
    if (f) {
      const fg = H.fg;
      Object.assign(fg.goat, { x: lerp(fo[0], f[0], k), y: lerp(fo[1], f[1], k), z: lerp(fo[2], f[2], k), yaw: lerpAngle(fo[3], f[3], k), flip: f[4], rolling: !!(f[5] & 1), skating: !!(f[5] & 2), butting: f[5] & 4 ? 0.2 : 0, jetting: !!(f[5] & 8), tongue: cur.tg[friendSeat] || null });
      fg.goat.vx = (f[0] - fo[0]) * 8; fg.goat.vz = (f[2] - fo[2]) * 8;
      fg.goat.onGround = f[1] < 1.2;
      fg.t = L.t; fg.stuff = vg.stuff; fg.people = vg.people;
      if (f[6] !== H.friendWear) { H.friendWear = f[6]; fg.wear = wearOf(f[6]); force((x) => x + 1); }
    }
    // tell the host
    const now = performance.now();
    if (playing && now - H.sentAt > SEND_MS) {
      H.sentAt = now;
      const gt = L.goat;
      send({
        game: cur.game, zone: cur.zc, x: Math.round(gt.x * 100) / 100, y: Math.round(gt.y * 100) / 100, z: Math.round(gt.z * 100) / 100,
        vx: Math.round(gt.vx * 10) / 10, vy: Math.round(gt.vy * 10) / 10, vz: Math.round(gt.vz * 10) / 10, yaw: Math.round(gt.yaw * 100) / 100,
        flip: Math.round(gt.flip * 100) / 100, rolling: !!gt.rolling, skating: !!gt.skating, jetting: !!gt.jetting, onGround: !!gt.onGround,
        wear: L.wear, butt: H.butts, flips: L.stats.flips, licks: H.licks,
      });
    }
  };
  const onTick = () => {
    const L = H.local;
    // golden goats I find are mine to keep
    const found = L.found.size + L.done.size;
    if (found !== H.saved && kid) { H.saved = found; updateKid(household, kid.id, { goat: toSave(L, kid.goat) }).catch(() => {}); }
    const now = performance.now();
    if (now - lastHud.current > 200) { lastHud.current = now; force((x) => x + 1); }
  };

  const zone = s?.zone || 'town';
  const left = Math.max(0, Math.ceil(MATCH_TIME - (s?.t || 0)));
  const countdown = s?.phase === 'countdown' ? Math.max(0, (s.startAt - Date.now()) / 1000) : 0;
  const vg = H.vg;
  return (
    <div className="gt" {...dragProps}>
      <Canvas camera={{ fov: 55, position: [0, 6, 20] }} dpr={[1, 1.5]}>
        {zone === 'space'
          ? <><color attach="background" args={['#05051a']} /><hemisphereLight args={['#ffffff', '#3a3a5a', 1.0]} /><directionalLight position={[-20, 30, -10]} intensity={1.3} /><Space g={vg} /></>
          : <><color attach="background" args={['#9fdcff']} /><fog attach="fog" args={['#9fdcff', 60, 140]} /><hemisphereLight args={['#ffffff', '#6a9a4a', 1.1]} /><directionalLight position={[20, 30, 10]} intensity={1.2} /><Town g={vg} /></>}
        <Stuff g={vg} key={`s${s?.zc}-${vg.stuff.length}`} />
        <People g={vg} key={`p${s?.zc}-${vg.people.length}`} />
        <Goat g={vg} key={`me-${Object.values(H.local.wear).join()}`} />
        <Goat g={H.fg} key={`friend-${H.friendWear}`} />
        <Loop g={vg} input={input} cam={cam} onTick={onTick} labels={labels} stepFn={stepFn} />
      </Canvas>
      <div className="gt-labels">
        {vg.people.map((p, i) => <div key={p.id} className="gt-say" ref={(el) => { labels.current.says[i] = el; }} />)}
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="gt-pop" ref={(el) => { labels.current.pops[i] = el; }} />)}
      </div>
      <div className="gt-hud" onPointerDown={(e) => e.stopPropagation()}>
        <span className="pill">🤝 {(s?.score || 0).toLocaleString()}</span>
        {(s?.mult || 1) > 1 && <span className="pill gt-combo">×{s.mult}</span>}
        <span className="pill">⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
        <span className="pill">🐐 {H.local.found.size}/{GOLDEN.length}</span>
        <span className="pill">with {friendName}</span>
      </div>
      <GoatControls input={input} stick={stick} holding={!!H.local.goat.tongue} />
      {countdown > 0 && <div className="gt-launch">{Math.ceil(countdown)}</div>}
      {(s?.launch || 0) > 0 && <div className="gt-launch">{zone === 'town' ? '🚀' : '🌎'} {Math.max(1, Math.ceil(LAUNCH_TIME - s.launch))}…</div>}
    </div>
  );
}
