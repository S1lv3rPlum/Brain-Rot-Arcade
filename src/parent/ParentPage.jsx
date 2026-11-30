import { useEffect, useState } from 'react';
import {
  watchSession, sendParentLink, finishParentLink, submitParentRequest, getMyRequest,
  approvePairing, refreshClaims, parentSignOut, watchKids, addKid,
} from '../lib/api.js';
import { checkNickname } from '../lib/slang.js';
import { DEFAULT_SLANG } from '../config/catalog.js';
import { DEMO } from '../lib/firebase.js';

const STORED = ['Your email', "Your kids' nicknames", 'Characters and outfits', 'Tickets and scores', "When they're online", 'Reports and hide lists'];
const NEVER = ['Real names', 'Photos', 'Locations', 'Birthdays', 'Voice recordings'];
const RULES = [
  'Invite-only: only families the admin approves can join.',
  'No typing to each other. Kids talk with preset phrases and emotes.',
  'Only the admin can remove a player. Kids can hide a player on their own screen.',
  'The arcade closes at set hours.',
];

function Welcome() {
  return (
    <div className="panel">
      <h2>Brain Rot Arcade</h2>
      <p>A private 3D hangout where kids walk around as goofy characters, play mini-games, and earn tickets for outfits.</p>
      <h3>House rules</h3>
      <ul>{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: '1 1 200px' }}>
          <h3>What we store</h3>
          <ul>{STORED.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
        <div style={{ flex: '1 1 200px' }}>
          <h3>Never stored</h3>
          <ul>{NEVER.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}

function SignIn() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  if (sent) return <div className="panel"><h3>Check your email</h3><p>Tap the sign-in link we sent to {email}. Open it on this phone.</p></div>;
  return (
    <form className="panel" onSubmit={async (e) => {
      e.preventDefault();
      if (!/^\S+@\S+\.\S+$/.test(email)) { setError('Enter a valid email'); return; }
      try { await sendParentLink(email); setSent(true); } catch (err) { setError(err.message); }
    }}>
      <h3>Parent sign-in</h3>
      <label htmlFor="email">Your email</label>
      <input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(''); }} placeholder="name@example.com" />
      {error && <p className="error">{error}</p>}
      <p><button type="submit">Send sign-in link</button></p>
    </form>
  );
}

function RequestForm({ session, onSent }) {
  const [names, setNames] = useState(['']);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  return (
    <form className="panel" onSubmit={async (e) => {
      e.preventDefault();
      const kids = names.map((n) => n.trim()).filter(Boolean);
      if (!kids.length) { setError('Add at least one nickname'); return; }
      const bad = kids.map((n) => checkNickname(n, DEFAULT_SLANG)).find(Boolean);
      if (bad) { setError(bad); return; }
      if (!agreed) { setError('Please agree to the house rules first'); return; }
      try { await submitParentRequest(session, kids); onSent(); } catch (err) { setError(err.message); }
    }}>
      <h3>Join request</h3>
      <p className="muted">Signed in as {session.email}. Add a nickname for each of your kids (no real names).</p>
      {names.map((n, i) => (
        <div key={i}>
          <label htmlFor={`kid${i}`}>Kid {i + 1} nickname</label>
          <input id={`kid${i}`} type="text" value={n} maxLength={12} placeholder="Nugget Ninja"
            onChange={(e) => { const c = [...names]; c[i] = e.target.value; setNames(c); setError(''); }} />
        </div>
      ))}
      {names.length < 6 && <p><button type="button" className="secondary small" onClick={() => setNames([...names, ''])}>Add another kid</button></p>}
      <label className="row" style={{ gap: 10 }}>
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ width: 24, height: 24 }} />
        I agree to the house rules and what's stored above.
      </label>
      {error && <p className="error">{error}</p>}
      <p><button type="submit">Send request</button></p>
    </form>
  );
}

function AddKid({ count }) {
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  if (count >= 6) return null;
  return (
    <form onSubmit={async (e) => {
      e.preventDefault();
      const bad = checkNickname(name, DEFAULT_SLANG);
      if (bad) { setMsg(bad); return; }
      try { await addKid(name.trim()); setName(''); setMsg('Added!'); } catch (err) { setMsg(err.message); }
    }}>
      <label htmlFor="newkid">Add a kid (nickname, no real names)</label>
      <div className="row">
        <input id="newkid" type="text" maxLength={12} value={name} placeholder="Nugget Ninja"
          onChange={(e) => { setName(e.target.value); setMsg(''); }} style={{ flex: '1 1 160px' }} />
        <button className="small" type="submit">Add</button>
      </div>
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}

function PairDevice({ household }) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [kids, setKids] = useState([]);
  useEffect(() => watchKids(household, setKids), [household]);
  return (
    <>
      <form className="panel" onSubmit={async (e) => {
        e.preventDefault();
        setMsg('');
        try { await approvePairing(code); setMsg('Device added! Your kid can start playing.'); setCode(''); } catch (err) { setMsg(err.message); }
      }}>
        <h3>Add a device</h3>
        <p className="muted">Open the arcade on your kid's phone or tablet and type the 4-digit code it shows.</p>
        <label htmlFor="code">Code</label>
        <input id="code" type="text" inputMode="numeric" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="1234" />
        <p><button type="submit" disabled={code.length !== 4}>Add device</button></p>
        {msg && <p role="status">{msg}</p>}
      </form>
      <div className="panel">
        <h3>Your kids</h3>
        {kids.length === 0 && <p className="muted">No kids added yet.</p>}
        <ul>{kids.map((k) => <li key={k.id}>{k.nickname} · {k.tickets ?? 0} tickets</li>)}</ul>
        <AddKid count={kids.length} />
      </div>
    </>
  );
}

export default function ParentPage() {
  const [session, setSession] = useState(undefined);
  const [request, setRequest] = useState(undefined);
  const [error, setError] = useState('');

  useEffect(() => { finishParentLink().catch((e) => setError(e.message)); }, []);
  useEffect(() => watchSession(setSession), []);
  useEffect(() => {
    if (session?.email && !session.isParent) getMyRequest(session.uid).then(setRequest).catch(() => setRequest(null));
  }, [session]);

  const signedInParent = session && (session.email || DEMO);

  return (
    <div className="parent-screen">
      <Welcome />
      {error && <div className="panel error">{error}</div>}
      {session === undefined && <div className="panel">Loading…</div>}
      {session !== undefined && !signedInParent && <SignIn />}
      {signedInParent && session.isParent && <PairDevice household={session.household} />}
      {signedInParent && !session.isParent && request === null && <RequestForm session={session} onSent={() => getMyRequest(session.uid).then(setRequest)} />}
      {signedInParent && !session.isParent && request?.status === 'pending' && (
        <div className="panel">
          <h3>Request sent</h3>
          <p>The admin will review it soon. Check back here after you hear it's approved.</p>
          <button className="secondary small" onClick={() => refreshClaims()}>Check again</button>
        </div>
      )}
      {signedInParent && !session.isParent && request?.status === 'approved' && (
        <div className="panel">
          <h3>You're approved!</h3>
          <button onClick={() => refreshClaims()}>Continue</button>
        </div>
      )}
      {signedInParent && !DEMO && <p style={{ textAlign: 'center' }}><button className="ghost small" onClick={parentSignOut}>Sign out</button></p>}
    </div>
  );
}
