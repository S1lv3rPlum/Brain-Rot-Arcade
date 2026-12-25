import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Character from './Character.jsx';
import Building from './Building.jsx';
import Joystick from './Joystick.jsx';
import Minimap from './Minimap.jsx';
import WhoOnline from './WhoOnline.jsx';
import { decadeAt } from '../lib/online.js';
import { TELEPORTERS, TELE_CHARGE, TELE_COOLDOWN, teleDrop, oppositePad, decadeSlices, busDrop, shopSpots, gameSpots, houseSpots, SPAWN, WORLD_RADIUS, PLAZA, ROADS, PATH_WIDTH, FOUNTAIN, onStage, stageSpot, STAGE_HEIGHT, PLAZA_BENCHES, plazaSeats, yardSeats } from './layout.js';
import StageFX from './Stage.jsx';
import Pet from './Pet.jsx';
import Mount, { MOUNT_LIFT, SEAT2 } from './Mount.jsx';
import { HeldToy } from './Toy.jsx';
import { FollowPet, FXLayer, addFX } from './GearLayer.jsx';
import { DecadeGround, BUS_SPOT } from './Decades.jsx';
import HolidayLayer from './Holiday.jsx';
import { activeHoliday, huntKey, huntSpots, HUNT_COUNT, HUNT_REWARD } from '../config/holidays.js';
import { mountById, toyById, petById, cleanGear, petLevel, WALK_STEP } from '../config/stuff.js';
import UiIcon from '../icons/UiIcon.jsx';
import PlaceIcon from '../icons/PlaceIcon.jsx';
import { buildingState, gameById } from '../config/games.js';
import { EMOTES, EMOTE_EMOJI, STICKERS, STICKER_MS, auraLevel, PARTY_DANCE_SECONDS, kidPartyBlock } from '../config/catalog.js';
import { dayKey } from '../lib/periods.js';
import { joinPresence, watchPresence, getPlayer, updateKid, sendReport, watchPlayers, claimPartyReward, boardTop, claimQuest, startKidParty, authMessage, findHoliday } from '../lib/api.js';
import { fullHouse, LAWN_SEATS, lawnCenter } from '../config/home.js';
import { LawnPiece } from '../house/Lawn.jsx';
import { PhotoCam, PhotoBooth } from './Photo.jsx';
import { unreadMail } from '../config/suggestions.js';
import { SuggestionBox, Mailbox } from '../screens/SuggestionBox.jsx';
import { STARTER_QUESTS, QUEST_BONUS, questById, questsDone, allQuestsDone } from '../config/quests.js';
import { allowedPhrases } from '../lib/slang.js';
import { load, save } from '../lib/storage.js';
import { sfx, setMuted, isMuted, startBeat, stopBeat } from '../lib/sound.js';
import { EventsSheet, eventList } from '../screens/Events.jsx';
import StatueSheet from '../house/StatueSheet.jsx';
import PetSheet from './PetSheet.jsx';
import { givePetXp, setPetAccessory } from '../lib/petcare.js';

const SPEED = 7;
// High camera behind the player, Animal Crossing style. camYaw turns it around the player.
const CAM_HEIGHT = 11;
const CAM_BACK = 10;
const STALE_MS = 60000;
// The Suggestion Box sits on the plaza, just right of where kids spawn.
const SUGGESTION_SPOT = { x: 4.2, z: 2.6 };
const BUBBLE_MS = 4000;

// Where you were when you went into a game or shop, so you come back there.
let lastSpot = null;

