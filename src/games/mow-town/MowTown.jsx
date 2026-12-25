// Mow Town: neighbors hire you to mow. Make neat stripes, dodge the chaos,
// earn coins for bigger mowers, upgrades, paint, hats and robot helpers.
import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Joystick from '../../world/Joystick.jsx';
import { updateKid } from '../../lib/api.js';
import { sfx } from '../../lib/sound.js';
import { useExitButton } from '../kit.jsx';
import { Lawn, Flowers, Yard, Stuff, Mower, Robots, Dog, Clippings } from './MowArt.jsx';
import { newJob, step, progress, grade, FINISH_AT } from './engine.js';
import {
  MOWERS, UPGRADES, COLORS, PATTERNS, HATS, LAWNS, MAX_UP, MAX_ROBOTS, ROBOT_COST, ROBOT_PAY,
  shopFromSave, shopToSave, owns, pick, levelOf, upgrade, upgradeCost, buyRobot, setColor, totalStars, lawnOpen, mowerStats,
} from './shop.js';
import { FollowerPet } from '../../world/GamePet.jsx';

const v3 = new THREE.Vector3();
const KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const SAYS = { flowers: '🌷 Careful, those are flowers!', gnome: '🧙 Sorry, gnome!', clang: '🪨 CLANG!', splash: '💦 Soggy!', hat: '🐶 The dog stole your hat! Catch him!', hatback: '🧢 Got your hat back!', full: '🛍️ Bag full! Drive to the green bin', empty: '🟩 Emptied!' };

// pop-up words over the lawn, camera, and the game clock
export function MowLoop({ g, me, input, labels, onTick, stepFn }) {
  const { camera, size } = useThree();
  useFrame((_, raw) => {
    const dt = Math.min(0.05, raw);
    const ip = input.current;
    (stepFn || ((gg, inp, d) => step(gg, { [me]: inp }, d)))(g, { mx: ip.stick.x + ip.keyX, mz: ip.stick.y + ip.keyY }, dt);
    const m = g.mowers.find((x) => x.id === me) || g.mowers[0];
    const zoom = Math.max(11, Math.min(18, g.lawn.w * 0.9));
    v3.set(m.x, zoom, m.z + zoom * 0.75);
    camera.position.lerp(v3, 0.1);
    camera.lookAt(m.x, 0, m.z - 1);
    labels.current.forEach((el, i) => {
      if (!el) return;
      const p = g.pops[i];
      if (!p) { el.style.display = 'none'; return; }
      v3.set(p.x, p.y, p.z).project(camera);
      el.style.display = 'block'; el.textContent = p.text; el.className = `gt-pop ${p.big ? 'big' : ''}`; el.style.opacity = Math.min(1, p.t);
      el.style.transform = `translate(-50%, -100%) translate(${(v3.x * 0.5 + 0.5) * size.width}px, ${(-v3.y * 0.5 + 0.5) * size.height}px)`;
    });
    onTick();
  });
  return null;
}

