// Inside a house: walk around, visit with friends, and (in your own house)
// decorate. Each floor is one 8 x 8 tile room.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Character from '../world/Character.jsx';
import Joystick from '../world/Joystick.jsx';
import UiIcon from '../icons/UiIcon.jsx';
import { Piece, piecePose, TILE } from './Furniture.jsx';
import { wallpaperTexture, floorTexture } from './textures.js';
import {
  FURNITURE, WALLPAPERS, FLOORS, ROOM_TILES, fullHouse, canPlace, footprint, placedCounts,
  piecesOwned, ownsHome, homeKey,
} from '../config/home.js';
import { TROPHIES, EMOTES, EMOTE_EMOJI } from '../config/catalog.js';
import PhotoAlbum from './PhotoAlbum.jsx';
import { watchPlayer, updateKid, joinPresence, watchPresence, getPlayer } from '../lib/api.js';
import Pet from '../world/Pet.jsx';
import { petsOwned, petById, petLevel } from '../config/stuff.js';
import { sfx } from '../lib/sound.js';
import { unreadMail } from '../config/suggestions.js';
import { Mailbox } from '../screens/SuggestionBox.jsx';

const HALF = (ROOM_TILES * TILE) / 2;
const WALL_H = 3.4;
const SPEED = 5;
const STALE_MS = 60000;
const roomKey = (ownerId, floor) => `house-${ownerId}-${floor}`;
const trophyName = (id) => TROPHIES.find((t) => t.id === id)?.name || id;

function blockedTiles(room) {
  const set = new Set();
  for (const p of room.items || []) {
    if (FURNITURE.find((f) => f.id === p.id)?.flat) continue;
    for (const [x, z] of footprint(p)) set.add(`${x},${z}`);
  }
  return set;
}
const tileAt = (x, z) => [Math.floor((x + HALF) / TILE), Math.floor((z + HALF) / TILE)];

// Pets you own wander around the house (tap one for a trick).
function HousePet({ id, start, lv = 1, acc = null }) {
  const g = useRef();
  const st = useRef({ x: start[0], z: start[1], tx: start[0], tz: start[1], wait: 1, rot: 0 });
  const moving = useRef(false);
  const [trick, setTrick] = useState(0);
  useFrame((_, dt) => {
    const p = st.current;
    const dx = p.tx - p.x; const dz = p.tz - p.z; const d = Math.hypot(dx, dz);
    moving.current = d > 0.1;
    if (moving.current) { p.x += (dx / d) * Math.min(d, 1.2 * dt); p.z += (dz / d) * Math.min(d, 1.2 * dt); p.rot = Math.atan2(dx, dz); }
    else if ((p.wait -= dt) <= 0) { p.wait = 1 + Math.random() * 3; p.tx = (Math.random() - 0.5) * (HALF * 2 - 2); p.tz = (Math.random() - 0.5) * (HALF * 2 - 2); }
    if (g.current) { g.current.position.set(p.x, 0, p.z); g.current.rotation.y = p.rot; }
  });
  return <group ref={g} onClick={(e) => { e.stopPropagation(); setTrick((n) => n + 1); sfx.tap(); }}><Pet id={id} trick={trick} moving={moving} scale={1.2} lv={lv} acc={acc} /></group>;
}

