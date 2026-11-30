import { useState } from 'react';
import { updateKid } from '../lib/api.js';
import { hashPin } from '../lib/pin.jsx';
import PicturePin from './PicturePin.jsx';
import { sfx } from '../lib/sound.js';

export default function WhoIsPlaying({ kids, household, onPick }) {
  const [picked, setPicked] = useState(null);
  const [mode, setMode] = useState(null); // 'check' | 'offer' | 'set'
  const [error, setError] = useState('');

  const choose = (kid) => {
    sfx.tap();
    setPicked(kid);
    setError('');
    if (kid.pinHash) setMode('check');
    else if (!kid.pinOffered) setMode('offer');
    else onPick(kid.id);
  };

  if (picked && mode === 'check') {
    return (
      <PicturePin
        title={`Hi ${picked.nickname}! Tap your 3 pictures`}
        error={error}
        onBack={() => setPicked(null)}
        onDone={async (seq) => {
          if ((await hashPin(picked.id, seq)) === picked.pinHash) onPick(picked.id);
          else setError('Not quite. Try again!');
        }}
      />
    );
  }
  if (picked && mode === 'set') {
    return (
      <PicturePin
        title="Pick 3 secret pictures"
        onBack={() => setMode('offer')}
        onDone={async (seq) => {
          await updateKid(household, picked.id, { pinHash: await hashPin(picked.id, seq), pinOffered: true });
          onPick(picked.id);
        }}
      />
    );
  }
  if (picked && mode === 'offer') {
    return (
      <div className="screen">
        <h2>Want a secret picture PIN?</h2>
        <p className="muted" style={{ maxWidth: 420 }}>It stops brothers and sisters from playing as you or spending your tickets.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button onClick={() => setMode('set')}>Set my PIN</button>
          <button className="ghost" onClick={async () => { await updateKid(household, picked.id, { pinOffered: true }); onPick(picked.id); }}>Skip</button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <h2>Who's playing?</h2>
      <div className="bubble-grid">
        {kids.map((k) => (
          <button key={k.id} className="kid-bubble" onClick={() => choose(k)}>
            <span className="kid-dot" style={{ background: k.character?.color || '#e0a043' }} />
            {k.nickname}
          </button>
        ))}
      </div>
      {kids.length === 0 && <p className="muted">No players yet. Ask your grown-up to add you.</p>}
    </div>
  );
}
