// Glow Up Salon: a 2010s mobile makeover game.
//   Run the Salon   - customers want a look: wash, hair, nails, makeup, outfit, runway
//   My Look         - the Salon Boutique: hairstyles and makeup for your own character
//   Free Style      - no rules, small fixed reward
//   Copy the Look   - memorize a look, then recreate it (score = % matched)
//   Style Challenge - dress the client for a theme (score = how well it fits)
import { useEffect, useMemo, useState } from 'react';
import Face from './Face.jsx';
import {
  PARTS, THEMES, CLIENTS, FREE_STYLE_SCORE, startLook, randomLook, copyScore, themeScore, stars,
} from './looks.js';
import { sfx } from '../../lib/sound.js';
import RunSalon from './RunSalon.jsx';
import { tipFor } from './salon.js';
import ShopScreen from '../../screens/ShopScreen.jsx';

const MEMORIZE_SECONDS = 6;
const isColor = (id) => id.startsWith('#');

function Stars({ n }) {
  return <div style={{ fontSize: 36, letterSpacing: 4 }}>{'★'.repeat(n)}<span style={{ opacity: 0.25 }}>{'★'.repeat(5 - n)}</span></div>;
}

function Editor({ look, setLook, header, onDone }) {
  const [part, setPart] = useState(PARTS[0].id);
  const current = PARTS.find((p) => p.id === part);
  return (
    <div className="salon">
      <div className="salon-top">
        {header}
        <div className="salon-face"><Face look={look} size={230} /></div>
      </div>
      <div className="salon-tabs">
        {PARTS.map((p) => (
          <button key={p.id} className={`chip small${part === p.id ? ' on' : ''}`} onClick={() => { sfx.tap(); setPart(p.id); }}>{p.name}</button>
        ))}
      </div>
      <div className="salon-options">
        {current.options.map((o) => (
          <button key={o.id} className={`chip${look[part] === o.id ? ' on' : ''}`} aria-label={o.name}
            onClick={() => { sfx.tap(); setLook({ ...look, [part]: o.id }); }}>
            {isColor(o.id) ? <span className="swatch" style={{ background: o.id }} /> : null}
            {o.name}
          </button>
        ))}
      </div>
      <button className="salon-done" onClick={onDone}>All done! ✨</button>
    </div>
  );
}

export default function GlowUpSalon({ onEnd, kid, household }) {
  const [mode, setMode] = useState(null);
  const [look, setLook] = useState(() => startLook());
  const client = useMemo(() => CLIENTS[Math.floor(Math.random() * CLIENTS.length)], []);
  const [target, setTarget] = useState(null); // Copy the Look
  const [memorize, setMemorize] = useState(0);
  const [theme, setTheme] = useState(null); // Style Challenge
  const [result, setResult] = useState(null);
  const [shift, setShift] = useState(null); // scores from a finished shift

  useEffect(() => {
    if (memorize <= 0) return undefined;
    const t = setTimeout(() => setMemorize((m) => m - 1), 1000);
    return () => clearTimeout(t);
  }, [memorize]);

  const begin = (m) => {
    sfx.tap();
    setMode(m);
    const base = startLook();
    setLook(base);
    if (m === 'copy') { setTarget({ ...randomLook(), skin: base.skin }); setMemorize(MEMORIZE_SECONDS); }
    if (m === 'challenge') setTheme(THEMES[Math.floor(Math.random() * THEMES.length)]);
  };

  const finish = () => {
    let score = FREE_STYLE_SCORE;
    if (mode === 'copy') score = copyScore(look, target);
    if (mode === 'challenge') score = themeScore(look, theme.id);
    sfx.win();
    setResult(score);
    setTimeout(() => onEnd(score), mode === 'free' ? 1800 : 3200);
  };

  if (mode === 'shift' && shift) {
    const avg = Math.round(shift.reduce((a, b) => a + b, 0) / shift.length);
    return (
      <div className="screen salon-menu">
        <h1 style={{ fontSize: 36 }}>Shift done! 🎉</h1>
        {shift.map((s, i) => <p key={i} className="pill">Customer {i + 1}: {s} points · 💵 {tipFor(s)} tip</p>)}
        <Stars n={stars(avg)} />
        <p>Your salon score: <b>{avg}</b>. Spend your tickets on looks in <b>My Look</b>!</p>
        <button onClick={() => onEnd(avg)}>Get my tickets ✨</button>
      </div>
    );
  }
  if (mode === 'shift') return <RunSalon onFinish={(all) => { sfx.win(); setShift(all); }} onQuit={() => setMode(null)} />;
  if (mode === 'boutique' && kid) {
    return <ShopScreen shopId="salon-boutique" kid={kid} household={household} onExit={() => setMode(null)} leaveLabel="Back to the salon" leaveLeft={84} />;
  }

  if (!mode) {
    return (
      <div className="screen salon-menu">
        <h1 style={{ fontSize: 40 }}>Glow Up Salon ✨</h1>
        <div style={{ margin: '0 auto' }}><Face look={look} size={150} /></div>
        <p>{client} is in the chair! How do you want to play?</p>
        <button className="salon-mode salon-big" onClick={() => { sfx.tap(); setShift(null); setMode('shift'); }}><b>💼 Run the Salon</b><span>3 customers! Wash, style, nails, makeup, then the runway. Earn tips!</span></button>
        <button className="salon-mode" onClick={() => { sfx.tap(); setMode('boutique'); }}><b>🛍️ My Look</b><span>Get salon hair and makeup for YOUR character to wear in the arcade.</span></button>
        <button className="salon-mode" onClick={() => begin('free')}><b>💅 Free Style</b><span>Make any look you want. No rules!</span></button>
        <button className="salon-mode" onClick={() => begin('copy')}><b>🪞 Copy the Look</b><span>Memorize a look, then make it again.</span></button>
        <button className="salon-mode" onClick={() => begin('challenge')}><b>🏆 Style Challenge</b><span>Style {client} for a theme. The judges are watching!</span></button>
      </div>
    );
  }

  if (result != null) {
    return (
      <div className="screen salon-menu">
        <h1 style={{ fontSize: 36 }}>{mode === 'free' ? 'Gorgeous!' : result >= 70 ? 'Slay! 💅' : result >= 40 ? 'Cute!' : 'Nice try!'}</h1>
        <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
          <div><Face look={look} size={mode === 'copy' ? 150 : 200} />{mode === 'copy' && <div className="small">Yours</div>}</div>
          {mode === 'copy' && <div><Face look={target} size={150} /><div className="small">The look</div></div>}
        </div>
        {mode !== 'free' && <><Stars n={stars(result)} /><p className="pill">{result}% {mode === 'copy' ? 'matched' : `${theme.name}`}</p></>}
      </div>
    );
  }

  if (mode === 'copy' && memorize > 0) {
    return (
      <div className="screen salon-menu">
        <h2>Memorize this look! 👀</h2>
        <div style={{ margin: '0 auto' }}><Face look={target} size={260} /></div>
        <div className="code" style={{ fontSize: 56 }}>{memorize}</div>
      </div>
    );
  }

  const header = mode === 'challenge'
    ? <div className="salon-theme">{theme.emoji} Theme: <b>{theme.name}</b></div>
    : mode === 'copy'
      ? <div className="salon-theme">🪞 Make the look you saw!</div>
      : <div className="salon-theme">💅 Free Style: style {client} any way you like!</div>;

  return <Editor look={look} setLook={setLook} header={header} onDone={finish} />;
}
