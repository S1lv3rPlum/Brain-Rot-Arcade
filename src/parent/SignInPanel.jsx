import { useState } from 'react';
import { sendParentLink, signInWithGoogle, authMessage } from '../lib/api.js';

// Grown-up sign-in: Google in one tap, or an emailed link as a backup.
export default function SignInPanel({ title, returnPath }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const google = async () => {
    setError('');
    setBusy(true);
    try { await signInWithGoogle(); } catch (e) { setError(authMessage(e)); } finally { setBusy(false); }
  };

  const sendLink = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError('Enter a valid email'); return; }
    setBusy(true);
    try { await sendParentLink(email.trim(), returnPath); setSent(true); } catch (err) { setError(authMessage(err)); } finally { setBusy(false); }
  };

  return (
    <div className="panel">
      <h3>{title}</h3>
      <p><button type="button" onClick={google} disabled={busy} style={{ width: '100%' }}>Sign in with Google</button></p>
      <p className="muted small" style={{ textAlign: 'center' }}>or get a sign-in link by email</p>
      {sent ? (
        <div role="status">
          <p><b>Check your email.</b> We sent a sign-in link to {email}. Open it on this phone.</p>
          <p className="muted small">Not there after a minute? Check your spam folder. It comes from noreply@brain-rot-59f0f.firebaseapp.com.</p>
          <button type="button" className="ghost small" onClick={() => setSent(false)}>Use a different email</button>
        </div>
      ) : (
        <form onSubmit={sendLink}>
          <label htmlFor="signin-email">Your email</label>
          <input id="signin-email" type="email" value={email} placeholder="name@example.com"
            onChange={(e) => { setEmail(e.target.value); setError(''); }} />
          <p><button type="submit" className="secondary" disabled={busy}>Email me a link</button></p>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
