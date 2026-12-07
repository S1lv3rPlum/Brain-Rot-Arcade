// The Suggestion Box form and the house mailbox (Renee's replies).
import { useEffect, useState } from 'react';
import UiIcon from '../icons/UiIcon.jsx';
import { SUGGESTION_TYPES, SUGGESTION_MAX_LEN, unreadMail } from '../config/suggestions.js';
import { sendSuggestion, updateKid, authMessage } from '../lib/api.js';
import { sfx, isMuted } from '../lib/sound.js';

function speak(text) {
  if (isMuted() || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

export function SuggestionBox({ kid, onClose }) {
  const [type, setType] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(null);

  const send = async () => {
    setBusy(true);
    setMsg('');
    try {
      const r = await sendSuggestion(kid, type, text);
      sfx.win();
      setSent(r.left);
    } catch (e) {
      setMsg(authMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (sent != null) {
    return (
      <div className="sheet suggest-sheet">
        <div className="title" style={{ width: '100%', textAlign: 'center', fontSize: 30 }}>Got it! 📬</div>
        <p style={{ width: '100%', textAlign: 'center', margin: 0 }}>Thanks, {kid.nickname}! Watch your house mailbox for a reply.</p>
        <p className="muted small" style={{ width: '100%', textAlign: 'center', margin: 0 }}>You can send {sent} more today.</p>
        <button className="chip" onClick={() => { setSent(null); setType(null); setText(''); }}>Send another</button>
        <button className="chip icon-label" onClick={onClose}><UiIcon name="close" size={22} />Close</button>
      </div>
    );
  }

  return (
    <div className="sheet suggest-sheet">
      <div className="row" style={{ width: '100%', justifyContent: 'space-between' }}>
        <div className="title">Suggestion Box</div>
        <button className="round secondary" style={{ width: 44, height: 44 }} aria-label="Read aloud"
          onClick={() => speak('Suggestion box. Pick what kind of message this is, then type your idea and tap send. Only Renee can see it.')}>
          <UiIcon name="readAloud" size={22} />
        </button>
      </div>
      <p className="small" style={{ width: '100%', margin: 0 }}>Ideas for new games? Something broken? Only Renee sees these.</p>
      <div className="suggest-types">
        {SUGGESTION_TYPES.map((t) => (
          <button key={t.id} className={`chip${type === t.id ? ' on' : ''}`} onClick={() => { sfx.tap(); setType(t.id); }}>
            <span style={{ fontSize: 22 }}>{t.icon}</span> {t.name}
          </button>
        ))}
      </div>
      <textarea className="suggest-text" value={text} maxLength={SUGGESTION_MAX_LEN} rows={4}
        placeholder={type === 'game' ? 'What should the game be like?' : 'Type your message here'}
        onChange={(e) => setText(e.target.value)} />
      <div className="muted small" style={{ width: '100%', textAlign: 'right', marginTop: -6 }}>{text.length}/{SUGGESTION_MAX_LEN}</div>
      {msg && <p className="error" style={{ width: '100%', margin: 0 }}>{msg}</p>}
      <button disabled={busy || !type || !text.trim()} onClick={send}>{busy ? 'Sending…' : 'Send'}</button>
      <button className="chip icon-label" onClick={onClose}><UiIcon name="close" size={22} />Close</button>
    </div>
  );
}

export function Mailbox({ kid, household, onClose }) {
  const mail = [...(kid.mail || [])].reverse();
  // Opening the mailbox marks everything read (and lowers the flag).
  useEffect(() => {
    if (unreadMail(kid) > 0) updateKid(household, kid.id, { mailSeen: Date.now() }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const seen = kid.mailSeen || 0;
  return (
    <div className="sheet suggest-sheet">
      <div className="title" style={{ width: '100%', textAlign: 'center' }}>Your mailbox 📬</div>
      {mail.length === 0 && <p className="muted" style={{ width: '100%', textAlign: 'center' }}>No mail yet. Send an idea at the Suggestion Box by the fountain!</p>}
      {mail.map((m) => (
        <div key={`${m.id}-${m.at}`} className={`mail-item${m.at > seen ? ' new' : ''}`}>
          <div className="small muted">You said: “{m.text}”</div>
          <div className="mail-reply"><b>Renee:</b> {m.reply}</div>
          <button className="round secondary" style={{ width: 40, height: 40, flex: 'none' }} aria-label="Read aloud" onClick={() => speak(`Renee says: ${m.reply}`)}>
            <UiIcon name="readAloud" size={20} />
          </button>
        </div>
      ))}
      <button className="chip icon-label" onClick={onClose}><UiIcon name="close" size={22} />Close</button>
    </div>
  );
}
