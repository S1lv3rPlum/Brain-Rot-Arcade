// Run the Salon: a shift of customers. Each one goes through
// Wash & Hair -> Nails -> Makeup -> Outfit -> Runway.
import { useEffect, useMemo, useRef, useState } from 'react';
import Face from './Face.jsx';
import { Hand, Model } from './Stations.jsx';
import { partById } from './looks.js';
import {
  SHIFT, NAIL_COLORS, NAIL_ART, OUTFITS, newOrder, startWork, orderLines, scoreWork, tipFor, happyLine, makeupParts,
} from './salon.js';
import { sfx } from '../../lib/sound.js';

const STEPS = [['wash', '🧼', 'Wash'], ['hair', '✂️', 'Hair'], ['nails', '💅', 'Nails'], ['makeup', '💄', 'Makeup'], ['outfit', '👗', 'Outfit']];
const isColor = (id) => id.startsWith('#');

function Chips({ part, value, onPick, star }) {
  return (
    <div className="salon-options">
      {partById(part).options.map((o) => (
        <button key={o.id} className={`chip${value === o.id ? ' on' : ''}`} aria-label={o.name} onClick={() => { sfx.tap(); onPick(o.id); }}>
          {isColor(o.id) ? <span className="swatch" style={{ background: o.id }} /> : null}{o.name}{star === o.id ? ' ⭐' : ''}
        </button>
      ))}
    </div>
  );
}

// The customer's request, with a check when you've got that part right.
function Request({ order, work }) {
  const lines = orderLines(order);
  const ok = {
    hair: work.hair === order.hair && work.hairColor === order.hairColor,
    nails: work.nails.color === order.nails.color && work.nails.art === order.nails.art && work.nails.gem === order.nails.gem && work.nails.painted.every(Boolean),
    makeup: Object.entries(order.makeup).every(([p, id]) => work[p] === id),
    outfit: work.outfit === order.outfit,
  };
  return (
    <div className="rs-request">
      <b>💭 {order.name} wants:</b>
      {[['✂️', 'hair'], ['💅', 'nails'], ['💄', 'makeup'], ['👗', 'outfit']].map(([e, k]) => (
        <span key={k} className={ok[k] ? 'ok' : ''}>{e} {lines[k]}{ok[k] ? ' ✓' : ''}</span>
      ))}
    </div>
  );
}

function Wash({ work, setWork, onDone }) {
  const [bubbles, setBubbles] = useState([]);
  const [rinsing, setRinsing] = useState(false);
  const box = useRef();
  const scrub = (e) => {
    if (work.washed >= 1 || rinsing) return;
    const r = box.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100; const y = ((e.clientY - r.top) / r.height) * 100;
    if (y > 60) return; // scrub the hair, not the chin!
    setWork((w) => ({ ...w, washed: Math.min(1, w.washed + 0.025) }));
    setBubbles((b) => [...b.slice(-40), { x, y, k: Math.random() }]);
    if (Math.random() < 0.15) sfx.tap();
  };
  const rinse = () => { setRinsing(true); sfx.win(); setTimeout(() => { setBubbles([]); onDone(); }, 1200); };
  return (
    <>
      <div className="rs-wash" ref={box} onPointerMove={(e) => e.buttons || e.pointerType === 'touch' ? scrub(e) : null} onPointerDown={scrub}>
        <Face look={{ ...work, hairColor: work.washed < 1 ? '#7a6a5a' : work.hairColor }} size={230} />
        {bubbles.map((b, i) => <span key={i} className="rs-bubble" style={{ left: `${b.x}%`, top: `${b.y}%`, width: 14 + b.k * 22, height: 14 + b.k * 22 }} />)}
        {rinsing && <div className="rs-rinse">💦💦💦</div>}
      </div>
      <div className="rs-hint">{work.washed < 1 ? '🧼 Rub the hair to scrub it clean!' : '✨ Squeaky clean!'}</div>
      <div className="rs-bar"><i style={{ width: `${work.washed * 100}%` }} /></div>
      <button className="salon-done" disabled={work.washed < 1 || rinsing} onClick={rinse}>🚿 Rinse!</button>
    </>
  );
}

