// Mech Mayhem: build your mech in the garage, then fight robot waves and
// giant kaiju bosses. Coins you earn buy and upgrade parts.
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Joystick from '../../world/Joystick.jsx';
import { updateKid } from '../../lib/api.js';
import { sfx } from '../../lib/sound.js';
import { useExitButton } from '../kit.jsx';
import { Mech, BotModel } from './MechArt.jsx';
import { newBattle, step, points, COVER, HALF, BOTS } from './engine.js';
import {
  WEAPONS, GADGETS, COLORS, PATTERNS, DECALS, MECH_NAMES, MAX_LV, SLOTS, typeOfSlot,
  garageFromSave, garageToSave, buyPart, upgradePart, equip, buyPattern, paint, ownsPart, ownsPattern, levelOf, upgradeCost, statsOf,
} from './parts.js';
import { FollowerPet } from '../../world/GamePet.jsx';

const v3 = new THREE.Vector3();

// ---------------- the battle scene ----------------
export function Arena() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[HALF * 2 + 30, HALF * 2 + 30]} /><meshLambertMaterial color="#4a5260" /></mesh>
      <gridHelper args={[HALF * 2, 20, '#6a7488', '#5a6476']} position={[0, 0.02, 0]} />
      {[[0, -HALF - 1, HALF * 2 + 4, 2], [0, HALF + 1, HALF * 2 + 4, 2], [-HALF - 1, 0, 2, HALF * 2 + 4], [HALF + 1, 0, 2, HALF * 2 + 4]].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 1.5, z]}><boxGeometry args={[w, 3, d]} /><meshLambertMaterial color="#ffb02e" /></mesh>
      ))}
      {COVER.map((b, i) => (
        <group key={i} position={[b.x, b.h / 2, b.z]}>
          <mesh><boxGeometry args={[b.w * 2, b.h, b.d * 2]} /><meshLambertMaterial color="#7a8494" /></mesh>
          <mesh position={[0, b.h / 2 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[b.w * 2, b.d * 2]} /><meshLambertMaterial color="#ffd23d" /></mesh>
        </group>
      ))}
    </>
  );
}

export function Bots({ g }) {
  const refs = useRef({});
  useFrame(() => {
    for (const b of g.bots) {
      const el = refs.current[b.id];
      if (!el) continue;
      el.position.set(b.x, b.y || 0, b.z);
      el.rotation.y = b.yaw;
      el.scale.setScalar(b.hurt > 0 ? 1.08 : 1);
    }
  });
  return g.bots.map((b) => <group key={b.id} ref={(el) => { refs.current[b.id] = el; }}><BotModel kind={b.kind} /></group>);
}

