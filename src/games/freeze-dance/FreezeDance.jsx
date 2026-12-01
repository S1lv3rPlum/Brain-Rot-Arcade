import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import Character from '../../world/Character.jsx';
import { startBeat, stopBeat, sfx } from '../../lib/sound.js';
import { GRACE_MS } from './engine.js';

// Everyone stands on a stage. Hold the button while the music plays; let go
// the moment it stops.
export default function FreezeDanceView({ state, room, me, players, send }) {
  const [holding, setHolding] = useState(false);
  const holdingRef = useRef(false);
  const out = state.out || {};
  const amOut = !!out[me] || !state.in.includes(me);

  useEffect(() => {
    if (state.phase === 'music') startBeat(); else stopBeat();
    if (state.phase === 'freeze') sfx.bonk();
  }, [state.phase, state.round]);
  useEffect(() => () => stopBeat(), []);

  const setDancing = (on) => {
    if (holdingRef.current === on) return;
    holdingRef.current = on;
    setHolding(on);
    send({ dancing: on });
  };
  // Stop dancing when you're out or the game ends.
  useEffect(() => {
    if ((amOut || state.phase === 'done') && holdingRef.current) setDancing(false);
  });

  const dancers = state.in.map((id) => players.find((p) => p.id === id) || { id, name: 'Friend' });
  const isDancing = (id) => (id === me ? holding : room.inputs?.[id]?.game === state.game && !!room.inputs?.[id]?.dancing);
  const label = { music: 'DANCE!', freeze: 'FREEZE!', done: 'Done!' }[state.phase];

  return (
    <div style={{ width: 'min(720px, 100%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <h1 style={{ color: state.phase === 'music' ? 'var(--mint)' : 'var(--gum)' }} role="status">{label}</h1>
      <p className="muted small">Round {state.round}. Hold while the music plays. Let go fast when it stops ({GRACE_MS / 1000} second to freeze)!</p>
      <div style={{ width: '100%', height: 240, borderRadius: 18, overflow: 'hidden' }}>
        <Canvas camera={{ position: [0, 1.7, 6], fov: 40 }}>
          <color attach="background" args={[state.phase === 'music' ? '#2c1460' : '#14082e']} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[2, 6, 5]} intensity={1.2} />
          <mesh position={[0, -0.25, 0]}><cylinderGeometry args={[5, 5.2, 0.5, 32]} /><meshStandardMaterial color="#b07cff" /></mesh>
          {dancers.map((p, i) => {
            const x = (i - (dancers.length - 1) / 2) * 1.6;
            const gone = !!out[p.id];
            return (
              <group key={p.id} position={[x, 0, 0]} scale={gone ? 0.75 : 1}>
                <Character look={p.look || { body: 'nugget', color: p.color || '#e0a043', face: 'googly' }} outfit={p.outfit || {}}
                  emote={!gone && isDancing(p.id) ? 2 : gone ? 6 : 0} />
              </group>
            );
          })}
        </Canvas>
      </div>
      <div className="row" style={{ justifyContent: 'center' }}>
        {dancers.map((p) => (
          <span key={p.id} className="pill small" style={{ opacity: out[p.id] ? 0.5 : 1 }}>
            {p.name}{out[p.id] ? ' · out' : ''}{state.winners?.includes(p.id) ? ' 👑' : ''}
          </span>
        ))}
      </div>
      {!amOut && state.phase !== 'done' && (
        <button className="pink" style={{ width: 'min(360px, 100%)', minHeight: 110, fontSize: 30, touchAction: 'none' }}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDancing(true); }}
          onPointerUp={() => setDancing(false)} onPointerCancel={() => setDancing(false)} onPointerLeave={() => setDancing(false)}>
          {holding ? 'Dancing!' : 'Hold to dance'}
        </button>
      )}
      {amOut && state.phase !== 'done' && <p className="title" style={{ fontSize: 22 }}>You're out! Cheer them on.</p>}
    </div>
  );
}