function Room({ room, trophyCase, decorating, placing, selected, onFloorTap, onPieceTap, onShelfTap }) {
  const paper = wallpaperTexture(room.wallpaper, 4, 2);
  const floor = floorTexture(room.floor, ROOM_TILES / 2, ROOM_TILES / 2);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow
        onClick={(e) => { e.stopPropagation(); onFloorTap(e.point); }}>
        <planeGeometry args={[HALF * 2, HALF * 2]} />
        <meshStandardMaterial map={floor} />
      </mesh>
      {decorating && (
        <gridHelper args={[HALF * 2, ROOM_TILES, '#ffffff', '#ffffff']} position={[0, 0.02, 0]}
          material-transparent material-opacity={placing ? 0.6 : 0.25} />
      )}
      {/* back, left, right walls (the front is open so we can see in) */}
      <mesh position={[0, WALL_H / 2, -HALF]} receiveShadow><boxGeometry args={[HALF * 2 + 0.4, WALL_H, 0.2]} /><meshStandardMaterial map={paper} /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * HALF, WALL_H / 2, 0]} receiveShadow><boxGeometry args={[0.2, WALL_H, HALF * 2]} /><meshStandardMaterial map={paper} /></mesh>
      ))}
      {/* baseboards */}
      <mesh position={[0, 0.1, -HALF + 0.12]}><boxGeometry args={[HALF * 2, 0.2, 0.05]} /><meshStandardMaterial color="#ffffff" /></mesh>
      {/* front step and doormat: the way out */}
      <mesh position={[0, 0.02, HALF + 0.5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.6, 0.9]} /><meshStandardMaterial color="#8a5a35" /></mesh>

      {/* trophy shelf on the back wall */}
      <group position={[0, 1.7, -HALF + 0.35]} onClick={(e) => { e.stopPropagation(); onShelfTap(); }}>
        <mesh><boxGeometry args={[3.4, 0.12, 0.45]} /><meshStandardMaterial color="#8a5a35" /></mesh>
        <mesh position={[0, 0.75, -0.2]}><boxGeometry args={[3.4, 1.5, 0.05]} /><meshStandardMaterial color="#5a3a1a" transparent opacity={0.25} /></mesh>
        {(trophyCase || []).slice(0, 6).map((t, i) => (
          <group key={t} position={[-1.375 + i * 0.55, 0.06, 0]}>
            <mesh position={[0, 0.06, 0]}><boxGeometry args={[0.28, 0.12, 0.28]} /><meshStandardMaterial color="#3a3450" /></mesh>
            <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.16, 0.06, 0.3, 12]} /><meshStandardMaterial color="#ffcc33" metalness={0.7} roughness={0.25} /></mesh>
          </group>
        ))}
        {!(trophyCase || []).length && <mesh position={[0, 0.25, 0]}><boxGeometry args={[0.5, 0.4, 0.05]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.4} /></mesh>}
      </group>

      {(room.items || []).map((p, i) => {
        const pose = piecePose(p, ROOM_TILES);
        return (
          <group key={`${p.id}-${i}`} position={[pose.x, 0, pose.z]} rotation={[0, pose.rot, 0]}
            onClick={(e) => { if (!decorating) return; e.stopPropagation(); onPieceTap(i); }}>
            <Piece id={p.id} />
            {selected === i && <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.7, 0.85, 24]} /><meshBasicMaterial color="#ffcc33" /></mesh>}
          </group>
        );
      })}
    </group>
  );
}

function Visitor({ data }) {
  const g = useRef();
  useFrame(() => {
    if (!g.current) return;
    data.sx += (data.x - data.sx) * 0.2;
    data.sz += (data.z - data.sz) * 0.2;
    g.current.position.set(data.sx, 0, data.sz);
    g.current.rotation.y = data.rot || 0;
  });
  return <group ref={g}><Character look={data.look} outfit={data.outfit} emote={data.emote} bounce={0} /></group>;
}

