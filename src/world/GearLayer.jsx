// World pieces for pets and toys: a pet that trots after its kid, and the
// layer that plays toy effects (yours and everyone else's).
import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import Pet from './Pet.jsx';
import { ToyFX, fxLife } from './Toy.jsx';
import { toyById } from '../config/stuff.js';

// target: a ref-like object with x/z/rot (or sx/sz for other kids).
export function FollowPet({ id, target, trick = 0, onTap, lv = 1, acc = null }) {
  const g = useRef();
  const pos = useRef(null);
  const moving = useRef(false);
  useFrame((_, dt) => {
    const t = target.current || target;
    const tx = t.sx ?? t.x;
    const tz = t.sz ?? t.z;
    if (tx == null || !g.current) return;
    const rot = t.rot || 0;
    // trot to a spot just behind and beside the kid
    const want = { x: tx - Math.sin(rot) * 1.3 + Math.cos(rot) * 0.8, z: tz - Math.cos(rot) * 1.3 - Math.sin(rot) * 0.8 };
    if (!pos.current) pos.current = { ...want, rot };
    const p = pos.current;
    const dx = want.x - p.x;
    const dz = want.z - p.z;
    const d = Math.hypot(dx, dz);
    moving.current = d > 0.15;
    if (d > 12) Object.assign(p, want); // too far behind: catch up
    else if (moving.current) {
      const step = Math.min(d, (2 + d * 3) * dt);
      p.x += (dx / d) * step;
      p.z += (dz / d) * step;
      p.rot = Math.atan2(dx, dz);
    }
    g.current.position.set(p.x, t.y || 0, p.z);
    g.current.rotation.y = p.rot;
  });
  return (
    <group ref={g} onClick={onTap ? (e) => { e.stopPropagation(); onTap(); } : undefined}>
      <Pet id={id} trick={trick} moving={moving} lv={lv} acc={acc} />
    </group>
  );
}

// fxRef.current: list of { toy, x, z, rot, seed, age }. Ages here; removes when done.
export function FXLayer({ fxRef }) {
  const [, force] = useState(0);
  const count = useRef(0);
  useFrame((_, dt) => {
    const list = fxRef.current;
    for (const f of list) f.age += dt;
    const keep = list.filter((f) => f.age < fxLife(toyById(f.toy)?.fx));
    if (keep.length !== list.length || list.length !== count.current) {
      fxRef.current = keep;
      count.current = keep.length;
      force((n) => n + 1);
    }
  });
  return fxRef.current.map((f) => <ToyFX key={f.seed} fx={f} />);
}

// Add an effect (caps how many play at once so phones stay smooth).
export function addFX(fxRef, toyId, at) {
  const toy = toyById(toyId);
  if (!toy || toy.kind === 'hold' && !['notes', 'sparks'].includes(toy.fx)) return;
  fxRef.current = [...fxRef.current.slice(-7), { toy: toyId, x: at.x, z: at.z, rot: at.rot || 0, seed: Math.random() + Date.now() % 1000, age: 0 }];
}

// Keeps a value in a ref without re-rendering (for useFrame readers).
export function useLive(value) {
  const r = useRef(value);
  useEffect(() => { r.current = value; }, [value]);
  return r;
}
