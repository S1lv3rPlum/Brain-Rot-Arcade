import { useState } from 'react';
import { PIN_PICTURES } from '../lib/pin.jsx';
import { sfx } from '../lib/sound.js';

export default function PicturePin({ title, error, onDone, onBack }) {
  const [seq, setSeq] = useState([]);
  const tap = (id) => {
    sfx.tap();
    const next = [...seq, id];
    if (next.length === 3) { setSeq([]); onDone(next); } else setSeq(next);
  };
  return (
    <div className="screen">
      <h2>{title}</h2>
      <div className="row" style={{ justifyContent: 'center' }} aria-label={`${seq.length} of 3 picked`}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 22, height: 22, borderRadius: 11, background: i < seq.length ? 'var(--nugget)' : 'rgba(255,255,255,.2)' }} />
        ))}
      </div>
      <div className="grid" style={{ maxWidth: 420, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {PIN_PICTURES.map((p) => (
          <button key={p.id} className="secondary" style={{ minHeight: 96, fontSize: 18 }} onClick={() => tap(p.id)}>
            <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">{p.draw}</svg>
            <div>{p.name}</div>
          </button>
        ))}
      </div>
      {error && <p className="error">{error}</p>}
      <button className="ghost small" onClick={onBack}>Back</button>
    </div>
  );
}