export default function RunSalon({ onFinish, onQuit }) {
  const [n, setN] = useState(0);
  const [order, setOrder] = useState(() => newOrder());
  const [work, setWork] = useState(() => startWork(order));
  const [step, setStep] = useState('wash');
  const [hairTab, setHairTab] = useState('hair');
  const [mkTab, setMkTab] = useState(() => makeupParts(order)[0]);
  const [brush, setBrush] = useState(NAIL_COLORS[0].id);
  const [results, setResults] = useState([]);
  const [walk, setWalk] = useState(0); // runway animation 0..1
  const result = useMemo(() => (step === 'result' ? scoreWork(order, work) : null), [step]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (step !== 'runway') return undefined;
    let raf; const t0 = performance.now();
    const loop = (t) => { const k = Math.min(1, (t - t0) / 2600); setWalk(k); if (k < 1) raf = requestAnimationFrame(loop); else setTimeout(() => { sfx.win(); setStep('result'); }, 400); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [step]);

  const next = () => {
    const r = scoreWork(order, work);
    const all = [...results, r.total];
    setResults(all);
    if (all.length >= SHIFT) { onFinish(all); return; }
    const o = newOrder();
    setN(n + 1); setOrder(o); setWork(startWork(o)); setStep('wash'); setHairTab('hair'); setMkTab(makeupParts(o)[0]); setWalk(0);
  };
  const paint = (i) => {
    sfx.tap();
    setWork((w) => ({ ...w, nails: { ...w.nails, color: brush, painted: w.nails.painted.map((p, k) => (k === i ? true : p)) } }));
  };
  const stepIndex = STEPS.findIndex(([id]) => id === step);

  return (
    <div className="salon rs">
      <div className="rs-top">
        <span className="pill">Customer {n + 1}/{SHIFT}</span>
        <div className="rs-steps">{STEPS.map(([id, e], i) => <span key={id} className={i < stepIndex || step === 'runway' || step === 'result' ? 'done' : i === stepIndex ? 'on' : ''}>{e}</span>)}</div>
        <button className="small secondary" onClick={onQuit}>Stop</button>
      </div>
      {step !== 'result' && <Request order={order} work={work} />}

      {step === 'wash' && <Wash work={work} setWork={setWork} onDone={() => setStep('hair')} />}

      {step === 'hair' && (
        <>
          <div className="salon-face"><Face look={work} size={200} /></div>
          <div className="salon-tabs">
            {[['hair', 'Style'], ['hairColor', 'Color'], ['hat', 'Topper'], ['earrings', 'Earrings'], ['glasses', 'Glasses']].map(([id, name]) => (
              <button key={id} className={`chip small${hairTab === id ? ' on' : ''}`} onClick={() => { sfx.tap(); setHairTab(id); }}>{name}</button>
            ))}
          </div>
          <Chips part={hairTab} value={work[hairTab]} onPick={(v) => setWork({ ...work, [hairTab]: v })} />
          <button className="salon-done" onClick={() => setStep('nails')}>Next: Nails 💅</button>
        </>
      )}

      {step === 'nails' && (
        <>
          <div className="rs-hand"><Hand skin={work.skin} nails={work.nails} onNail={paint} size={220} /></div>
          <div className="rs-hint">Pick a polish, then tap each nail!</div>
          <div className="salon-options">
            {NAIL_COLORS.map((c) => <button key={c.id} className={`chip${brush === c.id ? ' on' : ''}`} aria-label={c.name} onClick={() => { sfx.tap(); setBrush(c.id); }}><span className="swatch" style={{ background: c.id }} />{c.name}</button>)}
          </div>
          <div className="salon-options">
            {NAIL_ART.map((a) => <button key={a.id} className={`chip${work.nails.art === a.id ? ' on' : ''}`} onClick={() => { sfx.tap(); setWork({ ...work, nails: { ...work.nails, art: a.id } }); }}>{a.name}</button>)}
            <button className={`chip${work.nails.gem ? ' on' : ''}`} onClick={() => { sfx.tap(); setWork({ ...work, nails: { ...work.nails, gem: !work.nails.gem } }); }}>💎 Gems</button>
          </div>
          <button className="salon-done" onClick={() => setStep('makeup')}>Next: Makeup 💄</button>
        </>
      )}

      {step === 'makeup' && (
        <>
          <div className="salon-face"><Face look={work} size={200} /></div>
          <div className="salon-tabs">
            {makeupParts(order).map((id) => (
              <button key={id} className={`chip small${mkTab === id ? ' on' : ''}`} onClick={() => { sfx.tap(); setMkTab(id); }}>{partById(id).name}{id in order.makeup ? ' ⭐' : ''}</button>
            ))}
            <button className={`chip small${mkTab === 'eyes' ? ' on' : ''}`} onClick={() => setMkTab('eyes')}>Eyes</button>
          </div>
          <Chips part={mkTab} value={work[mkTab]} onPick={(v) => setWork({ ...work, [mkTab]: v })} />
          <button className="salon-done" onClick={() => setStep('outfit')}>Next: Outfit 👗</button>
        </>
      )}

      {step === 'outfit' && (
        <>
          <div className="rs-model"><Model look={work} size={150} /></div>
          <div className="salon-options">
            {OUTFITS.map((o) => <button key={o.id} className={`chip${work.outfit === o.id ? ' on' : ''}`} onClick={() => { sfx.tap(); setWork({ ...work, outfit: o.id }); }}>{o.emoji} {o.name}</button>)}
          </div>
          <button className="salon-done" disabled={!work.outfit} onClick={() => { sfx.win(); setStep('runway'); }}>Walk the runway! ✨</button>
        </>
      )}

      {step === 'runway' && (
        <div className="rs-runway">
          <div className="rs-flashes">{['📸', '📸', '📸'].map((f, i) => <span key={i} style={{ animationDelay: `${i * 0.3}s` }}>{f}</span>)}</div>
          <div className="rs-walker" style={{ left: `${-30 + walk * 80}%`, transform: `translateY(${Math.abs(Math.sin(walk * 20)) * -6}px)` }}>
            <Model look={work} size={150} />
          </div>
          <div className="rs-stage" />
        </div>
      )}

      {step === 'result' && result && (
        <div className="rs-result">
          <div className="rs-model"><Model look={work} size={130} /></div>
          <div className="rs-judges">{[0, 1, 2].map((i) => <span key={i} className="rs-card">{Math.max(1, Math.min(10, Math.round(result.total / 10 + (i - 1) * 0.6)))}</span>)}</div>
          <div style={{ fontSize: 34, letterSpacing: 3 }}>{'★'.repeat(result.total >= 90 ? 5 : result.total >= 70 ? 4 : result.total >= 50 ? 3 : result.total >= 30 ? 2 : 1)}</div>
          <b>{order.name}: “{happyLine(result.total)}”</b>
          <div className="small">Wash {result.parts.wash}/10 · Hair {result.parts.hair}/30 · Nails {result.parts.nails}/25 · Makeup {result.parts.makeup}/20 · Outfit {result.parts.outfit}/15</div>
          <div className="pill">💵 Tip: {tipFor(result.total)} · Score {result.total}</div>
          <button className="salon-done" onClick={next}>{results.length + 1 >= SHIFT ? 'Finish the shift 🎉' : 'Next customer ➡️'}</button>
        </div>
      )}
    </div>
  );
}