function Scene({ look, outfit, input, me, others, buildings, onNear, presence, labelEls, myEmote, kidId, camYaw, onStageChange, partyOn, champId, mailFlag, gear, riding, myTrick, myUse, myPTrick, onPetTap, fxRef, seatedWith, holiday, hunt, huntFound, seats, onSeatNear, onStand, myPose, shotRef, myPetLook }) {
  const stage = useMemo(() => stageSpot(), []);
  const wasOnStage = useRef(false);
  const yaw = useRef(camYaw.current);
  const sun = useRef();
  const sunTarget = useMemo(() => new THREE.Object3D(), []);
  const player = useRef();
  const { camera, size } = useThree();
  const keys = useRef({});
  const lastSent = useRef(0);
  const near = useRef(null);
  const nearSeat = useRef(null);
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
    if (k.q) camYaw.current += dt * 2;
    if (k.e) camYaw.current -= dt * 2;
    // Ease the camera toward its target angle.
    yaw.current += (camYaw.current - yaw.current) * Math.min(1, dt * 8);
    const sx = input.current.x + ((k.d || k.arrowright) ? 1 : 0) - ((k.a || k.arrowleft) ? 1 : 0);
    const sz = input.current.y + ((k.s || k.arrowdown) ? 1 : 0) - ((k.w || k.arrowup) ? 1 : 0);
    // "Up" on the stick always means "away from the camera".
    const cy = Math.cos(yaw.current);
    const syw = Math.sin(yaw.current);
    let x = sx * cy + sz * syw;
    let z = -sx * syw + sz * cy;
    const len = Math.hypot(x, z);
    const m = me.current;
    const mount = riding ? mountById(riding) : null;
    const speed = SPEED * (mount?.speed || 1);
    const driver = m.seat ? others.current[m.seat] : null;
    // sitting: any push on the stick stands you back up
    if (m.sit && len > 0.3) { m.sit = null; m.pose = 0; m.ph = 0; m.dirty = true; onStand(); }
    if (m.sit) {
      m.x = m.sit.x; m.z = m.sit.z; m.rot = m.sit.rot; m.moving = false;
    } else if (driver) {
      // riding along: sit in the back seat of a friend's mount
      const off = SEAT2[driver.ride] || [0, 0, -0.6];
      const rot = driver.rot || 0;
      m.x = driver.sx + Math.sin(rot) * off[2];
      m.z = driver.sz + Math.cos(rot) * off[2];
      m.rot = rot;
      m.moving = false;
    } else {
      m.moving = len > 0.1;
      if (m.moving) {
        if (len > 1) { x /= len; z /= len; }
        m.x += x * speed * dt;
        m.z += z * speed * dt;
        m.rot = Math.atan2(x, z);
        m.walked += Math.hypot(x, z) * speed * dt;
      }
    }
    // Stay inside the world and out of buildings.
    const d = Math.hypot(m.x, m.z);
    if (d > WORLD_RADIUS) { m.x *= WORLD_RADIUS / d; m.z *= WORLD_RADIUS / d; }
    const fd = Math.hypot(m.x - FOUNTAIN.x, m.z - FOUNTAIN.z);
    // flying mounts float right over the fountain
    if (fd < FOUNTAIN.r && !mount?.fly && !driver && !m.sit) { m.x = FOUNTAIN.x + ((m.x - FOUNTAIN.x) / fd) * FOUNTAIN.r; m.z = FOUNTAIN.z + ((m.z - FOUNTAIN.z) / fd) * FOUNTAIN.r; }
    let closest = null;
    for (const b of buildings) {
      if (b.state === 'future' || driver || m.sit) continue;
      const dx = m.x - b.x;
      const dz = m.z - b.z;
      const dist = Math.hypot(dx, dz);
      // The stage's front is walk-on; its back wall and everything else are solid.
      const solid = b.id !== 'event-stage' || dx * Math.sin(b.rot) + dz * Math.cos(b.rot) < -0.2;
      if (dist < b.r && solid) { m.x = b.x + (dx / dist) * b.r; m.z = b.z + (dz / dist) * b.r; }
      if (dist < b.r + 2.6 && (!closest || dist < closest.dist)) closest = { b, dist };
    }
    const nearId = closest?.b.id || null;
    if (nearId !== near.current) { near.current = nearId; onNear(closest?.b || null); }
    // a place to sit nearby?
    let seat = null;
    if (!m.sit && !riding && !driver) {
      let best = 1.2;
      for (const st of seats.current) { const d2 = Math.hypot(m.x - st.x, m.z - st.z); if (d2 < best) { best = d2; seat = st; } }
    }
    if ((seat?.id || null) !== nearSeat.current) { nearSeat.current = seat?.id || null; onSeatNear(seat); }

    const up = onStage(m.x, m.z, stage);
    m.y = (m.y || 0) + ((up ? STAGE_HEIGHT : 0) - (m.y || 0)) * Math.min(1, dt * 12);
    if (up !== wasOnStage.current) { wasOnStage.current = up; onStageChange(up); }
    if (player.current) {
      player.current.position.set(m.x, m.y + (m.sit ? m.sit.h - 0.04 : 0), m.z);
      player.current.rotation.y = m.rot;
    }
    v.set(m.x + Math.sin(yaw.current) * CAM_BACK, CAM_HEIGHT, m.z + Math.cos(yaw.current) * CAM_BACK);
    m.camYaw = yaw.current;
    camera.position.lerp(v, 0.12);
    camera.lookAt(m.x, 1, m.z);
    // The sun follows the player so shadows stay sharp across the big map.
    if (sun.current) {
      sun.current.position.set(m.x + 15, 25, m.z + 10);
      sunTarget.position.set(m.x, 0, m.z);
      sunTarget.updateMatrixWorld();
    }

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
      <color attach="background" args={[holiday?.sky || '#8fd3ff']} />
      <fog attach="fog" args={[holiday?.fog || '#8fd3ff', holiday?.fogClose ? 25 : 55, holiday?.fogClose ? 80 : 120]} />
      <hemisphereLight args={['#ffffff', '#5a8a3a', 0.9]} />
      <directionalLight ref={sun} target={sunTarget} position={[15, 25, 10]} intensity={1.4} castShadow shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} />
      <primitive object={sunTarget} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[WORLD_RADIUS + 20, 64]} />
        <meshStandardMaterial color="#6cc24a" />
      </mesh>
      <DecadeGround />
      <HolidayLayer holiday={holiday} me={me} hunt={hunt} found={huntFound} />
      {/* ring roads */}
      {ROADS.map((road) => (
        <mesh key={road.r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
          <ringGeometry args={[road.r - road.width / 2, road.r + road.width / 2, 96]} />
          <meshStandardMaterial color="#d9c9a0" />
        </mesh>
      ))}
      {/* 4 straight paths from the plaza to the edge */}
      {[0, Math.PI / 2].map((a) => (
        <mesh key={a} rotation={[-Math.PI / 2, 0, a]} position={[0, 0.012, 0]} receiveShadow>
          <planeGeometry args={[PATH_WIDTH, WORLD_RADIUS * 2]} />
          <meshStandardMaterial color="#d9c9a0" />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <circleGeometry args={[PLAZA.r, 40]} />
        <meshStandardMaterial color="#e9d9b0" />
      </mesh>
      {/* plaza fountain */}
      <mesh position={[0, 0.4, 0]} castShadow><cylinderGeometry args={[1.6, 1.8, 0.8, 16]} /><meshStandardMaterial color="#d8d2e8" /></mesh>
      <mesh position={[0, 0.82, 0]}><cylinderGeometry args={[1.35, 1.35, 0.05, 16]} /><meshStandardMaterial color="#4fb8ff" emissive="#123a66" /></mesh>
      {PLAZA_BENCHES.map((b) => <group key={b.id} position={[b.x, 0, b.z]} rotation={[0, b.rot, 0]} scale={1.15}><LawnPiece id="bench" /></group>)}
      <PhotoCam shotRef={shotRef} me={me} />
      {buildings.map((b) => <Building key={b.id} spot={b} mine={b.owner?.id === kidId} mailFlag={b.owner?.id === kidId && mailFlag} />)}
      <group ref={player}>
        <Mount id={seatedWith ? null : riding} trick={myTrick} moving={me}>
          <group position={[0, seatedWith ? MOUNT_LIFT[seatedWith] || 0.6 : 0, 0]}>
            <Character look={look} outfit={outfit} bounce={riding || seatedWith ? 0 : 1} emote={myEmote} pose={myPose} movingRef={me} />
            {gear.toy && <HeldToy id={gear.toy} use={myUse} />}
          </group>
        </Mount>
        {champId === kidId && <ChampCrown />}
      </group>
      {gear.pet && <FollowPet id={gear.pet} target={me} trick={myPTrick} onTap={onPetTap} lv={myPetLook?.lv || 1} acc={myPetLook?.acc} />}
      <Others others={others} stage={stage} champId={champId} me={me} kidId={kidId} />
      <FXLayer fxRef={fxRef} />
      <StageFX spot={stage} party={partyOn} />
    </>
  );
}

function OtherKid({ data, stage, crowned, others, me, kidId }) {
  const g = useRef();
  const gear = data.gear || {};
  const moving = useRef(false);
  useFrame(() => {
    if (!g.current) return;
    // a kid riding along sits on their driver's back seat
    const driver = data.seat ? (data.seat === kidId ? me.current : others.current[data.seat]) : null;
    if (driver) {
      const off = SEAT2[driver.ride || ''] || [0, 0, -0.6];
      const rot = driver.rot || 0;
      data.sx = (driver.sx ?? driver.x) + Math.sin(rot) * off[2];
      data.sz = (driver.sz ?? driver.z) + Math.cos(rot) * off[2];
      data.rot = rot;
    }
    moving.current = Math.hypot(data.x - data.sx, data.z - data.sz) > 0.05;
    g.current.position.set(data.sx, (onStage(data.sx, data.sz, stage) ? STAGE_HEIGHT : 0) + (data.pose ? (data.ph || 0) - 0.04 : 0), data.sz);
    g.current.rotation.y = data.rot || 0;
  });
  const seatLift = data.seat ? MOUNT_LIFT[(data.seat === kidId ? me.current : others.current[data.seat])?.ride] || 0.6 : 0;
  const ride = data.ride && gear.mount === data.ride ? data.ride : null;
  return (
    <>
      <group ref={g}>
        <Mount id={ride} trick={data.trick || 0} moving={moving}>
          <group position={[0, seatLift, 0]}>
            <Character look={data.look} outfit={data.outfit} emote={data.emote} pose={data.pose || 0} bounce={0} />
            {gear.toy && <HeldToy id={gear.toy} use={data.use || 0} />}
          </group>
        </Mount>
        {crowned && <ChampCrown />}
      </group>
      {gear.pet && petById(gear.pet) && <FollowPet id={gear.pet} target={data} trick={data.ptrick || 0} lv={data.petLook?.lv || 1} acc={data.petLook?.acc} />}
    </>
  );
}

// Floats over last week's Most Aura champion.
function ChampCrown() {
  const g = useRef();
  useFrame(() => {
    if (!g.current) return;
    const t = Date.now() / 1000;
    g.current.position.y = 2.25 + Math.sin(t * 2) * 0.08;
    g.current.rotation.y = t;
  });
  return (
    <group ref={g}>
      <mesh><cylinderGeometry args={[0.22, 0.18, 0.18, 6, 1, true]} /><meshStandardMaterial color="#ffcc33" emissive="#aa7700" metalness={0.6} roughness={0.3} side={2} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[Math.sin(i) * 0.4, Math.cos(i * 2) * 0.15, Math.cos(i) * 0.4]}><octahedronGeometry args={[0.05]} /><meshBasicMaterial color="#fff6b0" /></mesh>
      ))}
    </group>
  );
}

