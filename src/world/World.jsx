import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Character from './Character.jsx';
import Building from './Building.jsx';
import Joystick from './Joystick.jsx';
import Minimap from './Minimap.jsx';
import { getBuildings, SPAWN, WORLD_RADIUS, PLAZA } from './layout.js';
import { buildingState } from '../config/games.js';
import { EMOTES, auraLevel } from '../config/catalog.js';
import { joinPresence, watchPresence, getPlayer, updateKid, sendReport } from '../lib/api.js';
import { allowedPhrases } from '../lib/slang.js';
import { load, save } from '../lib/storage.js';
import { sfx, setMuted, isMuted } from '../lib/sound.js';

const SPEED = 6;
const CAM_OFFSET = new THREE.Vector3(0, 11, 10); // high, behind: Animal Crossing style
const STALE_MS = 60000;
const BUBBLE_MS = 4000;

function Scene({ look, input, me, others, buildings, onNear, presence, labelEls, myEmote }) {
  const player = useRef();
  const { camera, size } = useThree();
  const keys = useRef({});
  const lastSent = useRef(0);
  const near = useRef(null);
  const v = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const down = (e) => { keys.current[e.key.toLowerCase()] = true; };
    const up = (e) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.1);
    const k = keys.current;
    let x = input.current.x + ((k.d || k.arrowright) ? 1 : 0) - ((k.a || k.arrowleft) ? 1 : 0);
    let z = input.current.y + ((k.s || k.arrowdown) ? 1 : 0) - ((k.w || k.arrowup) ? 1 : 0);
    const len = Math.hypot(x, z);
    const m = me.current;
    m.moving = len > 0.1;
    if (m.moving) {
      if (len > 1) { x /= len; z /= len; }
      m.x += x * SPEED * dt;
      m.z += z * SPEED * dt;
      m.rot = Math.atan2(x, z);
      m.walked += Math.hypot(x, z) * SPEED * dt;
    }
    // Stay inside the world and out of buildings.
    const d = Math.hypot(m.x, m.z);
    if (d > WORLD_RADIUS) { m.x *= WORLD_RADIUS / d; m.z *= WORLD_RADIUS / d; }
    let closest = null;
    for (const b of buildings) {
      const dx = m.x - b.x;
      const dz = m.z - b.z;
      const dist = Math.hypot(dx, dz);
      if (dist < b.r) { m.x = b.x + (dx / dist) * b.r; m.z = b.z + (dz / dist) * b.r; }
      if (dist < b.r + 2.6 && (!closest || dist < closest.dist)) closest = { b, dist };
    }
    const nearId = closest?.b.game.id || null;
    if (nearId !== near.current) { near.current = nearId; onNear(closest?.b || null); }

    if (player.current) {
      player.current.position.set(m.x, 0, m.z);
      player.current.rotation.y = m.rot;
    }
    v.set(m.x, 0, m.z).add(CAM_OFFSET);
    camera.position.lerp(v, 0.12);
    camera.lookAt(m.x, 1, m.z);

    const now = performance.now();
    if (now - lastSent.current > 200 && (m.moving || m.dirty)) {
      lastSent.current = now;
      m.dirty = false;
      presence.current.update(m);
    }

    // Name tags and chat bubbles follow heads on screen.
    const place = (id, px, pz) => {
      const el = labelEls.current[id];
      if (!el) return;
      v.set(px, 2.3, pz).project(camera);
      const visible = v.z < 1;
      el.style.display = visible ? 'block' : 'none';
      el.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * size.width}px, ${(-v.y * 0.5 + 0.5) * size.height}px)`;
    };
    place('me', m.x, m.z);
    for (const [id, o] of Object.entries(others.current)) {
      o.sx += (o.x - o.sx) * 0.2;
      o.sz += (o.z - o.sz) * 0.2;
      place(id, o.sx, o.sz);
    }
  });

  return (
    <>
      <color attach="background" args={['#8fd3ff']} />
      <fog attach="fog" args={['#8fd3ff', 40, 75]} />
      <hemisphereLight args={['#ffffff', '#5a8a3a', 0.9]} />
      <directionalLight position={[15, 25, 10]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[WORLD_RADIUS + 12, 48]} />
        <meshStandardMaterial color="#6cc24a" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[PLAZA.r, 32]} />
        <meshStandardMaterial color="#e9d9b0" />
      </mesh>
      {/* plaza fountain */}
      <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[1.6, 1.8, 0.8, 16]} /><meshStandardMaterial color="#d8d2e8" /></mesh>
      <mesh position={[0, 0.82, 0]}><cylinderGeometry args={[1.35, 1.35, 0.05, 16]} /><meshStandardMaterial color="#4fb8ff" emissive="#123a66" /></mesh>
      {buildings.map((b) => <Building key={b.game.id} spot={b} state={b.state} />)}
      <group ref={player}><Character look={look} bounce={1} emote={myEmote} /></group>
      <Others others={others} />
    </>
  );
}

function OtherKid({ data }) {
  const g = useRef();
  useFrame(() => {
    if (!g.current) return;
    g.current.position.set(data.sx, 0, data.sz);
    g.current.rotation.y = data.rot || 0;
  });
  return <group ref={g}><Character look={data.look} emote={data.emote} /></group>;
}

function Others({ others }) {
  const [, force] = useState(0);
  useEffect(() => { const t = setInterval(() => force((n) => n + 1), 500); return () => clearInterval(t); }, []);
  return Object.entries(others.current).filter(([, o]) => o.look).map(([id, o]) => <OtherKid key={id} data={o} />);
}

const COACH_STEPS = [
  { id: 'walk', text: 'Drag the circle to walk around!' },
  { id: 'emote', text: 'Tap the smiley to do an emote.' },
  { id: 'chat', text: 'Tap the speech bubble to say something.' },
  { id: 'play', text: 'Walk up to a building and press Play!' },
];

export default function World({ kid, household, config, onPlay, onEditCharacter, onSwitchPlayer }) {
  const input = useRef({ x: 0, y: 0 });
  const me = useRef({ ...SPAWN, walked: 0, moving: false, dirty: true, emote: 0, chat: 0 });
  const others = useRef({});
  const labelEls = useRef({});
  const presence = useRef({ update: () => {}, leave: () => {} });
  const looks = useRef({});
  const [near, setNear] = useState(null);
  const [sheet, setSheet] = useState(null); // 'emote' | 'chat' | 'menu' | {player}
  const [myEmote, setMyEmote] = useState(0);
  const [myChat, setMyChat] = useState('');
  const [otherIds, setOtherIds] = useState([]);
  const [coach, setCoach] = useState(() => load(`bra.coach.${kid.id}`, 0));
  const [muted, setMute] = useState(isMuted());
  const [toast, setToast] = useState('');

  const phrases = useMemo(() => allowedPhrases(config.quickChat, config.slang), [config]);
  const buildings = useMemo(
    () => getBuildings().map((b) => ({ ...b, state: buildingState(b.game, { isBeta: kid.beta }) })),
    [kid.beta],
  );
  const hidden = useMemo(() => new Set(kid.hidden || []), [kid.hidden]);

  const advanceCoach = (stepId) => {
    if (COACH_STEPS[coach]?.id !== stepId) return;
    const next = coach + 1;
    setCoach(next);
    save(`bra.coach.${kid.id}`, next);
  };

  useEffect(() => {
    presence.current = joinPresence(kid.id, household);
    const p = presence.current;
    return () => p.leave();
  }, [kid.id, household]);

  useEffect(() => watchPresence((all) => {
    const now = Date.now();
    const next = {};
    for (const [id, s] of Object.entries(all)) {
      if (id === kid.id || hidden.has(id) || now - s.t > STALE_MS) continue;
      const prev = others.current[id];
      next[id] = { ...s, sx: prev?.sx ?? s.x, sz: prev?.sz ?? s.z, look: looks.current[id]?.character, name: looks.current[id]?.nickname };
      if (!looks.current[id]) {
        looks.current[id] = {};
        getPlayer(id).then((p) => {
          if (!p) return;
          looks.current[id] = p;
          if (others.current[id]) Object.assign(others.current[id], { look: p.character, name: p.nickname });
        });
      }
    }
    others.current = next;
    setOtherIds(Object.keys(next));
  }), [kid.id, hidden]);

  // Coach step 1 finishes after a short walk.
  useEffect(() => {
    if (COACH_STEPS[coach]?.id !== 'walk') return;
    const t = setInterval(() => { if (me.current.walked > 4) advanceCoach('walk'); }, 300);
    return () => clearInterval(t);
  });

  const doEmote = (i) => {
    sfx.tap();
    setSheet(null);
    setMyEmote(i + 1);
    me.current.emote = i + 1;
    me.current.dirty = true;
    advanceCoach('emote');
    setTimeout(() => { setMyEmote(0); me.current.emote = 0; me.current.dirty = true; }, 3000);
  };
  const doChat = (text) => {
    sfx.tap();
    setSheet(null);
    setMyChat(text);
    me.current.chat = config.quickChat.indexOf(text) + 1;
    me.current.dirty = true;
    advanceCoach('chat');
    setTimeout(() => { setMyChat(''); me.current.chat = 0; me.current.dirty = true; }, BUBBLE_MS);
  };
  const hidePlayer = async (id) => {
    await updateKid(household, kid.id, { hidden: [...(kid.hidden || []), id] });
    setSheet(null);
    setToast('Player hidden');
    setTimeout(() => setToast(''), 2000);
  };
  const report = async (id) => {
    await sendReport(household, kid.id, id, 'Reported from the world');
    setSheet(null);
    setToast('Thanks! A grown-up will check.');
    setTimeout(() => setToast(''), 2500);
  };

  const nearState = near?.state;
  const coachStep = COACH_STEPS[coach];

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas shadows camera={{ fov: 45, position: [SPAWN.x, 11, SPAWN.z + 10] }} dpr={[1, 1.75]}>
        <Scene look={kid.character} input={input} me={me} others={others} buildings={buildings}
          onNear={setNear} presence={presence} labelEls={labelEls} myEmote={myEmote} />
      </Canvas>

      {/* Name tags and chat bubbles */}
      <div className="hud" style={{ pointerEvents: 'none' }}>
        <div ref={(el) => { labelEls.current.me = el; }} style={{ position: 'absolute', left: 0, top: 0 }}>
          {myChat && <div className="pill" style={{ background: '#fff', color: '#1b0b3a' }}>{myChat}</div>}
        </div>
        {otherIds.map((id) => {
          const o = others.current[id];
          const chat = o?.chat ? config.quickChat[o.chat - 1] : '';
          return (
            <div key={id} ref={(el) => { labelEls.current[id] = el; }} style={{ position: 'absolute', left: 0, top: 0, textAlign: 'center' }}>
              {chat && <div className="pill" style={{ background: '#fff', color: '#1b0b3a', marginBottom: 4 }}>{chat}</div>}
              <button className="pill small" style={{ pointerEvents: 'auto', minHeight: 32, padding: '4px 12px', fontSize: 15, boxShadow: 'none', color: '#fff' }}
                onClick={() => setSheet({ player: id })}>
                {looks.current[id]?.nickname || 'Friend'}
              </button>
            </div>
          );
        })}
      </div>

      <div className="hud">
        <div className="hud-top">
          <span className="pill">Tickets {kid.tickets ?? 0}</span>
          <span className="pill">Aura Lv {auraLevel(kid.lifetimeTickets || 0)}</span>
          <button className="pill" style={{ boxShadow: 'none', color: '#fff', minHeight: 40 }} onClick={() => setSheet('menu')} aria-label="Menu">Menu</button>
        </div>
        <Minimap buildings={buildings} me={me} others={others} />

        {coachStep && (
          <div className="coach" role="status">
            <b>Coach Nug:</b> <span>{coachStep.text}</span>
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}

        {near && !sheet && (
          <div className="prompt">
            <div className="title">{near.game.name}</div>
            <div className="small">
              {nearState === 'construction' ? 'Under construction. Coming soon!' : `${near.game.era}${nearState === 'test' ? ' · In test' : ''}`}
            </div>
          </div>
        )}

        <Joystick input={input} />
        <div className="actions">
          <div className="row">
            <button className="round secondary" aria-label="Emote" onClick={() => setSheet(sheet === 'emote' ? null : 'emote')}>☺</button>
            <button className="round secondary" aria-label="Quick chat" onClick={() => setSheet(sheet === 'chat' ? null : 'chat')}>…</button>
          </div>
          <button className="play-btn" disabled={!near || nearState === 'construction'}
            onClick={() => { advanceCoach('play'); sfx.win(); onPlay(near.game.id); }}>
            Play
          </button>
        </div>

        {sheet === 'emote' && (
          <div className="sheet" style={{ bottom: 190 }}>
            {EMOTES.map((e, i) => <button key={e} className="chip" onClick={() => doEmote(i)}>{e}</button>)}
          </div>
        )}
        {sheet === 'chat' && (
          <div className="sheet" style={{ bottom: 190 }}>
            {phrases.map((p) => <button key={p} className="chip" onClick={() => doChat(p)}>{p}</button>)}
          </div>
        )}
        {sheet === 'menu' && (
          <div className="sheet" style={{ top: 70, bottom: 'auto' }}>
            <button className="chip" onClick={() => { setSheet(null); onEditCharacter(); }}>Change my look</button>
            <button className="chip" onClick={() => { setMuted(!muted); setMute(!muted); }}>{muted ? 'Sound on' : 'Mute'}</button>
            <button className="chip" onClick={() => { setSheet(null); onSwitchPlayer(); }}>Switch player</button>
            <button className="chip" onClick={() => setSheet(null)}>Close</button>
          </div>
        )}
        {sheet?.player && (
          <div className="sheet" style={{ top: 70, bottom: 'auto' }}>
            <div style={{ width: '100%', textAlign: 'center' }} className="title">{looks.current[sheet.player]?.nickname || 'Friend'}</div>
            <button className="chip" onClick={() => hidePlayer(sheet.player)}>Hide on my screen</button>
            <button className="chip" onClick={() => report(sheet.player)}>Tell a grown-up</button>
            <button className="chip" onClick={() => setSheet(null)}>Close</button>
          </div>
        )}
      </div>
    </div>
  );
}