function Scene({ room, blocked, me, input, presence, decorating, look, outfit, emote, roomId, roomProps }) {
  const player = useRef();
  const keys = useRef({});
  const lastSent = useRef(0);
  const { camera, size } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);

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
    const m = me.current;
    let x = input.current.x + ((k.d || k.arrowright) ? 1 : 0) - ((k.a || k.arrowleft) ? 1 : 0);
    let z = input.current.y + ((k.s || k.arrowdown) ? 1 : 0) - ((k.w || k.arrowup) ? 1 : 0);
    if (decorating) { x = 0; z = 0; }
    const len = Math.hypot(x, z);
    m.moving = len > 0.1;
    if (m.moving) {
      if (len > 1) { x /= len; z /= len; }
      const free = (px, pz) => {
        if (Math.abs(px) > HALF - 0.35 || pz < -HALF + 0.35 || pz > HALF + 0.6) return false;
        const [tx, tz] = tileAt(px, pz);
        return !blocked.has(`${tx},${tz}`);
      };
      const nx = m.x + x * SPEED * dt;
      const nz = m.z + z * SPEED * dt;
      if (free(nx, m.z)) m.x = nx;
      if (free(m.x, nz)) m.z = nz;
      m.rot = Math.atan2(x, z);
      m.walked = (m.walked || 0) + len * SPEED * dt;
    }
    if (player.current) {
      player.current.position.set(m.x, 0, m.z);
      player.current.rotation.y = m.rot;
    }
    // Decorating: a fixed view of the whole room. Otherwise follow the player.
    const aspect = size.width / size.height;
    const fit = Math.max(15, (HALF + 0.8) / (Math.tan(THREE.MathUtils.degToRad(22.5)) * Math.min(aspect, 1.4)));
    if (decorating) {
      target.set(0, fit * 0.78, fit * 0.62 + 2);
      camera.position.lerp(target, 0.15);
      camera.lookAt(0, 0, 2.2);
    } else {
      // Close enough to feel cozy, far enough to see most of the room.
      const d = fit * 0.72;
      const fx = m.x * 0.5;
      const fz = m.z * 0.4;
      target.set(fx, d * 0.75, fz + d * 0.66);
      camera.position.lerp(target, 0.1);
      camera.lookAt(fx, 0.5, fz);
    }

    const now = performance.now();
    if (now - lastSent.current > 200 && (m.moving || m.dirty)) {
      lastSent.current = now;
      m.dirty = false;
      presence.current.update({ ...m, room: roomId });
    }
  });

  return (
    <>
      <color attach="background" args={['#1b0b3a']} />
      <hemisphereLight args={['#ffffff', '#6b5a4a', 1.0]} />
      <directionalLight position={[4, 12, 8]} intensity={1.1} castShadow shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
      <pointLight position={[0, 3, 0]} intensity={8} distance={12} color="#fff1d6" />
      <Room room={room} {...roomProps} />
      <group ref={player}><Character look={look} outfit={outfit} emote={emote} movingRef={me} bounce={1} /></group>
    </>
  );
}