function Others({ others, stage, champId, me, kidId }) {
  const [, force] = useState(0);
  useEffect(() => { const t = setInterval(() => force((n) => n + 1), 500); return () => clearInterval(t); }, []);
  return Object.entries(others.current).filter(([, o]) => o.look).map(([id, o]) => <OtherKid key={id} data={o} stage={stage} crowned={id === champId} others={others} me={me} kidId={kidId} />);
}

function promptTitle(spot, kidId) {
  if (spot.kind === 'box') return 'Suggestion Box';
  if (spot.kind === 'bus') return 'Bus Stop';
  if (spot.kind === 'tele') return `${spot.name} Teleporter`;
  if (spot.kind === 'game') return spot.game.name;
  if (spot.kind === 'shop') return spot.shop.name;
  return spot.owner.id === kidId ? 'Your house' : `${spot.owner.nickname}'s house`;
}

function promptText(spot) {
  if (spot.kind === 'box') return 'Send game ideas and feedback · Tap Enter';
  if (spot.kind === 'bus') return 'Ride to any decade · Tap Enter';
  if (spot.kind === 'tele') return spot.rest > 0 ? `Recharging… ${spot.rest}s` : 'Zap across the map · Tap Enter';
  if (spot.state === 'construction') return 'Under construction. Coming soon!';
  if (spot.game?.link) return `${spot.game.era} · Tap Play to open it`;
  if (spot.kind === 'game') return `${spot.game.era}${spot.state === 'test' ? ' · In test' : ''}`;
  if (spot.shop?.id === 'event-stage') return 'Hop up on the stage and dance!';
  if (spot.kind === 'shop') return spot.state === 'open' ? `${spot.shop.sells} · Tap Enter` : `${spot.shop.sells} · Opening soon!`;
  if (spot.owner.id === spot.me) return spot.mail ? "You've got mail! Tap Enter to go home" : 'Tap Enter to go home';
  if (spot.owner.hidden) return 'Hidden player';
  if (spot.owner.doorLocked) return 'Door locked';
  if (spot.owner.house?.keepOut?.includes(spot.me)) return "Can't visit right now";
  return 'Tap Enter to visit';
}

const COACH_STEPS = [
  { id: 'walk', text: 'Drag the circle to walk around!' },
  { id: 'emote', text: 'Tap the smiley to do an emote.' },
  { id: 'chat', text: 'Tap the speech bubble to say something.' },
  { id: 'play', text: 'Walk up to a building and press Play!' },
];

