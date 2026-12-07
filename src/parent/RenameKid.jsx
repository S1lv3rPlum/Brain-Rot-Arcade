// A small "Rename" button that turns into a name box. Used on the parent
// page (your own kids) and the admin page (anyone, with a household).
import { useState } from 'react';
import { renameKid, authMessage } from '../lib/api.js';
import { checkNickname } from '../lib/slang.js';
import { DEFAULT_SLANG } from '../config/catalog.js';

export default function RenameKid({ kid, household, onDone, slang = DEFAULT_SLANG }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(kid.nickname || '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  if (!open) return <button type="button" className="secondary small" onClick={() => { setName(kid.nickname || ''); setMsg(''); setOpen(true); }}>Rename</button>;

  const save = async (e) => {
    e.preventDefault();
    const problem = checkNickname(name, slang);
    if (problem) { setMsg(problem); return; }
    setBusy(true);
    setMsg('');
    try {
      await renameKid({ household, kidId: kid.id, nickname: name.trim() });
      setOpen(false);
      onDone?.();
    } catch (err) {
      setMsg(authMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className="row" style={{ gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
      <input aria-label={`New nickname for ${kid.nickname}`} value={name} maxLength={12} autoFocus
        onChange={(e) => setName(e.target.value)} style={{ width: 150 }} />
      <button type="submit" className="small" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      <button type="button" className="secondary small" onClick={() => setOpen(false)}>Cancel</button>
      {msg && <span className="error small" role="status">{msg}</span>}
    </form>
  );
}
