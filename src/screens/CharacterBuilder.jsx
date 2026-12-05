import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import Character from '../world/Character.jsx';
import { BODIES, FACES, SAUCES, STARTER_HATS, DEFAULT_CHARACTER } from '../config/catalog.js';
import { updateKid, claimQuest } from '../lib/api.js';
import { sfx } from '../lib/sound.js';

const COLORS = ['#e0a043', '#b98a55', '#ff6fa8', '#9fe08a', '#e8b874', '#7aa7ff', '#b07cff', '#ff5c5c', '#3cf0b4', '#ffffff', '#333344', '#ffcc33'];

function Choices({ items, value, onPick }) {
  return (
    <div className="row">
      {items.map((it) => (
        <button key={it.id} className={`chip ${value === it.id ? 'on' : ''}`} aria-pressed={value === it.id} onClick={() => { sfx.tap(); onPick(it.id); }}>
          {it.name}
        </button>
      ))}
    </div>
  );
}

export default function CharacterBuilder({ kid, household, onDone }) {
  const [look, setLook] = useState({ ...DEFAULT_CHARACTER, ...(kid.character || {}) });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setLook((l) => ({ ...l, [k]: v }));

  const finish = async () => {
    setSaving(true);
    try {
      await updateKid(household, kid.id, { character: { ...look, done: true } });
      claimQuest(kid, 'look').catch(() => {});
      sfx.win();
      onDone();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="builder">
      <div className="stage">
        <Canvas camera={{ position: [0, 1.4, 3.6], fov: 40 }} shadows>
          <color attach="background" args={['#2c1460']} />
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 5, 4]} intensity={1.4} castShadow />
          <Character look={look} spin position={[0, -0.6, 0]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} receiveShadow>
            <circleGeometry args={[1.4, 32]} />
            <meshStandardMaterial color="#3d1f7a" />
          </mesh>
        </Canvas>
      </div>
      <div className="controls">
        <h2>Build your character, {kid.nickname}!</h2>
        <h3>Body</h3>
        <Choices items={BODIES} value={look.body} onPick={(b) => setLook((l) => ({ ...l, body: b, color: BODIES.find((x) => x.id === b).color }))} />
        <h3>Face</h3>
        <Choices items={FACES} value={look.face} onPick={set('face')} />
        <h3>Color</h3>
        <div className="row">
          {COLORS.map((c) => (
            <button key={c} className={`swatch ${look.color === c ? 'on' : ''}`} style={{ background: c }} aria-label={`Color ${c}`} onClick={() => set('color')(c)} />
          ))}
        </div>
        {look.body === 'nugget' && (<><h3>Sauce</h3><Choices items={SAUCES} value={look.sauce} onPick={set('sauce')} /></>)}
        <h3>Hat</h3>
        <Choices items={STARTER_HATS} value={look.hat} onPick={set('hat')} />
        <div style={{ marginTop: 24 }}>
          <button onClick={finish} disabled={saving} style={{ width: '100%' }}>{saving ? 'Saving…' : 'Looks good!'}</button>
        </div>
      </div>
    </div>
  );
}