export default function HouseScreen({ ownerId, kid, household, onExit }) {
  const mine = ownerId === kid.id;
  const [owner, setOwner] = useState(null);
  const [house, setHouse] = useState(() => (mine ? fullHouse(kid.house) : null));
  const [floor, setFloor] = useState(0);
  const [decorating, setDecorating] = useState(false);
  const [tab, setTab] = useState('furniture');
  const [placing, setPlacing] = useState(null); // furniture id
  const [selected, setSelected] = useState(null); // index of a placed piece
  const [sheet, setSheet] = useState(null); // 'emote' | 'shelf'
  const [emote, setEmote] = useState(0);
  const [toast, setToast] = useState('');
  const [visitors, setVisitors] = useState([]);
  const me = useRef({ x: 0, z: HALF - 0.6, rot: Math.PI, moving: false, dirty: true, emote: 0 });
  const input = useRef({ x: 0, y: 0 });
  const presence = useRef({ update: () => {}, leave: () => {} });
  const others = useRef({});
  const looks = useRef({});
  const saveTimer = useRef(null);

  useEffect(() => watchPlayer(ownerId, (p) => {
    setOwner(p);
    if (!mine) setHouse(fullHouse(p?.house));
  }), [ownerId, mine]);

  useEffect(() => {
    presence.current = joinPresence(kid.id, household);
    const p = presence.current;
    return () => p.leave();
  }, [kid.id, household]);

  const floors = Math.max(1, Math.min(3, house?.floors || 1));
  const roomId = roomKey(ownerId, floor);
  const hidden = useMemo(() => new Set(kid.hidden || []), [kid.hidden]);

  // Friends in this room.
  useEffect(() => watchPresence((all) => {
    const now = Date.now();
    const next = {};
    for (const [id, s] of Object.entries(all)) {
      if (id === kid.id || hidden.has(id) || s.room !== roomId || now - s.t > STALE_MS) continue;
      const prev = others.current[id];
      next[id] = { ...s, sx: prev?.sx ?? s.x, sz: prev?.sz ?? s.z, look: looks.current[id]?.character, outfit: looks.current[id]?.outfit };
      if (!looks.current[id]) {
        looks.current[id] = {};
        getPlayer(id).then((p) => { if (p) { looks.current[id] = p; if (others.current[id]) Object.assign(others.current[id], { look: p.character, outfit: p.outfit }); } });
      }
    }
    others.current = next;
    setVisitors(Object.keys(next));
  }), [kid.id, hidden, roomId]);

  useEffect(() => { me.current.dirty = true; }, [roomId]);

  const flash = (text, ms = 2200) => { setToast(text); setTimeout(() => setToast(''), ms); };

  // Save decorating changes a moment after the last one.
  const commit = (next) => {
    setHouse(next);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => updateKid(household, kid.id, { house: next }).catch(() => flash('Could not save. Check your internet.')), 600);
  };
  useEffect(() => () => clearTimeout(saveTimer.current), []);

  if (!house || (!mine && !owner)) return <div className="screen"><h2>Knocking…</h2></div>;

  const room = house.rooms[floor];
  const blocked = blockedTiles(room);
  const setRoom = (r) => commit({ ...house, rooms: house.rooms.map((x, i) => (i === floor ? r : x)) });
  const placed = placedCounts(house);
  const left = (id) => piecesOwned(kid.furniture, id) - (placed[id] || 0);
  const name = mine ? 'Your house' : `${owner.nickname}'s house`;
  const trophyCase = mine ? kid.trophyCase || [] : owner.trophyCase || [];
  const housePets = (mine ? petsOwned(kid.inventory).map((p) => p.id) : owner.pets || []).filter((id) => petById(id));

  const onFloorTap = (pt) => {
    if (!decorating) return;
    if (selected != null) { setSelected(null); return; }
    if (!placing) return;
    const f = FURNITURE.find((x) => x.id === placing);
    const [tx, tz] = tileAt(pt.x, pt.z);
    const piece = { id: placing, x: tx - Math.floor((f.size[0] - 1) / 2), z: tz - Math.floor((f.size[1] - 1) / 2), r: 0 };
    if (!canPlace(room, piece)) { sfx.tap(); flash("It doesn't fit there"); return; }
    sfx.tap();
    setRoom({ ...room, items: [...room.items, piece] });
    if (left(placing) <= 1) setPlacing(null);
  };

  const turn = () => {
    const p = room.items[selected];
    for (let r = 1; r <= 3; r++) {
      const next = { ...p, r: (p.r + r) % 4 };
      if (canPlace(room, next, selected)) {
        setRoom({ ...room, items: room.items.map((x, i) => (i === selected ? next : x)) });
        return;
      }
    }
    flash('No room to turn it');
  };
  const putAway = () => {
    setRoom({ ...room, items: room.items.filter((_, i) => i !== selected) });
    setSelected(null);
  };
  const move = () => {
    const id = room.items[selected].id;
    putAway();
    setPlacing(id);
    flash('Tap the floor to put it down');
  };

  const doEmote = (i) => {
    setSheet(null);
    setEmote(i + 1);
    me.current.emote = i + 1;
    me.current.dirty = true;
    setTimeout(() => { setEmote(0); me.current.emote = 0; me.current.dirty = true; }, 3000);
  };

  const toggleTrophy = (id) => {
    const has = trophyCase.includes(id);
    if (!has && trophyCase.length >= 6) { flash('The shelf holds 6. Take one off first.'); return; }
    updateKid(household, kid.id, { trophyCase: has ? trophyCase.filter((t) => t !== id) : [...trophyCase, id] });
  };

  const sceneProps = {
    trophyCase, decorating, placing, selected, onFloorTap,
    onPieceTap: (i) => { setPlacing(null); setSelected(i); sfx.tap(); },
    onShelfTap: () => { if (!decorating) setSheet('shelf'); },
  };

  return (
    <div style={{ position: 'fixed', inset: 0, touchAction: 'none' }}>
      <Canvas shadows camera={{ fov: 45, position: [0, 9.5, HALF + 9] }} dpr={[1, 1.75]}>
        <Scene room={room} blocked={blocked} me={me} input={input} presence={presence} decorating={decorating}
          look={kid.character} outfit={kid.outfit} emote={emote} roomId={roomId} roomProps={sceneProps} />
        {visitors.map((id) => others.current[id]?.look && <Visitor key={id} data={others.current[id]} />)}
        {floor === 0 && !decorating && housePets.map((id, i) => <HousePet key={id} id={id} start={[-HALF + 1.5 + (i % 4) * 1.6, HALF - 1.5 - Math.floor(i / 4) * 1.6]} lv={mine ? petLevel(kid.petXp?.[id]?.xp) : 1} acc={mine ? kid.petXp?.[id]?.acc : null} />)}
      </Canvas>

      <div className="hud">
        <div className="hud-top" style={{ maxWidth: 'calc(100% - 20px)' }}>
          <button className="pill" style={{ boxShadow: 'none', color: '#fff', minHeight: 40 }} onClick={() => { sfx.tap(); onExit(); }}>
            <span className="icon-label"><UiIcon name="back" size={20} />Leave</span>
          </button>
          <span className="pill">{name}</span>
          {floors > 1 && Array.from({ length: floors }, (_, i) => (
            <button key={i} className={`pill${floor === i ? ' floor-on' : ''}`} style={{ boxShadow: 'none', minHeight: 40, color: '#fff' }}
              onClick={() => { setFloor(i); setSelected(null); setPlacing(null); sfx.tap(); }}>
              Floor {i + 1}
            </button>
          ))}
          {mine && (
            <>
              <button className={`pill${decorating ? ' floor-on' : ''}`} style={{ boxShadow: 'none', minHeight: 40, color: '#fff' }}
                onClick={() => { setDecorating(!decorating); setPlacing(null); setSelected(null); setSheet(null); }}>
                {decorating ? 'Done decorating' : 'Decorate'}
              </button>
              <button className="pill" style={{ boxShadow: 'none', color: '#fff', minHeight: 40 }}
                onClick={() => { const v = !kid.doorLocked; updateKid(household, kid.id, { doorLocked: v }); flash(v ? 'Door locked. Friends can\'t come in.' : 'Door open. Friends can visit!'); }}>
                {kid.doorLocked ? 'Door: locked' : 'Door: open'}
              </button>
            </>
          )}
          {mine && (
            <button className="pill" style={{ boxShadow: 'none', color: '#fff', minHeight: 40 }} onClick={() => setSheet('mail')}>
              📬 Mail{unreadMail(kid) ? ` (${unreadMail(kid)} new)` : ''}
            </button>
          )}
          {mine && (
            <button className="pill" style={{ boxShadow: 'none', color: '#fff', minHeight: 40 }} onClick={() => setSheet('album')}>📸 Photos</button>
          )}
          {visitors.length > 0 && (
            <span className="pill small">Here: {visitors.map((id) => looks.current[id]?.nickname || 'Friend').join(', ')}</span>
          )}
        </div>

        {toast && <div className="toast">{toast}</div>}

        {!decorating && (
          <>
            <Joystick input={input} />
            <div className="actions">
              <button className="round secondary" aria-label="Emote" onClick={() => setSheet(sheet === 'emote' ? null : 'emote')}><UiIcon name="emote" /></button>
            </div>
          </>
        )}

        {sheet === 'emote' && (
          <div className="sheet" style={{ bottom: 100 }}>
            {EMOTES.map((e, i) => <button key={e} className="chip icon-label" onClick={() => doEmote(i)}><span className="emote-emoji">{EMOTE_EMOJI[i]}</span>{e}</button>)}
          </div>
        )}
        {sheet === 'mail' && <Mailbox kid={kid} household={household} onClose={() => setSheet(null)} />}
        {sheet === 'album' && <PhotoAlbum kid={kid} household={household} onClose={() => setSheet(null)} />}
        {sheet === 'shelf' && (
          <div className="sheet" style={{ top: 70, bottom: 'auto' }}>
            <div className="title" style={{ width: '100%', textAlign: 'center' }}>Trophy shelf</div>
            {trophyCase.length
              ? trophyCase.map((t) => <span key={t} className="chip on">{trophyName(t)}</span>)
              : <p className="muted small">{mine ? 'Tap Decorate, then Trophies, to put trophies here.' : 'No trophies on the shelf yet.'}</p>}
            <button className="chip icon-label" onClick={() => setSheet(null)}><UiIcon name="close" size={22} />Close</button>
          </div>
        )}

        {decorating && selected != null && room.items[selected] && (
          <div className="sheet deco-sheet">
            <div className="title" style={{ width: '100%', textAlign: 'center' }}>{FURNITURE.find((f) => f.id === room.items[selected].id)?.name}</div>
            <button className="chip" onClick={turn}>Turn</button>
            <button className="chip" onClick={move}>Move</button>
            <button className="chip" onClick={putAway}>Put away</button>
            <button className="chip" onClick={() => setSelected(null)}>Done</button>
          </div>
        )}

        {decorating && selected == null && (
          <div className="sheet deco-sheet">
            <div className="row" style={{ width: '100%', justifyContent: 'center', gap: 6 }}>
              {[['furniture', 'Furniture'], ['wallpaper', 'Wallpaper'], ['floor', 'Floor'], ['trophies', 'Trophies']].map(([id, label]) => (
                <button key={id} className={`chip small${tab === id ? ' on' : ''}`} onClick={() => { setTab(id); setPlacing(null); }}>{label}</button>
              ))}
            </div>
            {tab === 'furniture' && (
              <>
                <p className="small" style={{ width: '100%', textAlign: 'center', margin: 0 }}>
                  {placing ? `Tap the floor to place your ${FURNITURE.find((f) => f.id === placing).name}` : 'Pick a piece, then tap the floor. Tap a piece in the room to turn or move it.'}
                </p>
                <div className="deco-list">
                  {FURNITURE.filter((f) => piecesOwned(kid.furniture, f.id) > 0).map((f) => (
                    <button key={f.id} className={`chip small${placing === f.id ? ' on' : ''}`} disabled={left(f.id) <= 0}
                      onClick={() => setPlacing(placing === f.id ? null : f.id)}>
                      {f.name} ×{left(f.id)}
                    </button>
                  ))}
                </div>
                <p className="muted small" style={{ width: '100%', textAlign: 'center', margin: 0 }}>Get more at the Home Shop.</p>
              </>
            )}
            {(tab === 'wallpaper' || tab === 'floor') && (
              <div className="deco-list">
                {(tab === 'wallpaper' ? WALLPAPERS : FLOORS).map((w) => {
                  const owned = ownsHome({ ...w, key: homeKey(tab, w.id) }, kid.inventory || []);
                  const on = room[tab] === w.id;
                  return (
                    <button key={w.id} className={`chip small${on ? ' on' : ''}`} disabled={!owned}
                      onClick={() => setRoom({ ...room, [tab]: w.id })}>
                      {w.name}{owned ? '' : ` · ${w.price.toLocaleString('en-US')} at Home Shop`}
                    </button>
                  );
                })}
              </div>
            )}
            {tab === 'trophies' && (
              <div className="deco-list">
                {(kid.trophies || []).length === 0 && <p className="muted small">Win trophies in the arcade to show them off here!</p>}
                {(kid.trophies || []).map((t) => (
                  <button key={t} className={`chip small${trophyCase.includes(t) ? ' on' : ''}`} onClick={() => toggleTrophy(t)}>{trophyName(t)}</button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
