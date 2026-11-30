import { DEMO } from '../lib/firebase.js';
import { unlockAudio } from '../lib/sound.js';

export default function Splash({ onStart }) {
  return (
    <div className="screen">
      <h1 style={{ color: 'var(--nugget)', textShadow: '0 6px 0 #ff5c8a' }}>Brain Rot<br />Arcade</h1>
      <button
        className="play-btn"
        style={{ width: 'auto', height: 'auto', padding: '18px 44px', fontSize: 34 }}
        onClick={() => { unlockAudio(); onStart(); }}
      >
        Tap to start
      </button>
      {DEMO && <p className="muted small">Demo mode: saved on this device only</p>}
    </div>
  );
}
