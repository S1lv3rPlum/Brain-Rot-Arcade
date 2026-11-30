import { useEffect, useState } from 'react';
import { createPairingCode } from '../lib/api.js';

// Kid device shows a code; a parent types it on their own phone at /parent.
export default function Pairing() {
  const [code, setCode] = useState(null);
  const [error, setError] = useState('');
  const [round, setRound] = useState(0);

  useEffect(() => {
    let stop = () => {};
    let cancelled = false;
    setCode(null);
    setError('');
    createPairingCode(() => {})
      .then((r) => { if (cancelled) r.stop(); else { stop = r.stop; setCode(r.code); } })
      .catch((e) => setError(e.message));
    return () => { cancelled = true; stop(); };
  }, [round]);

  return (
    <div className="screen">
      <h2>Ask a grown-up!</h2>
      <p className="muted" style={{ maxWidth: 420 }}>
        Your grown-up opens the parent page on their phone and types this code.
      </p>
      <div className="code" aria-live="polite">{code || '····'}</div>
      {error && <p className="error">{error}</p>}
      <p className="muted small">Codes last 10 minutes.</p>
      <button className="secondary small" onClick={() => setRound((r) => r + 1)}>New code</button>
    </div>
  );
}
