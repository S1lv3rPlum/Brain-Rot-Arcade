// Your pet, inside the 3D games. It uses the pet you have out (kid.gear.pet)
// with its level and accessory. Tap it for a trick.
//   <FollowerPet kid get={() => ({ x, y, z, yaw })} /> trots behind you
//   <RiderPet kid /> sits still (put it in a kart), hopping now and then
//   <WanderPet kid radius /> wanders around a spot
import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import Pet from './Pet.jsx';
import { petById, petLevel } from '../config/stuff.js';
import { sfx } from '../lib/sound.js';

export function myPet(kid) {
  const id = kid?.gear?.pet;
  if (!id || !petById(id)) return null;
  const e = kid.petXp?.[id];
  return { id, lv: petLevel(e?.xp), acc: e?.acc || null };
}

function useTrick() {
  const [trick, setTrick] = useState(0);
  const tap = (e) => { e.stopPropagation(); sfx.tap(); setTrick((n) => (Math.floor(n / 16) + 1) * 16 + 1 + Math.floor(Math.random() * 3)); };
  return [trick, tap];
}

export function FollowerPet({ kid, get, back = 1.4, side = 0.9, scale = 1.4, speed = 1 }) {
  const pet = myPet(kid);
  const g = useRef(); const pos = useRef(null); const moving = useRef(false);
  const [trick, tap] = useTrick();
  useFrame((_, dt) => {
    const t = get?.();
    if (!t || !g.current) return;
    const rot = t.yaw || 0;
    const want = { x: t.x - Math.sin(rot) * back + Math.cos(rot) * side, z: t.z - Math.cos(rot) * back - Math.sin(rot) * side };
    if (!pos.current) pos.current = { ...want, rot };
    const p = pos.current;
    const dx = want.x - p.x; const dz = want.z - p.z; const d = Math.hypot(dx, dz);
    moving.current = d > 0.15;
    if (d > 14) Object.assign(p, want);
    else if (moving.current) {
      const step = Math.min(d, (2.5 + d * 3.5) * speed * dt);
      p.x += (dx / d) * step; p.z += (dz / d) * step; p.rot = Math.atan2(dx, dz);
    }
    g.current.position.set(p.x, Math.max(0, (t.ground ?? 0)), p.z);
    g.current.rotation.y = p.rot;
  });
  if (!pet) return null;
  return <group ref={g} onClick={tap}><Pet id={pet.id} lv={pet.lv} acc={pet.acc} trick={trick} moving={moving} scale={scale} /></group>;
}

export function RiderPet({ kid, scale = 1.2, ...props }) {
  const pet = myPet(kid);
  const [trick, tap] = useTrick();
  const [hop, setHop] = useState(0);
  const next = useRef(4);
  useFrame((_, dt) => { next.current -= dt; if (next.current <= 0) { next.current = 5 + Math.random() * 6; setHop((n) => n + 1); } });
  if (!pet) return null;
  return <group {...props} onClick={tap}><Pet id={pet.id} lv={pet.lv} acc={pet.acc} trick={trick + hop * 16} scale={scale} /></group>;
}

export function WanderPet({ kid, radius = 3, center = [0, 0], scale = 1.4, y = 0 }) {
  const pet = myPet(kid);
  const g = useRef(); const moving = useRef(false);
  const st = useRef({ x: center[0] + 1, z: center[1] + 1, tx: center[0], tz: center[1], wait: 1, rot: 0 });
  const [trick, tap] = useTrick();
  useFrame((_, dt) => {
    const p = st.current;
    const dx = p.tx - p.x; const dz = p.tz - p.z; const d = Math.hypot(dx, dz);
    moving.current = d > 0.1;
    if (moving.current) { p.x += (dx / d) * Math.min(d, 1.3 * dt); p.z += (dz / d) * Math.min(d, 1.3 * dt); p.rot = Math.atan2(dx, dz); }
    else if ((p.wait -= dt) <= 0) {
      p.wait = 1.5 + Math.random() * 3;
      const a = Math.random() * Math.PI * 2; const r = Math.sqrt(Math.random()) * radius;
      p.tx = center[0] + Math.sin(a) * r; p.tz = center[1] + Math.cos(a) * r;
    }
    if (g.current) { g.current.position.set(p.x, y, p.z); g.current.rotation.y = p.rot; }
  });
  if (!pet) return null;
  return <group ref={g} onClick={tap}><Pet id={pet.id} lv={pet.lv} acc={pet.acc} trick={trick} moving={moving} scale={scale} /></group>;
}