export default function World({ kid, household, config, onPlay, onEnterShop, onEnterHouse, onEditCharacter, onSwitchPlayer, onWhere }) {
  const input = useRef({ x: 0, y: 0 });
  const camYaw = useRef(lastSpot?.kidId === kid.id ? lastSpot.camYaw || 0 : 0);
  const drag = useRef(null);
  const me = useRef({ ...(lastSpot?.kidId === kid.id ? lastSpot : SPAWN), walked: 0, moving: false, dirty: true, emote: 0, chat: 0 });
  useEffect(() => () => { lastSpot = { kidId: kid.id, x: me.current.x, z: me.current.z, rot: me.current.rot, camYaw: camYaw.current }; }, [kid.id]);
  const others = useRef({});
  const labelEls = useRef({});
  const presence = useRef({ update: () => {}, leave: () => {} });
  const looks = useRef({});
  const [near, setNear] = useState(null);
  const [sheet, setSheet] = useState(null); // 'emote' | 'chat' | 'menu' | {player}
  const [myEmote, setMyEmote] = useState(0);
  const [myChat, setMyChat] = useState('');
  const [mySticker, setMySticker] = useState(0);
  const [seatNear, setSeatNear] = useState(null);
  const [myPose, setMyPose] = useState(0);
  const seatsRef = useRef([]);
  const shotRef = useRef(null);
  const [booth, setBooth] = useState(false);
  const stickerT = useRef(null);
  const [otherIds, setOtherIds] = useState([]);
  const [coach, setCoach] = useState(() => load(`bra.coach.${kid.id}`, 0));
  const [muted, setMute] = useState(isMuted());
  const [toast, setToast] = useState('');
  // teleporter: { pad, where, start } while charging
  const [tele, setTele] = useState(null);
  const [teleRest, setTeleRest] = useState(0);
  const teleKey = `bra.tele.${kid.id}`;
  if (import.meta.env.DEV) window.__world = { me };
  const [teleNow, setTeleNow] = useState(0);
  const startTele = (pad, where) => {
    if (seat) { setSheet(null); setToast('Hop off first!'); setTimeout(() => setToast(''), 2000); return; }
    setSheet(null);
    sfx.tap();
    const now = Date.now();
    setTeleNow(now);
    setTele({ pad, where, start: now });
  };
  // cooldown: ticks down once a second (saved, so leaving and coming back doesn't reset it)
  useEffect(() => {
    const tick = () => {
      const left = Math.ceil((load(teleKey, 0) + TELE_COOLDOWN * 1000 - Date.now()) / 1000);
      setTeleRest((r) => (Math.max(0, left) === r ? r : Math.max(0, left)));
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [teleKey]);
  // charging: walk off the pad and it fizzles; wait it out and ZAP
  useEffect(() => {
    if (!tele) return undefined;
    const t = setInterval(() => {
      const m = me.current;
      const now = Date.now();
      setTeleNow(now);
      if (!m || Math.hypot(m.x - tele.pad.x, m.z - tele.pad.z) > 2.6) {
        setTele(null); setToast('Teleport fizzled. Stay on the pad!'); setTimeout(() => setToast(''), 2200);
        return;
      }
      if (now - tele.start >= TELE_CHARGE * 1000) {
        Object.assign(m, teleDrop(tele.pad, tele.where), { dirty: true });
        save(teleKey, now);
        setTeleRest(TELE_COOLDOWN);
        setTele(null);
        sfx.win();
        setToast(tele.where === 'spawn' ? 'ZAP! Back to the fountain.' : `ZAP! Welcome to the ${oppositePad(tele.pad).name} side!`);
        setTimeout(() => setToast(''), 2400);
      }
    }, 100);
    return () => clearInterval(t);
  }, [tele, teleKey]);
  const [onStageNow, setOnStageNow] = useState(false);
  // Pets, toys, and mounts
  const gear = useMemo(() => cleanGear(kid.gear, kid.inventory), [kid.gear, kid.inventory]);
  const fxRef = useRef([]);
  const [riding, setRiding] = useState('');
  const [myTrick, setMyTrick] = useState(0);
  const [myUse, setMyUse] = useState(0);
  const [myPTrick, setMyPTrick] = useState(0);
  // pet XP: a local copy so quick pats and walks don't trip over each other
  const petXpRef = useRef(kid.petXp || {});
  const [petXp, setPetXp] = useState(kid.petXp || {});
  useEffect(() => {
    const remote = kid.petXp || {};
    const merged = { ...petXpRef.current };
    for (const [id, e] of Object.entries(remote)) if (!merged[id] || (e.xp || 0) >= (merged[id].xp || 0)) merged[id] = e;
    petXpRef.current = merged; setPetXp(merged);
  }, [kid.petXp]);
  const myPetLook = gear.pet ? { lv: petLevel(petXp[gear.pet]?.xp), acc: petXp[gear.pet]?.acc || null } : null;
  const petName = gear.pet ? kid.petNames?.[gear.pet] || petById(gear.pet)?.name : '';
  const givePet = async (kind) => {
    if (!gear.pet) return;
    const r = await givePetXp(household, kid, gear.pet, kind, petXpRef.current);
    if (!r.gained) return;
    petXpRef.current = r.map; setPetXp(r.map);
    if (r.levelUp) { sfx.win(); setToast(`🎉 ${petName} reached level ${r.levelUp.lv}! New trick: ${r.levelUp.trick?.emoji} ${r.levelUp.trick?.name}`); setTimeout(() => setToast(''), 3500); }
  };
  const petTrick = (type) => { setMyPTrick((n) => { const next = (Math.floor(n / 16) + 1) * 16 + type; push({ ptrick: next }); return next; }); sfx.hop?.() || sfx.point(); };
  // walking your pet: a little XP every few steps (capped each day)
  const walked = useRef({ x: null, z: null, d: 0 });
  useEffect(() => {
    if (!gear.pet) return undefined;
    const t = setInterval(() => {
      const m = me.current; const w = walked.current;
      if (w.x != null && !m.sit) w.d += Math.min(5, Math.hypot(m.x - w.x, m.z - w.z));
      w.x = m.x; w.z = m.z;
      if (w.d >= WALK_STEP) { w.d -= WALK_STEP; givePet('walk'); }
    }, 1000);
    return () => clearInterval(t);
  }, [gear.pet]); // eslint-disable-line react-hooks/exhaustive-deps
  const [seat, setSeat] = useState(''); // the friend whose mount I'm riding on
  const [rider, setRider] = useState(''); // the friend riding on my mount
  const [askFor, setAskFor] = useState(''); // I asked this driver for a ride
  const [asks, setAsks] = useState([]); // friends asking to ride with me
  const declined = useRef(new Set());
  // Holiday theme + hunt
  const holiday = activeHoliday(config.holiday || 'auto');
  const evCount = useMemo(() => { const l = eventList(config); return l.now.length + l.past.length; }, [config]);
  const hKey = holiday ? huntKey(holiday) : null;
  const hunt = useMemo(() => (hKey ? huntSpots(hKey) : []), [hKey]);
  const [localFound, setLocalFound] = useState([]);
  const huntFound = useMemo(() => [...new Set([...(kid.hunts?.[hKey] || []), ...localFound])], [kid.hunts, hKey, localFound]);
  const huntLive = useRef({});
  huntLive.current = { hunt, huntFound, holiday };
  const huntLeft = useMemo(() => hunt.filter((s) => !huntFound.includes(s.id)), [hunt, huntFound]);
  const freezeOpen = ['open', 'test'].includes(buildingState(gameById('freeze-dance'), { isBeta: kid.beta }));
  const [champId, setChampId] = useState(null);
  const [now, setNow] = useState(Date.now());
  const party = config.party?.endsAt > now ? config.party : null;
  const partyBlock = kidPartyBlock(config, kid, dayKey(new Date(now)), now);
  const [starting, setStarting] = useState(false);
  const startParty = async () => {
    setStarting(true);
    try {
      await startKidParty(kid);
      sfx.win();
    } catch (e) {
      setToast(authMessage(e));
      setTimeout(() => setToast(''), 3000);
    } finally {
      setStarting(false);
    }
  };

  // Last week's Most Aura champion wears the crown.
  useEffect(() => { boardTop('aura', 'lastWeek', 1).then((r) => setChampId(r[0]?.id || null)).catch(() => {}); }, []);

  // Music plays while you're on the stage.
  useEffect(() => {
    if (onStageNow) startBeat(); else stopBeat();
    return () => stopBeat();
  }, [onStageNow]);

  // Dance-party countdown, and the reward after dancing on stage long enough.
  // One steady timer reads the latest values from refs, so data refreshes
  // don't restart it.
  const stageSeconds = useRef(0);
  const claimed = useRef(new Set());
  const live = useRef({});
  live.current = { party, onStageNow, kid };
  useEffect(() => {
    const t = setInterval(() => {
      setNow(Date.now());
      const { party: p, onStageNow: up, kid: k } = live.current;
      if (!p || !up || claimed.current.has(p.id)) { stageSeconds.current = 0; return; }
      stageSeconds.current += 1;
      if (stageSeconds.current >= PARTY_DANCE_SECONDS) {
        claimed.current.add(p.id);
        claimPartyReward(k).then((r) => {
          if (r?.tickets) {
            sfx.win();
            setToast(`+${r.tickets} tickets! Party Animal!`);
            setTimeout(() => setToast(''), 3500);
          }
        }).catch(() => {});
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // Starter quests: celebrate any that finished since this kid last saw the
  // world (game and shop quests finish on other screens).
  const doneKey = (kid.quests || []).join(',');
  useEffect(() => {
    const seenKey = `bra.questsSeen.${kid.id}`;
    const seen = load(seenKey, null);
    const done = questsDone(kid);
    save(seenKey, done);
    if (!seen) return; // First visit on this device: nothing to celebrate yet.
    const fresh = done.filter((id) => !seen.includes(id)).map(questById);
    if (!fresh.length) return;
    const tickets = fresh.reduce((n, q) => n + q.tickets, 0);
    const finished = allQuestsDone(kid);
    sfx.win();
    setToast(finished
      ? `All quests done! New Kid trophy! +${tickets + QUEST_BONUS} tickets`
      : `Quest done: ${fresh.map((q) => q.name).join(', ')}! +${tickets} tickets`);
    const t = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kid.id, doneKey]);
  const quest = (id) => claimQuest(kid, id).catch(() => {});
  const questCount = questsDone(kid).length;

  const phrases = useMemo(() => allowedPhrases(config.quickChat, config.slang), [config]);
  const [players, setPlayers] = useState([]);
  useEffect(() => watchPlayers(setPlayers), []);
  // Keep friends' looks and outfits live as they change them.
  useEffect(() => {
    for (const p of players) {
      looks.current[p.id] = p;
      if (others.current[p.id]) Object.assign(others.current[p.id], { look: p.character, outfit: p.outfit, name: p.nickname, gear: p.gear, petLook: p.petLook });
    }
  }, [players]);
  const hidden = useMemo(() => new Set(kid.hidden || []), [kid.hidden]);
  const mailFlag = unreadMail(kid);
  const buildings = useMemo(() => [
    ...shopSpots().map((s) => ({ ...s, state: s.shop.status })),
    ...gameSpots().map((g) => {
      const st = g.game ? buildingState(g.game, { isBeta: kid.beta }) : 'none';
      return { ...g, state: st === 'none' ? 'future' : st };
    }),
    { id: 'suggestion-box', kind: 'box', ...SUGGESTION_SPOT, rot: -0.5, r: 0.9, state: 'open' },
    BUS_SPOT,
    ...TELEPORTERS,
    // Hidden players' houses show as plain default houses.
    ...houseSpots(players).map((h) => (hidden.has(h.owner.id) ? { ...h, owner: { id: h.owner.id, nickname: 'Neighbor', hidden: true } } : h)),
  ], [kid.beta, players, hidden]);
  // places to sit: the plaza, and chairs, benches and swings in yards
  seatsRef.current = useMemo(() => [
    ...plazaSeats(),
    ...buildings.filter((b) => b.kind === 'house' && b.owner?.house && !b.owner.hidden)
      .flatMap((b) => yardSeats(b, fullHouse(b.owner.house).lawn, (id) => LAWN_SEATS[id], lawnCenter, b.owner.id)),
  ], [buildings]);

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
      if (id === kid.id || hidden.has(id) || s.room || now - s.t > STALE_MS) continue;
      const prev = others.current[id];
      next[id] = { ...s, sx: prev?.sx ?? s.x, sz: prev?.sz ?? s.z, look: looks.current[id]?.character, outfit: looks.current[id]?.outfit, name: looks.current[id]?.nickname, gear: looks.current[id]?.gear, petLook: looks.current[id]?.petLook };
      // a friend used their toy: play the effect where they are
      const toy = looks.current[id]?.gear?.toy;
      if (prev && toy && (s.use || 0) > (prev.use || 0)) addFX(fxRef, toy, s);
      if (!looks.current[id]) {
        looks.current[id] = {};
        getPlayer(id).then((p) => {
          if (!p) return;
          looks.current[id] = p;
          if (others.current[id]) Object.assign(others.current[id], { look: p.character, outfit: p.outfit, name: p.nickname, gear: p.gear, petLook: p.petLook });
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
    quest('hi');
    if (live.current.onStageNow) quest('stage');
    setTimeout(() => { setMyEmote(0); me.current.emote = 0; me.current.dirty = true; }, 3000);
  };
  // ---- pets, toys, mounts ----
  const push = (fields) => { Object.assign(me.current, fields); me.current.dirty = true; };
  const toggleRide = () => {
    if (riding) { setRiding(''); setRider(''); push({ ride: '', rider: '' }); sfx.tap(); return; }
    if (!gear.mount) return;
    setRiding(gear.mount); push({ ride: gear.mount }); sfx.hop?.() || sfx.win();
  };
  const doTrick = () => { setMyTrick((n) => { push({ trick: n + 1 }); return n + 1; }); sfx.win(); };
  const useToy = () => {
    if (!gear.toy) return;
    setMyUse((n) => { push({ use: n + 1 }); return n + 1; });
    addFX(fxRef, gear.toy, me.current);
    const t = toyById(gear.toy);
    (t?.kind === 'big' ? sfx.win : sfx.point)();
  };
  const petTap = () => { petTrick(1); givePet('pat'); };
  const askRide = (id) => { setAskFor(id); push({ ask: id }); askAt.current = Date.now(); sfx.tap(); };
  const answerAsk = (id, yes) => {
    setAsks((a) => a.filter((x) => x !== id));
    if (yes) { setRider(id); push({ rider: id }); riderAt.current = Date.now(); sfx.win(); } else declined.current.add(id);
  };
  const hopOff = () => { setSeat(''); push({ seat: '' }); sfx.tap(); };
  const dropOff = () => { setRider(''); push({ rider: '' }); sfx.tap(); };
  const askAt = useRef(0);
  const riderAt = useRef(0);
  const [rideCandidate, setRideCandidate] = useState(null);
  const rideLive = useRef({});
  rideLive.current = { riding, seat, rider, askFor, gear };
  // Ride-together handshake, checked twice a second from everyone's presence.
  useEffect(() => {
    const t = setInterval(() => {
      const { riding: r, seat: st, rider: rd, askFor: af } = rideLive.current;
      const all = others.current;
      const m = me.current;
      // people asking me (only while I'm on a 2-seat mount with an empty seat)
      const twoSeat = r && mountById(r)?.seats > 1;
      const asking = twoSeat && !rd ? Object.entries(all).filter(([id, o]) => o.ask === kid.id && !declined.current.has(id)).map(([id]) => id) : [];
      setAsks((prev) => (prev.join() === asking.join() ? prev : asking));
      // my ask got a yes (or timed out)
      if (af) {
        const d = all[af];
        if (d?.rider === kid.id) { setSeat(af); setAskFor(''); push({ seat: af, ask: '' }); sfx.win(); }
        else if (!d || Date.now() - askAt.current > 12000) { setAskFor(''); push({ ask: '' }); setToast(`${looks.current[af]?.nickname || 'They'} didn't say yes this time.`); setTimeout(() => setToast(''), 2500); }
      }
      // I'm riding along: stop if the driver dropped me off or hopped off
      if (st) {
        const d = all[st];
        if (!d || d.rider !== kid.id || !d.ride) { setSeat(''); push({ seat: '' }); setToast('Dropped off!'); setTimeout(() => setToast(''), 2000); }
      }
      // my rider hopped off
      if (rd && Date.now() - riderAt.current > 5000 && all[rd]?.seat !== kid.id) { setRider(''); push({ rider: '' }); }
      // can I ask someone nearby for a ride?
      let cand = null;
      if (!r && !st && !af) {
        for (const [id, o] of Object.entries(all)) {
          if (o.ride && mountById(o.ride)?.seats > 1 && !o.rider && Math.hypot(o.sx - m.x, o.sz - m.z) < 3.2) { cand = id; break; }
        }
      }
      setRideCandidate((p) => (p === cand ? p : cand));
    }, 500);
    return () => clearInterval(t);
  }, [kid.id]);
  // Tell Who's online which decade I'm in.
  useEffect(() => {
    const t = setInterval(() => onWhere?.(decadeAt(me.current.x, me.current.z)), 2000);
    return () => clearInterval(t);
  }, [onWhere]);
  const flashT = useRef(null);
  const flash = (msg) => { setToast(msg); clearTimeout(flashT.current); flashT.current = setTimeout(() => setToast(''), 2500); };
  // Holiday hunt: walk up to a hidden thing to find it. Fireworks on some holidays.
  useEffect(() => {
    const t = setInterval(() => {
      const { hunt: spots, huntFound: got, holiday: h } = huntLive.current;
      if (!h) return;
      const m = me.current;
      const spot = spots.find((p) => !got.includes(p.id) && Math.hypot(p.x - m.x, p.z - m.z) < 1.8);
      if (spot) {
        setLocalFound((f) => [...f, spot.id]);
        sfx.win();
        const n = got.length + 1;
        setToast(n >= HUNT_COUNT ? `You found all ${HUNT_COUNT} ${h.find.name}! +${HUNT_REWARD} tickets and a trophy!` : `Found ${n} of ${HUNT_COUNT} ${h.find.name}!`);
        setTimeout(() => setToast(''), 3000);
        findHoliday(household, kid, spot.id).catch(() => {});
      }
      if (h.fireworks && Math.random() < 0.25) addFX(fxRef, 'fireworks', { x: (Math.random() - 0.5) * 24, z: (Math.random() - 0.5) * 24 - 6 });
    }, 500);
    return () => clearInterval(t);
    // reads live values from refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kid.id, household]);
  // Your mount was put away in the Garage: hop off.
  useEffect(() => { if (riding && gear.mount !== riding) { setRiding(''); push({ ride: '', rider: '' }); } }, [gear.mount, riding]);
  const doSticker = (i) => {
    sfx.tap();
    setSheet(null);
    setMySticker(i + 1);
    push({ sticker: i + 1 });
    quest('hi');
    clearTimeout(stickerT.current);
    stickerT.current = setTimeout(() => { setMySticker(0); push({ sticker: 0 }); }, STICKER_MS);
  };
  const sit = () => {
    const st = seatNear;
    if (!st) return;
    const taken = Object.values(others.current).some((o) => o.pose && Math.hypot(o.x - st.x, o.z - st.z) < 0.35);
    if (taken) { setToast('Someone is sitting there!'); setTimeout(() => setToast(''), 1800); return; }
    sfx.tap();
    const pose = st.swing ? 2 : 1;
    me.current.sit = st;
    Object.assign(me.current, { x: st.x, z: st.z, rot: st.rot, pose, ph: st.h, dirty: true });
    setMyPose(pose);
  };
  const stand = () => { Object.assign(me.current, { sit: null, pose: 0, ph: 0, dirty: true }); setMyPose(0); };
  const doChat = (text) => {
    sfx.tap();
    setSheet(null);
    setMyChat(text);
    me.current.chat = config.quickChat.indexOf(text) + 1;
    me.current.dirty = true;
    advanceCoach('chat');
    quest('hi');
    setTimeout(() => { setMyChat(''); me.current.chat = 0; me.current.dirty = true; }, BUBBLE_MS);
  };
  const hidePlayer = async (id) => {
    // Hidden players also can't come into your house.
    const house = fullHouse(kid.house);
    await updateKid(household, kid.id, { hidden: [...(kid.hidden || []), id], house: { ...house, keepOut: [...new Set([...(house.keepOut || []), id])] } });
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

  const canPlay = near?.kind === 'game' && (near.state === 'open' || near.state === 'test');
  const houseOpen = near?.kind === 'house' && !hidden.has(near.owner.id)
    && (near.owner.id === kid.id || (!near.owner.doorLocked && !near.owner.house?.keepOut?.includes(kid.id)));
  const canEnter = (near?.kind === 'shop' && near.state === 'open' && near.shop.id !== 'event-stage') || houseOpen || near?.kind === 'box' || near?.kind === 'bus' || (near?.kind === 'tele' && !teleRest && !tele);
  const coachStep = COACH_STEPS[coach];

  return (
    <div
      style={{ position: 'fixed', inset: 0, touchAction: 'none' }}
      // Drag anywhere on the world (not on buttons) to turn the camera.
      onPointerDown={(e) => { if (e.target.tagName === 'CANVAS') drag.current = { id: e.pointerId, x: e.clientX }; }}
      onPointerMove={(e) => {
        if (drag.current?.id !== e.pointerId) return;
        camYaw.current -= ((e.clientX - drag.current.x) / window.innerWidth) * Math.PI * 1.5;
        drag.current.x = e.clientX;
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <Canvas shadows camera={{ fov: 45, position: [me.current.x, 11, me.current.z + 10] }} dpr={[1, 1.75]}>
        <Scene look={kid.character} outfit={kid.outfit} input={input} me={me} others={others} buildings={buildings}
          onNear={setNear} mailFlag={mailFlag} presence={presence} labelEls={labelEls} myEmote={myEmote} kidId={kid.id} camYaw={camYaw}
          onStageChange={setOnStageNow} partyOn={!!party} champId={champId}
          holiday={holiday} hunt={hunt} huntFound={huntFound}
          gear={gear} riding={riding} myTrick={myTrick} myUse={myUse} myPTrick={myPTrick} onPetTap={petTap} fxRef={fxRef}
          seatedWith={seat ? others.current[seat]?.ride || 'tandem' : null}
          seats={seatsRef} onSeatNear={setSeatNear} onStand={() => setMyPose(0)} myPose={myPose} shotRef={shotRef} myPetLook={myPetLook} />
      </Canvas>

      {/* Name tags and chat bubbles */}
      <div className="hud" style={{ pointerEvents: 'none' }}>
        <div ref={(el) => { labelEls.current.me = el; }} style={{ position: 'absolute', left: 0, top: 0 }}>
          {myChat && <div className="pill" style={{ background: '#fff', color: '#1b0b3a' }}>{myChat}</div>}
          {myEmote > 0 && !myChat && <div className="pill small" style={{ fontSize: 15 }}>{EMOTE_EMOJI[myEmote - 1]} {EMOTES[myEmote - 1]}!</div>}
          {mySticker > 0 && <div className="sticker-pop">{STICKERS[mySticker - 1]}</div>}
        </div>
        {otherIds.map((id) => {
          const o = others.current[id];
          const chat = o?.chat ? config.quickChat[o.chat - 1] : '';
          return (
            <div key={id} ref={(el) => { labelEls.current[id] = el; }} style={{ position: 'absolute', left: 0, top: 0, textAlign: 'center' }}>
              {chat && <div className="pill" style={{ background: '#fff', color: '#1b0b3a', marginBottom: 4 }}>{chat}</div>}
              {!chat && o?.emote > 0 && <div className="pill small" style={{ fontSize: 15, marginBottom: 4 }}>{EMOTE_EMOJI[o.emote - 1]} {EMOTES[o.emote - 1]}!</div>}
              {o?.sticker > 0 && STICKERS[o.sticker - 1] && <div className="sticker-pop">{STICKERS[o.sticker - 1]}</div>}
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
          <span className="pill">Tickets {(kid.tickets ?? 0).toLocaleString('en-US')}</span>
          <span className="pill">Aura Lv {auraLevel(kid.lifetimeTickets || 0)}</span>
          {holiday && (
            <button className="pill" style={{ boxShadow: 'none', color: '#fff', minHeight: 40 }} aria-label={`${holiday.name} hunt`}
              onClick={() => { setToast(huntFound.length >= HUNT_COUNT ? `You found all the ${holiday.find.name}! Happy ${holiday.name}!` : `${holiday.emoji} Find ${HUNT_COUNT} ${holiday.find.name} hidden around the world! Look for the glowing beams, or the gold stars on your map.`); setTimeout(() => setToast(''), 3500); }}>
              {holiday.emoji} {Math.min(huntFound.length, HUNT_COUNT)}/{HUNT_COUNT}
            </button>
          )}
          <WhoOnline kid={kid} household={household} players={players} hidden={hidden} others={others} onPlay={onPlay} onToast={flash}
            onGoTo={(x, z) => { if (seat) return; Object.assign(me.current, { x: x + 1.6, z: z + 1.6, dirty: true }); }} />
          <button className="pill" style={{ boxShadow: 'none', color: '#fff', minHeight: 40 }} onClick={() => setSheet('menu')} aria-label="Menu"><span className="icon-label"><UiIcon name="menu" size={20} />Menu</span></button>
          {evCount > 0 && (
            <button className="pill ev-pill" onClick={() => setSheet(sheet === 'events' ? null : 'events')} aria-label="Events">🏆 Events</button>
          )}
          {questCount < STARTER_QUESTS.length && (
            <button className="pill quest-pill" onClick={() => setSheet(sheet === 'quests' ? null : 'quests')} aria-label="Starter quests">
              <span className="icon-label"><UiIcon name="quest" size={20} />Quests {questCount}/{STARTER_QUESTS.length}</span>
            </button>
          )}
        </div>
        <Minimap buildings={buildings} me={me} others={others} kidId={kid.id} partyAt={party ? 'event-stage' : null} hunt={huntLeft} />
        <div className="cam-buttons">
          <button className="round secondary" aria-label="Turn camera left" onPointerDown={(e) => e.stopPropagation()} onClick={() => { camYaw.current += Math.PI / 4; }}><UiIcon name="turnLeft" /></button>
          <button className="round secondary" aria-label="Turn camera right" onPointerDown={(e) => e.stopPropagation()} onClick={() => { camYaw.current -= Math.PI / 4; }}><UiIcon name="turnRight" /></button>
        </div>

        {coachStep && (
          <div className="coach" role="status">
            <b>Coach Nug:</b> {coachStep.text}
          </div>
        )}
        {toast && <div className="toast">{toast}</div>}
        {asks[0] && (
          <div className="ride-ask" role="alertdialog">
            <b>{looks.current[asks[0]]?.nickname || 'A friend'}</b> wants to ride with you!
            <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
              <button className="small" onClick={() => answerAsk(asks[0], true)}>Yes, hop on!</button>
              <button className="small secondary" onClick={() => answerAsk(asks[0], false)}>Not now</button>
            </div>
          </div>
        )}
        {rideCandidate && !asks[0] && (
          <button className="ride-ask" onClick={() => askRide(rideCandidate)}>Ask {looks.current[rideCandidate]?.nickname || 'them'} for a ride</button>
        )}
        {askFor && <div className="ride-ask">Waiting for {looks.current[askFor]?.nickname || 'them'} to say yes…</div>}
        {rider && <button className="ride-ask" onClick={dropOff}>{looks.current[rider]?.nickname || 'Your friend'} is riding with you · Drop off</button>}
        {party && (
          <div className="party-banner" role="status">
            {party.by ? `${party.by}'s dance party` : 'Dance party'} at the Event Stage! {Math.max(0, Math.ceil((party.endsAt - now) / 60000))} min left
          </div>
        )}
        {onStageNow && !sheet && (
          <div className="dance-bar">
            {EMOTES.map((e, i) => <button key={e} className="pink small icon-label" onClick={() => doEmote(i)}><span className="emote-emoji">{EMOTE_EMOJI[i]}</span>{e}</button>)}
            {!party && partyBlock?.why !== 'off' && (
              <button className="small icon-label" disabled={!!partyBlock || starting} onClick={startParty}>
                <UiIcon name="dance" size={22} />{partyBlock ? partyBlock.text : 'Start a party (10 min)'}
              </button>
            )}
            {freezeOpen && <button className="small icon-label" onClick={() => { sfx.win(); onPlay('freeze-dance'); }}><PlaceIcon id="freeze-dance" size={26} />Play Freeze Dance</button>}
          </div>
        )}

        {near && !sheet && !onStageNow && (
          <div className="prompt">
            <div className="title icon-label" style={{ justifyContent: 'center' }}>
              {near.kind !== 'house' && <PlaceIcon id={near.kind === 'tele' ? 'teleporter' : near.id} size={34} />}
              {promptTitle(near, kid.id)}
            </div>
            <div className="small">{promptText({ ...near, me: kid.id, mail: mailFlag, rest: teleRest })}</div>
          </div>
        )}

        <Joystick input={input} />
        <div className="actions">
          <div className="row gear-buttons">
            {gear.toy && !seat && <button className="round gear-btn" aria-label={`Use ${toyById(gear.toy)?.name}`} onClick={useToy}>USE</button>}
            {riding && <button className="round gear-btn" aria-label="Do a trick" onClick={doTrick}>TRICK</button>}
            {gear.mount && !seat && <button className={`round gear-btn${riding ? ' on' : ''}`} aria-label={riding ? 'Hop off' : 'Ride'} onClick={toggleRide}>{riding ? 'OFF' : 'RIDE'}</button>}
            {seat && <button className="round gear-btn on" aria-label="Hop off" onClick={hopOff}>OFF</button>}
            {myPose > 0 && <button className="round gear-btn on" aria-label="Stand up" onClick={stand}>UP</button>}
            {!myPose && seatNear && !riding && !seat && <button className="round gear-btn" aria-label="Sit down" onClick={sit}>SIT</button>}
            {near?.kind === 'house' && near.owner && !hidden.has(near.owner.id) && (
              <button className="round gear-btn yard-btn" aria-label="Yard statue" onClick={() => setSheet(sheet === 'statue' ? null : 'statue')}>🗿</button>
            )}
            {near?.kind === 'house' && near.owner?.id === kid.id && (
              <button className="round gear-btn yard-btn" aria-label="Decorate my yard" onClick={() => onEnterShop('yard')}>🌳</button>
            )}
          </div>
          <div className="row">
            <button className="round secondary" aria-label="Emote" onClick={() => setSheet(sheet === 'emote' ? null : 'emote')}><UiIcon name="emote" /></button>
            <button className="round secondary" aria-label="Quick chat" onClick={() => setSheet(sheet === 'chat' ? null : 'chat')}><UiIcon name="chat" /></button>
            <button className="round secondary emoji-round" aria-label="Stickers" onClick={() => setSheet(sheet === 'sticker' ? null : 'sticker')}>🎉</button>
            {gear.pet && <button className="round secondary emoji-round" aria-label="My pet" onClick={() => setSheet(sheet === 'pet' ? null : 'pet')}>🐾</button>}
            <button className="round secondary emoji-round" aria-label="Take a group photo" onClick={() => { setSheet(null); setBooth(true); }}>📸</button>
          </div>
          <button className="play-btn" disabled={!canPlay && !canEnter}
            onClick={() => {
              sfx.win();
              if (near.kind === 'box') { setSheet('suggest'); return; }
              if (near.kind === 'bus') { setSheet('bus'); return; }
              if (near.kind === 'tele') { setSheet('tele'); return; }
              if (near.game?.link) { window.open(near.game.link, '_blank', 'noopener'); return; }
              if (houseOpen) { onEnterHouse(near.owner.id); return; }
              if (canEnter) { onEnterShop(near.shop.id); return; }
              advanceCoach('play');
              onPlay(near.game.id);
            }}>
            <span className="icon-label" style={{ flexDirection: 'column', gap: 2 }}><UiIcon name={canEnter ? 'enter' : 'play'} size={30} />{canEnter ? 'Enter' : 'Play'}</span>
          </button>
        </div>

        {sheet === 'emote' && (
          <div className="sheet emote-sheet" style={{ bottom: 190 }}>
            {EMOTES.map((e, i) => <button key={e} className="chip emote-chip" onClick={() => doEmote(i)}><span className="emote-emoji">{EMOTE_EMOJI[i]}</span>{e}</button>)}
          </div>
        )}
        {sheet === 'sticker' && (
          <div className="sheet sticker-sheet" style={{ bottom: 190 }}>
            {STICKERS.map((st, i) => <button key={st} className="sticker-btn" aria-label={`Sticker ${st}`} onClick={() => doSticker(i)}>{st}</button>)}
          </div>
        )}
        {sheet === 'chat' && (
          <div className="sheet" style={{ bottom: 190 }}>
            {phrases.map((p) => <button key={p} className="chip" onClick={() => doChat(p)}>{p}</button>)}
          </div>
        )}
        {sheet === 'quests' && (
          <div className="sheet quest-sheet" style={{ top: 70, bottom: 'auto' }}>
            <div className="title" style={{ width: '100%', textAlign: 'center' }}>Starter quests</div>
            {STARTER_QUESTS.map((q) => {
              const done = (kid.quests || []).includes(q.id);
              return (
                <div key={q.id} className={`quest-row${done ? ' done' : ''}`}>
                  <span className="check">{done && <UiIcon name="check" size={18} stroke={3.4} />}</span>
                  <span className="what"><b>{q.name}</b><span className="small">{q.how}</span></span>
                  <span className="reward">+{q.tickets}</span>
                </div>
              );
            })}
            <div className="small" style={{ width: '100%', textAlign: 'center' }}>Finish them all for the New Kid trophy and +{QUEST_BONUS} bonus tickets!</div>
            <button className="chip icon-label" onClick={() => setSheet(null)}><UiIcon name="close" size={22} />Close</button>
          </div>
        )}
        {sheet === 'events' && <EventsSheet kid={kid} config={config} onClose={() => setSheet(null)} />}
        {sheet === 'pet' && gear.pet && (
          <PetSheet kid={kid} petId={gear.pet} petXp={petXp} onGive={givePet} onTrick={petTrick} onClose={() => setSheet(null)}
            onAcc={async (acc) => { const map = await setPetAccessory(household, kid, gear.pet, acc, petXpRef.current).catch(() => null); if (map) { petXpRef.current = map; setPetXp(map); sfx.tap(); } }} />
        )}
        {booth && (
          <PhotoBooth shotRef={shotRef} kid={kid} household={household}
            who={() => Object.values(others.current).filter((o) => o.name && Math.hypot(o.x - me.current.x, o.z - me.current.z) < 9).map((o) => o.name)}
            onClose={() => setBooth(false)} />
        )}
        {sheet === 'statue' && near?.kind === 'house' && near.owner && (
          <StatueSheet kid={kid} owner={players.find((p) => p.id === near.owner.id) || near.owner} onClose={() => setSheet(null)} />
        )}
        {sheet === 'menu' && (
          <div className="sheet" style={{ top: 70, bottom: 'auto' }}>
            <button className="chip icon-label" onClick={() => { setSheet(null); onEditCharacter(); }}><UiIcon name="look" size={22} />Change my look</button>
            <button className="chip icon-label" onClick={() => { setMuted(!muted); setMute(!muted); }}><UiIcon name={muted ? 'sound' : 'mute'} size={22} />{muted ? 'Sound on' : 'Mute'}</button>
            <button className="chip icon-label" onClick={() => setSheet('suggest')}><span style={{ fontSize: 20 }}>💡</span>Suggestion Box</button>
            <button className="chip icon-label" onClick={() => setSheet('mail')}><span style={{ fontSize: 20 }}>📬</span>Mailbox{mailFlag ? ` (${mailFlag} new)` : ''}</button>
            <button className="chip icon-label" onClick={() => { setSheet(null); onSwitchPlayer(); }}><UiIcon name="switchPlayer" size={22} />Switch player</button>
            <button className="chip icon-label" onClick={() => setSheet(null)}><UiIcon name="close" size={22} />Close</button>
          </div>
        )}
        {sheet === 'bus' && (
          <div className="sheet bus-sheet" style={{ bottom: 190 }}>
            <b style={{ width: '100%' }}>Where to? 🚌</b>
            {decadeSlices().map((d) => (
              <button key={d.id} className="chip" style={{ borderColor: d.color, boxShadow: `inset 0 -4px 0 ${d.color}` }}
                onClick={() => {
                  if (seat) return;
                  const drop = busDrop(d.id);
                  Object.assign(me.current, drop, { dirty: true });
                  setSheet(null);
                  sfx.win();
                  setToast(`Welcome to the ${d.name}!`);
                  setTimeout(() => setToast(''), 2200);
                }}>{d.name}</button>
            ))}
          </div>
        )}
        {sheet === 'tele' && near?.kind === 'tele' && (
          <div className="sheet bus-sheet" style={{ bottom: 190 }}>
            <b style={{ width: '100%' }}>Where to? 🌀</b>
            <button className="chip" onClick={() => startTele(near, 'other')}>↔️ Other side ({oppositePad(near).name})</button>
            <button className="chip" onClick={() => startTele(near, 'spawn')}>⛲ Back to spawn</button>
            <button className="chip" onClick={() => setSheet(null)}>Not now</button>
          </div>
        )}
        {tele && (
          <div className="tele-charge">
            <div className="tele-swirl" />
            <div className="tele-count">🌀 {Math.max(1, Math.ceil(TELE_CHARGE - (teleNow - tele.start) / 1000))}</div>
            <div className="tele-note">Stay on the pad!</div>
          </div>
        )}
        {sheet === 'suggest' && <SuggestionBox kid={kid} onClose={() => setSheet(null)} />}
        {sheet === 'mail' && <Mailbox kid={kid} household={household} onClose={() => setSheet(null)} />}
        {sheet?.player && (
          <div className="sheet" style={{ top: 70, bottom: 'auto' }}>
            <div style={{ width: '100%', textAlign: 'center' }} className="title">{looks.current[sheet.player]?.nickname || 'Friend'}</div>
            <button className="chip icon-label" onClick={() => hidePlayer(sheet.player)}><UiIcon name="hide" size={22} />Hide on my screen</button>
            <button className="chip icon-label" onClick={() => report(sheet.player)}><UiIcon name="report" size={22} />Tell a grown-up</button>
            <button className="chip icon-label" onClick={() => setSheet(null)}><UiIcon name="close" size={22} />Close</button>
          </div>
        )}
      </div>
    </div>
  );
}