export function useMowKeys(input) {
  useEffect(() => {
    const keys = new Set();
    const sync = () => { let x = 0; let y = 0; for (const k of keys) { x += KEYS[k][0]; y += KEYS[k][1]; } input.current.keyX = x; input.current.keyY = y; };
    const down = (e) => { if (KEYS[e.code]) { keys.add(e.code); sync(); e.preventDefault(); } };
    const up = (e) => { keys.delete(e.code); sync(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [input]);
}

function Job({ shop, lawn, onDone, onQuit, kid }) {
  const game = useRef(null);
  if (!game.current) game.current = newJob(lawn, [{ id: 'me', st: mowerStats(shop) }], { robots: shop.robots });
  const g = game.current;
  const pose = useRef(g.mowers[0]);
  const input = useRef({ stick: { x: 0, y: 0 }, keyX: 0, keyY: 0 });
  const stick = useRef({ x: 0, y: 0 });
  const labels = useRef([]);
  const [hud, setHud] = useState({ p: 0, bag: 0 });
  const [toast, setToast] = useState('');
  const last = useRef(0);
  const ended = useRef(false);
  useMowKeys(input);
  const finish = () => { if (ended.current) return; ended.current = true; sfx.win(); onDone(grade(g)); };
  const onTick = () => {
    input.current.stick = stick.current;
    for (const ev of g.events) {
      if (SAYS[ev.type] && ['hat', 'full', 'flowers'].includes(ev.type)) { setToast(SAYS[ev.type]); setTimeout(() => setToast(''), 2500); }
      if (ev.type === 'clang' || ev.type === 'gnome') sfx.bonk?.(); else if (ev.type === 'hatback' || ev.type === 'empty') sfx.point();
    }
    g.events = [];
    if (progress(g) >= 0.999) finish();
    const now = performance.now();
    if (now - last.current > 150) { last.current = now; const m = g.mowers[0]; setHud({ p: progress(g), bag: m.bag / m.st.bag, wet: m.wet > 0, hat: m.hat }); }
  };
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
        <Robots g={g} />
        <Dog g={g} hats={{ me: shop.hat }} />
        <Mower type={shop.mower} color={shop.color} pattern={shop.pattern} hat={shop.hat} poseRef={pose} />
        <FollowerPet kid={kid} get={() => ({ x: pose.current.x, z: pose.current.z, yaw: pose.current.yaw })} back={2} side={1.2} />
        <Clippings g={g} />
        <MowLoop g={g} me="me" input={input} labels={labels} onTick={onTick} />
      </Canvas>
      <div className="gt-labels">{Array.from({ length: 10 }, (_, i) => <div key={i} className="gt-pop" ref={(el) => { labels.current[i] = el; }} />)}</div>
      <div className="mt-hud">
        <span className="pill">{lawn.who} {lawn.name}</span>
        <div className="mt-bar"><i style={{ width: `${hud.p * 100}%` }} /><span>🌱 {Math.floor(hud.p * 100)}% mowed</span></div>
        <div className={`mt-bar bag ${hud.bag >= 1 ? 'full' : ''}`}><i style={{ width: `${hud.bag * 100}%` }} /><span>🛍️ Bag</span></div>
        {hud.p >= FINISH_AT && <button className="small" onClick={finish}>✅ Finish</button>}
        <button className="small secondary" onClick={onQuit}>✕</button>
      </div>
      {toast && <div className="kd-toast">{toast}</div>}
      <div><Joystick input={stick} /></div>
    </div>
  );
}

const TABS = [['jobs', '📋 Jobs'], ['mowers', '🚜 Mowers'], ['upgrades', '⬆️ Upgrades'], ['style', '🎨 Style'], ['robots', '🤖 Robots']];
export default function MowTown({ kid, household, onEnd, exitRef }) {
  const [shop, setShopRaw] = useState(() => shopFromSave(kid?.mow));
  const [screen, setScreen] = useState(null); // null | lawn id
  const [tab, setTab] = useState('jobs');
  const [result, setResult] = useState(null);
  const [panel, setPanel] = useState(() => (!kid?.mow?.help ? 'help' : shop.awayCoins > 0 ? 'away' : null));
  const earned = useRef(0);
  const save = (s) => { if (kid) updateKid(household, kid.id, { mow: shopToSave(s) }).catch(() => {}); };
  const setShop = (s) => { setShopRaw(s); save(s); };
  // Exit: everything's already saved; show tickets for the lawns mowed this visit
  useExitButton(exitRef, (goBack) => { const pts = Math.min(2000, earned.current); if (pts > 0 || !goBack) onEnd(pts); else goBack(); });
  useEffect(() => { if (shop.awayCoins) save(shop); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const change = (fn) => { const next = { ...shop }; if (fn(next)) { sfx.point(); setShop(next); } else sfx.bonk?.(); };
  const lawn = LAWNS.find((l) => l.id === screen);
  if (lawn && !result) {
    return <Job kid={kid} shop={shop} lawn={lawn} onQuit={() => setScreen(null)} onDone={(gr) => {
      const next = { ...shop, coins: shop.coins + gr.coins, jobs: shop.jobs + 1, stars: { ...shop.stars, [lawn.id]: Math.max(shop.stars[lawn.id] || 0, gr.stars) }, last: Date.now() };
      earned.current += gr.coins;
      setShop(next);
      setResult({ ...gr, lawn });
    }} />;
  }
  const st = mowerStats(shop);
  return (
    <div className="mm-wrap mt-wrap">
      <div className="mm-garage">
        <div className="mm-top">
          <b>🌱 Mow Town</b>
          <span className="pill">🪙 {shop.coins.toLocaleString()}</span>
          <span className="pill">⭐ {totalStars(shop)}</span>
          <button className="small secondary" onClick={() => setPanel('help')}>❓</button>
        </div>
        <div className="kd-tabs">{TABS.map(([id, name]) => <button key={id} className={tab === id ? '' : 'secondary'} onClick={() => setTab(id)}>{name}</button>)}</div>
        {tab === 'jobs' && (
          <div className="mm-parts">
            {LAWNS.map((l) => {
              const open = lawnOpen(shop, l);
              const stars = shop.stars[l.id] || 0;
              return (
                <div key={l.id} className={`mm-part ${open ? '' : 'mt-locked'}`}>
                  <span className="mm-part-emoji">{l.who}</span>
                  <div className="mm-part-main"><b>{l.name}</b><small>{open ? `Pays about 🪙 ${l.pay}+ · ${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}` : `🔒 Needs ${l.need} ⭐ total`}</small></div>
                  {open && <button className="small" onClick={() => { setResult(null); setScreen(l.id); }}>Mow!</button>}
                </div>
              );
            })}
          </div>
        )}
        {tab === 'mowers' && (
          <div className="mm-parts">
            {Object.entries(MOWERS).map(([id, M]) => (
              <div key={id} className={`mm-part ${shop.mower === id ? 'on' : ''}`}>
                <span className="mm-part-emoji">{M.emoji}</span>
                <div className="mm-part-main"><b>{M.name}</b><small>↔️ {M.width} m · 💨 {M.speed} · 🛍️ {M.bag}</small></div>
                {shop.mower === id ? <span className="pill">Using</span> : <button className="small" disabled={!owns(shop, 'mower', id) && shop.coins < M.cost} onClick={() => change((s) => pick(s, 'mower', id))}>{owns(shop, 'mower', id) ? 'Use' : `🪙 ${M.cost}`}</button>}
              </div>
            ))}
          </div>
        )}
        {tab === 'upgrades' && (
          <div className="mm-parts">
            <p className="ff-center">For your <b>{MOWERS[shop.mower].name}</b>: ↔️ {st.width.toFixed(2)} m · 💨 {st.speed.toFixed(1)} · 🛍️ {st.bag}</p>
            {Object.entries(UPGRADES).map(([id, U]) => {
              const lv = levelOf(shop, shop.mower, id);
              return (
                <div key={id} className="mm-part">
                  <span className="mm-part-emoji">{U.emoji}</span>
                  <div className="mm-part-main"><b>{U.name} · Lv {lv}</b><small>{'▮'.repeat(lv)}{'▯'.repeat(MAX_UP - lv)}</small></div>
                  {lv < MAX_UP ? <button className="small" disabled={shop.coins < upgradeCost(shop.mower, lv)} onClick={() => change((s) => upgrade(s, id))}>🪙 {upgradeCost(shop.mower, lv)}</button> : <span className="pill">MAX</span>}
                </div>
              );
            })}
          </div>
        )}
        {tab === 'style' && (
          <div className="mm-paint">
            <b>Mower color</b>
            <div className="mm-swatches">{COLORS.map((c) => <button key={c} className={shop.color === c ? 'on' : ''} style={{ background: c }} aria-label="Mower color" onClick={() => change((s) => setColor(s, c))} />)}</div>
            <b>Pattern</b>
            <div className="mm-chips">{Object.entries(PATTERNS).map(([id, P]) => <button key={id} className={shop.pattern === id ? '' : 'secondary'} disabled={!owns(shop, 'pattern', id) && shop.coins < P.cost} onClick={() => change((s) => pick(s, 'pattern', id))}>{P.name}{!owns(shop, 'pattern', id) ? ` 🪙${P.cost}` : ''}</button>)}</div>
            <b>Driver's hat</b>
            <div className="mm-chips">{Object.entries(HATS).map(([id, H]) => <button key={id} className={shop.hat === id ? '' : 'secondary'} disabled={!owns(shop, 'hat', id) && shop.coins < H.cost} onClick={() => change((s) => pick(s, 'hat', id))}>{H.emoji} {H.name}{!owns(shop, 'hat', id) ? ` 🪙${H.cost}` : ''}</button>)}</div>
          </div>
        )}
        {tab === 'robots' && (
          <div className="mm-parts">
            <p className="ff-center">🤖 Robot mowers mow with you on every lawn, and earn <b>🪙 {ROBOT_PAY}</b> every 10 minutes while you're away (up to 8 hours).</p>
            <div className="mm-part">
              <span className="mm-part-emoji">🤖</span>
              <div className="mm-part-main"><b>Robot crew: {shop.robots}/{MAX_ROBOTS}</b><small>{'🤖'.repeat(shop.robots) || 'No robots yet'}</small></div>
              {shop.robots < MAX_ROBOTS && <button className="small" disabled={shop.coins < ROBOT_COST(shop.robots)} onClick={() => change(buyRobot)}>🪙 {ROBOT_COST(shop.robots)}</button>}
            </div>
          </div>
        )}
      </div>
      {result && (
        <div className="kd-panel mm-results">
          <h2>{result.lawn.who} {'⭐'.repeat(result.stars)}{'☆'.repeat(3 - result.stars)}</h2>
          <p>{Math.floor(result.progress * 100)}% mowed · stripes {Math.round(result.neat * 100)}% neat</p>
          <div className="mt-receipt">
            <span>Pay</span><b>+{result.pay}</b>
            {result.bonus > 0 && <><span>Bonus (stars, compost, hat)</span><b>+{result.bonus}</b></>}
            {result.oops > 0 && <><span>Oops ({result.flowers ? 'flowers' : ''}{result.flowers && result.gnomes ? ' & ' : ''}{result.gnomes ? 'gnomes' : ''})</span><b>-{result.oops}</b></>}
          </div>
          <p className="mm-earned">+{result.coins} 🪙</p>
          <small className="muted">⭐ finish it · ⭐ neat stripes (go back and forth) · ⭐ don't mow the flowers</small>
          <div className="kd-names">
            <button onClick={() => { setResult(null); setScreen(result.lawn.id); }}>Mow again</button>
            <button className="secondary" onClick={() => { setResult(null); setScreen(null); }}>Back to town</button>
          </div>
        </div>
      )}
      {panel && (
        <div className="kd-panel mm-results">
          {panel === 'help' ? (
            <>
              <h2>🌱 Welcome to Mow Town!</h2>
              <ul className="ff-help">
                <li>Neighbors pay you to <b>mow their lawns</b>. Steer with the stick.</li>
                <li>Mow <b>back and forth</b> for neat stripes ⭐. Finish the lawn ⭐. Don't mow the <b>flowers</b> ⭐.</li>
                <li>When your <b>bag is full</b>, drive to the green bin to empty it (compost = coins!).</li>
                <li>Watch out: rocks go CLANG, sprinklers make you soggy, and the <b>dog steals hats</b>. Catch him!</li>
                <li>Spend coins on <b>bigger mowers</b>, upgrades, paint, hats and <b>robot helpers</b>.</li>
              </ul>
              <button onClick={() => { const s = { ...shop, help: true }; setShop(s); setPanel(null); }}>Let's mow! 🚜</button>
            </>
          ) : (
            <>
              <h2>🤖 Welcome back!</h2>
              <p>Your robot crew mowed lawns while you were away and earned <b>🪙 {shop.awayCoins}</b>!</p>
              <button onClick={() => setPanel(null)}>Nice!</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