const SHOT_COLOR = { bolt: '#5ad8ff', rocket: '#ff8a2a', plasma: '#b07aff', homing: '#ffffff', enemy: '#ff3c3c', bubble: '#bfe8ff', toast: '#e8b060' };
export function Effects({ g }) {
  // a pool of meshes reused every frame for shots, booms and rings
  const shots = useRef([]); const booms = useRef([]); const rings = useRef([]); const beams = useRef([]); const drops = useRef([]);
  useFrame(() => {
    shots.current.forEach((el, i) => {
      const s = g.shots[i];
      if (!el) return;
      el.visible = !!s && !(s.delay > 0);
      if (!s) return;
      el.position.set(s.x, s.y, s.z);
      el.material.color.set(SHOT_COLOR[s.kind] || '#fff');
      const big = s.kind === 'plasma' ? 0.6 : s.kind === 'toast' ? 0.8 : s.kind === 'bubble' ? 0.5 : s.kind === 'rocket' || s.kind === 'homing' ? 0.3 : 0.22;
      el.scale.setScalar(big);
    });
    booms.current.forEach((el, i) => {
      const b = g.booms[i];
      if (!el) return;
      el.visible = !!b;
      if (!b) return;
      el.position.set(b.x, b.y || 0.5, b.z);
      el.scale.setScalar(b.r * (1.2 - b.t));
      el.material.opacity = Math.min(0.8, b.t * 2);
    });
    rings.current.forEach((el, i) => {
      const r = g.rings[i];
      if (!el) return;
      el.visible = !!r;
      if (!r) return;
      el.position.set(r.x, 0.3, r.z);
      el.scale.set(r.r, r.r, 1);
    });
    // laser beams
    let bi = 0;
    for (const m of g.mechs) for (const id of [m.beamL, m.beamR]) {
      const el = beams.current[bi++];
      if (!el) continue;
      const t = id && [...g.bots, ...g.mechs].find((o) => o.id === id);
      el.visible = !!t;
      if (!t) continue;
      const sx = m.x; const sy = (m.y || 0) + 2.4; const sz = m.z; const ty = (t.y || 0) + 1.4;
      const d = Math.hypot(t.x - sx, ty - sy, t.z - sz);
      el.position.set((sx + t.x) / 2, (sy + ty) / 2, (sz + t.z) / 2);
      el.scale.set(1, d, 1);
      el.lookAt(t.x, ty, t.z); el.rotateX(Math.PI / 2);
    }
    for (; bi < beams.current.length; bi++) if (beams.current[bi]) beams.current[bi].visible = false;
    drops.current.forEach((el, i) => {
      const d = g.drops[i];
      if (!el) return;
      el.visible = !!d;
      if (d) { el.position.set(d.x, 0.8 + Math.sin(g.t * 4) * 0.2, d.z); el.rotation.y = g.t * 2; }
    });
  });
  return (
    <>
      {Array.from({ length: 90 }, (_, i) => <mesh key={`s${i}`} ref={(el) => { shots.current[i] = el; }} visible={false}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#fff" /></mesh>)}
      {Array.from({ length: 16 }, (_, i) => <mesh key={`b${i}`} ref={(el) => { booms.current[i] = el; }} visible={false}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#ffb02e" transparent opacity={0.7} depthWrite={false} /></mesh>)}
      {Array.from({ length: 4 }, (_, i) => <mesh key={`r${i}`} ref={(el) => { rings.current[i] = el; }} rotation={[-Math.PI / 2, 0, 0]} visible={false}><ringGeometry args={[0.92, 1, 48]} /><meshBasicMaterial color="#ffd23d" side={THREE.DoubleSide} /></mesh>)}
      {Array.from({ length: 4 }, (_, i) => <mesh key={`l${i}`} ref={(el) => { beams.current[i] = el; }} visible={false}><cylinderGeometry args={[0.12, 0.12, 1, 6]} /><meshBasicMaterial color="#ff3c6a" /></mesh>)}
      {Array.from({ length: 6 }, (_, i) => (
        <group key={`d${i}`} ref={(el) => { drops.current[i] = el; }} visible={false}>
          <mesh><boxGeometry args={[0.8, 0.25, 0.25]} /><meshBasicMaterial color="#3cbf6a" /></mesh>
          <mesh><boxGeometry args={[0.25, 0.8, 0.25]} /><meshBasicMaterial color="#3cbf6a" /></mesh>
        </group>
      ))}
    </>
  );
}

// Camera above and behind; on a tall phone screen it zooms out and widens so
// you can see the robots around you.
export function aimCamera(camera, size, x, z, flip = false) {
  const tall = size.width < size.height;
  const fov = tall ? 68 : 50;
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  const k = tall ? 1.3 : 1;
  v3.set(x, 26 * k, z + (flip ? -19 : 19) * k);
  camera.position.lerp(v3, 0.12);
  camera.lookAt(x, 0, z + (flip ? 2 : -2));
}
// arrows at the screen edge pointing to robots you can't see yet
export function placeArrows(els, bots, camera, size) {
  const off = [];
  for (const b of bots) {
    v3.set(b.x, (b.y || 0) + 1, b.z).project(camera);
    if (Math.abs(v3.x) < 0.95 && Math.abs(v3.y) < 0.95 && v3.z < 1) continue;
    let px = v3.x; let py = v3.y;
    if (v3.z > 1) { px = -px; py = -py; } // behind the camera
    off.push({ px, py, d: Math.hypot(px, py), boss: BOTS[b.kind]?.boss });
  }
  off.sort((a, b) => a.d - b.d);
  els.forEach((el, i) => {
    if (!el) return;
    const o = off[i];
    if (!o) { el.style.display = 'none'; return; }
    const m = Math.max(Math.abs(o.px), Math.abs(o.py)) || 1;
    const ex = (o.px / m) * 0.9; const ey = (o.py / m) * 0.86;
    el.style.display = 'block';
    el.className = `mm-arrow ${o.boss ? 'boss' : ''}`;
    el.style.transform = `translate(${(ex * 0.5 + 0.5) * size.width}px, ${(-ey * 0.5 + 0.5) * size.height}px) translate(-50%, -50%) rotate(${Math.atan2(-o.py, o.px)}rad)`;
  });
}

function Loop({ g, input, me, onTick, labels, arrows }) {
  const { camera, size } = useThree();
  useFrame((_, raw) => {
    const dt = Math.min(0.05, raw);
    const ip = input.current;
    const jx = ip.stick.x + ip.keyX; const jy = ip.stick.y + ip.keyY;
    const auto = ip.auto;
    step(g, { [me]: { mx: jx, mz: jy, fireL: ip.fireL || auto, fireR: ip.fireR || auto, gadget: ip.gadget } }, dt);
    ip.gadget = false;
    const m = g.mechs[0];
    aimCamera(camera, size, m.x, m.z);
    placeArrows(arrows.current, g.bots, camera, size);
    const L = labels.current;
    if (L) {
      for (let i = 0; i < L.length; i++) {
        const el = L[i]; const p = g.pops[i];
        if (!el) continue;
        if (!p) { el.style.display = 'none'; continue; }
        v3.set(p.x, p.y, p.z).project(camera);
        el.style.display = 'block';
        el.textContent = p.text;
        el.className = `gt-pop ${p.big ? 'big' : ''}`;
        el.style.opacity = Math.min(1, p.t);
        el.style.transform = `translate(-50%, -100%) translate(${(v3.x * 0.5 + 0.5) * size.width}px, ${(-v3.y * 0.5 + 0.5) * size.height}px)`;
      }
    }
    onTick();
  });
  return null;
}

const KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

function Battle({ gs, onOver, gameRef, kid }) {
  const game = useRef(null);
  if (!game.current) game.current = newBattle([{ id: 'me', build: gs.build, levels: gs.levels }]);
  const g = game.current;
  if (gameRef) gameRef.current = g;
  const pose = useRef(g.mechs[0]);
  const input = useRef({ stick: { x: 0, y: 0 }, keyX: 0, keyY: 0, fireL: false, fireR: false, gadget: false, auto: true });
  const stick = useRef({ x: 0, y: 0 });
  const labels = useRef([]);
  const arrows = useRef([]);
  const [walked, setWalked] = useState(false);
  const [hud, setHud] = useState({});
  const [banner, setBanner] = useState('');
  const last = useRef(0);
  const ended = useRef(false);
  const keys = useRef(new Set());
  useEffect(() => {
    const sync = () => { let x = 0; let y = 0; for (const k of keys.current) { x += KEYS[k][0]; y += KEYS[k][1]; } input.current.keyX = x; input.current.keyY = y; };
    const down = (e) => {
      if (KEYS[e.code]) { keys.current.add(e.code); e.preventDefault(); sync(); }
      if (e.code === 'KeyJ' || e.code === 'KeyZ') input.current.fireL = true;
      if (e.code === 'KeyK' || e.code === 'KeyX') input.current.fireR = true;
      if (e.code === 'Space') { input.current.gadget = true; e.preventDefault(); }
    };
    const up = (e) => {
      keys.current.delete(e.code); sync();
      if (e.code === 'KeyJ' || e.code === 'KeyZ') input.current.fireL = false;
      if (e.code === 'KeyK' || e.code === 'KeyX') input.current.fireR = false;
    };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);
  const onTick = () => {
    input.current.stick = stick.current;
    if (!walked && (Math.hypot(stick.current.x, stick.current.y) > 0.3 || input.current.keyX || input.current.keyY)) setWalked(true);
    for (const ev of g.events) {
      if (ev.type === 'wave') { setBanner(ev.boss ? `⚠️ BOSS WAVE ${ev.wave}!` : `Wave ${ev.wave}`); sfx[ev.boss ? 'boom' : 'point']?.(); setTimeout(() => setBanner(''), 2200); }
      if (ev.type === 'down') sfx.boom?.();
    }
    g.events = [];
    if (g.over && !ended.current) { ended.current = true; setTimeout(() => onOver(g), 1600); }
    const now = performance.now();
    if (now - last.current > 150) {
      last.current = now;
      const m = g.mechs[0];
      const boss = g.bots.find((b) => BOTS[b.kind].boss);
      setHud({ hp: m.hp, max: m.max, wave: g.wave, coins: g.coins, kills: g.kills, cdG: m.cdG, gcd: m.st.gadget.cd, boss: boss ? { name: BOTS[boss.kind].name, hp: boss.hp, max: boss.max } : null });
    }
  };
  const hold = (key) => ({
    onPointerDown: (e) => { e.currentTarget.setPointerCapture?.(e.pointerId); input.current[key] = true; },
    onPointerUp: () => { input.current[key] = false; }, onPointerCancel: () => { input.current[key] = false; },
  });
  const G = GADGETS[gs.build.gadget];
  return (
    <div className="gt mm">
      <Canvas camera={{ fov: 50, position: [0, 20, 30] }} dpr={[1, 1.5]}>
        <color attach="background" args={['#1b1f2e']} />
        <hemisphereLight args={['#ffffff', '#40485a', 1.1]} />
        <directionalLight position={[10, 30, 15]} intensity={1.2} />
        <Arena />
        <Mech build={gs.build} poseRef={pose} />
        <FollowerPet kid={kid} get={() => pose.current && ({ x: pose.current.x, z: pose.current.z, yaw: pose.current.yaw })} back={3} side={2.4} scale={2.2} speed={1.6} />
        <Bots g={g} />
        <Effects g={g} />
        <Loop g={g} input={input} me="me" onTick={onTick} labels={labels} arrows={arrows} />
      </Canvas>
      <div className="gt-labels">{Array.from({ length: 14 }, (_, i) => <div key={i} className="gt-pop" ref={(el) => { labels.current[i] = el; }} />)}</div>
      <div className="mm-hud">
        <div className="mm-hp"><i style={{ width: `${((hud.hp || 0) / (hud.max || 1)) * 100}%` }} /><span>❤️ {Math.ceil(hud.hp || 0)}</span></div>
        <span className="pill">🌊 Wave {hud.wave || 1}</span>
        <span className="pill">🪙 {hud.coins || 0}</span>
        <span className="pill">💥 {hud.kills || 0}</span>
      </div>
      {hud.boss && <div className="mm-boss"><b>{hud.boss.name}</b><div className="mm-hp boss"><i style={{ width: `${(hud.boss.hp / hud.boss.max) * 100}%` }} /></div></div>}
      {banner && <div className="gt-launch mm-banner">{banner}</div>}
      <div className="gt-labels">{Array.from({ length: 6 }, (_, i) => <div key={i} className="mm-arrow" ref={(el) => { arrows.current[i] = el; }}>➤</div>)}</div>
      {!walked && <div className="mm-walk-hint">👆 Drag here to walk</div>}
      <div><Joystick input={stick} /></div>
      {!input.current.auto && <div className="mm-auto-off">🎯 Auto-fire is OFF: hold your arm buttons to shoot</div>}
      <div className="gt-btns mm-btns">
        <button className={`gt-btn butt ${input.current.auto ? '' : 'mm-glow'}`} {...hold('fireL')}>{WEAPONS[gs.build.left].emoji}<small>Left</small></button>
        <button className={`gt-btn jump ${input.current.auto ? '' : 'mm-glow'}`} {...hold('fireR')}>{WEAPONS[gs.build.right].emoji}<small>Right</small></button>
        <button className="gt-btn lick" onPointerDown={() => { input.current.gadget = true; }} disabled={(hud.cdG || 0) > 0}>
          {G.emoji}<small>{(hud.cdG || 0) > 0 ? Math.ceil(hud.cdG) : G.name.split(' ').pop()}</small>
        </button>
        <button className={`gt-btn run ${input.current.auto ? 'on' : ''}`} onClick={() => { input.current.auto = !input.current.auto; setHud((h) => ({ ...h })); }}>🎯<small>{input.current.auto ? 'Auto ON' : 'Auto OFF'}</small></button>
      </div>
    </div>
  );
}

// ---------------- the garage ----------------
const TABS = [['legs', '🦿 Legs'], ['body', '🔶 Body'], ['left', '🔫 Left arm'], ['right', '🚀 Right arm'], ['gadget', '🛡️ Gadget'], ['paint', '🎨 Paint']];
function Garage({ gs, setGs, onFight, best }) {
  const [tab, setTab] = useState('legs');
  const st = statsOf(gs.build, gs.levels);
  const change = (fn) => { const next = { ...gs }; if (fn(next)) { sfx.point(); setGs(next); } else sfx.bonk?.(); };
  const list = tab === 'paint' ? null : SLOTS[tab];
  const type = typeOfSlot(tab);
  return (
    <div className="mm-garage">
      <div className="mm-top">
        <b>🔧 {gs.build.paint.name}</b>
        <span className="pill">🪙 {gs.coins.toLocaleString()}</span>
        {best > 0 && <span className="pill">🏆 Wave {best}</span>}
      </div>
      <div className="mm-preview">
        <Canvas camera={{ fov: 40, position: [0, 4, 9] }} dpr={[1, 1.5]}>
          <hemisphereLight args={['#ffffff', '#40485a', 1.2]} />
          <directionalLight position={[5, 10, 8]} intensity={1.1} />
          <group position={[0, -1.6, 0]}><Mech build={gs.build} /></group>
        </Canvas>
        <div className="mm-stats">
          <span>❤️ {st.hp}</span><span>💨 {st.speed.toFixed(1)}</span>
          <span>{WEAPONS[gs.build.left].emoji} {Math.round(st.left.dmg)}</span><span>{WEAPONS[gs.build.right].emoji} {Math.round(st.right.dmg)}</span>
        </div>
      </div>
      <button className="mm-fight" onClick={onFight}>⚔️ Fight the robots!</button>
      <div className="kd-tabs">{TABS.map(([id, name]) => <button key={id} className={tab === id ? '' : 'secondary'} onClick={() => setTab(id)}>{name}</button>)}</div>
      {list && (
        <div className="mm-parts">
          {Object.entries(list).map(([id, P]) => {
            const owned = ownsPart(gs, type, id);
            const on = gs.build[tab] === id;
            const lv = levelOf(gs, type, id);
            return (
              <div key={id} className={`mm-part ${on ? 'on' : ''}`}>
                <span className="mm-part-emoji">{P.emoji}</span>
                <div className="mm-part-main"><b>{P.name}{owned ? ` · Lv ${lv}` : ''}</b><small>{P.about}</small></div>
                <div className="mm-part-btns">
                  {!owned && <button className="small" disabled={gs.coins < P.cost} onClick={() => change((n) => buyPart(n, type, id) && equip(n, tab, id))}>🪙 {P.cost}</button>}
                  {owned && !on && <button className="small" onClick={() => change((n) => equip(n, tab, id))}>Use</button>}
                  {owned && lv < MAX_LV && <button className="small secondary" disabled={gs.coins < upgradeCost(type, id, lv)} onClick={() => change((n) => upgradePart(n, type, id))}>⬆️ {upgradeCost(type, id, lv)}</button>}
                  {owned && lv >= MAX_LV && <span className="pill">MAX</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {tab === 'paint' && (
        <div className="mm-paint">
          <b>Main color</b>
          <div className="mm-swatches">{COLORS.map((c) => <button key={c} className={gs.build.paint.main === c ? 'on' : ''} style={{ background: c }} aria-label="Main color" onClick={() => change((n) => paint(n, 'main', c))} />)}</div>
          <b>Trim color</b>
          <div className="mm-swatches">{COLORS.map((c) => <button key={c} className={gs.build.paint.accent === c ? 'on' : ''} style={{ background: c }} aria-label="Trim color" onClick={() => change((n) => paint(n, 'accent', c))} />)}</div>
          <b>Pattern</b>
          <div className="mm-chips">{Object.entries(PATTERNS).map(([id, P]) => <button key={id} className={gs.build.paint.pattern === id ? '' : 'secondary'} disabled={!ownsPattern(gs, id) && gs.coins < P.cost} onClick={() => change((n) => buyPattern(n, id))}>{P.name}{!ownsPattern(gs, id) ? ` 🪙${P.cost}` : ''}</button>)}</div>
          <b>Sticker</b>
          <div className="mm-chips">{DECALS.map((e) => <button key={e} className={gs.build.paint.decal === e ? '' : 'secondary'} onClick={() => change((n) => paint(n, 'decal', e))}>{e}</button>)}</div>
          <b>Name</b>
          <div className="mm-chips">{MECH_NAMES.map((nm) => <button key={nm} className={gs.build.paint.name === nm ? '' : 'secondary'} onClick={() => change((n) => paint(n, 'name', nm))}>{nm}</button>)}</div>
        </div>
      )}
    </div>
  );
}

// ---------------- the whole game ----------------
export default function MechMayhem({ kid, household, onEnd, exitRef }) {
  const [gs, setGsRaw] = useState(() => garageFromSave(kid?.mech));
  const [screen, setScreen] = useState('garage'); // garage | battle | results
  const [result, setResult] = useState(null);
  const bestPts = useRef(0);
  const save = (next) => { if (kid) updateKid(household, kid.id, { mech: garageToSave(next) }).catch(() => {}); };
  const setGs = (next) => { setGsRaw(next); save(next); };
  const over = (g) => {
    if (g.counted) return;
    g.counted = true;
    const next = { ...gs, coins: gs.coins + g.coins, best: Math.max(gs.best, g.wave) };
    setGs(next);
    const pts = points(g);
    bestPts.current = Math.max(bestPts.current, pts);
    setResult({ wave: g.wave, kills: g.kills, coins: g.coins, pts, newBest: g.wave > gs.best });
    setScreen('results');
  };
  // Exit: a battle in progress still counts (coins saved, score kept)
  const battle = useRef(null);
  useExitButton(exitRef, (goBack) => {
    const g = battle.current;
    if (g && !g.counted) {
      g.counted = true;
      setGs({ ...gs, coins: gs.coins + g.coins, best: Math.max(gs.best, g.wave) });
      bestPts.current = Math.max(bestPts.current, points(g));
    }
    if (bestPts.current > 0 || !goBack) onEnd(bestPts.current); else goBack();
  });
  const [help, setHelp] = useState(!kid?.mech);
  if (screen === 'battle') return <Battle gs={gs} onOver={over} gameRef={battle} kid={kid} />;
  return (
    <div className="mm-wrap">
      {screen === 'results' && result && (
        <div className="kd-panel mm-results">
          <h2>{result.newBest ? '🏆 New best!' : '💥 Mech down!'}</h2>
          <p>You made it to <b>wave {result.wave}</b> and blasted <b>{result.kills}</b> robots.</p>
          <p className="mm-earned">+{result.coins} 🪙</p>
          <div className="kd-names">
            <button onClick={() => setScreen('battle')}>⚔️ Again!</button>
            <button className="secondary" onClick={() => setScreen('garage')}>🔧 Garage</button>
          </div>
        </div>
      )}
      {screen === 'garage' && <Garage gs={gs} setGs={setGs} onFight={() => setScreen('battle')} best={gs.best} />}
      {help && screen === 'garage' && (
        <div className="kd-panel mm-results">
          <h2>🤖 Welcome to Mech Mayhem!</h2>
          <ul className="ff-help">
            <li><b>Build your mech</b> here: legs, body, two arm weapons, a gadget and paint.</li>
            <li><b>Fight robot waves.</b> Every 5th wave a giant boss shows up (watch out for the rubber duck's stomp: jump or run!).</li>
            <li>Your mech <b>aims by itself</b>. With 🎯 Auto ON (green) it fires too, so you just move and dodge. Tap it to turn Auto OFF and fire yourself with the arm buttons.</li>
            <li>Tap your <b>gadget</b> button: shield, jump jets or repair drone.</li>
            <li><b>Coins</b> buy new parts and upgrades. Grab green ➕ for health.</li>
          </ul>
          <button onClick={() => setHelp(false)}>Let's build! 🔧</button>
        </div>
      )}
    </div>
  );
}

