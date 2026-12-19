// Drawings for Kitty Dollhouse: a sitting cat in any breed, and the girl.
// All original: real cat breeds, and a girl of our own (brown ponytail,
// star clip, teal dress).
import { BREEDS } from './house.js';
import { DRESSES, SHOES, CAT_ACC, DEFAULT_GIRL } from './decor.js';

const INK = '#2a1a24';

// A sitting cat, about 100 x 100. mood: 'idle' | 'happy' | 'sleepy' | 'wish'
export function CatArt({ breed = 'tabby', mood = 'idle', size = 60, flip = false, bubbles = 0, wet = false, x, y, bow, acc }) {
  const A = CAT_ACC[acc] || null;
  if (A?.bow) bow = A.bow;
  const B = BREEDS[breed] || BREEDS.tabby;
  const fluffy = B.pattern === 'fluffy';
  const body = wet ? B.alt : B.body;
  const s = { stroke: INK, strokeWidth: 3, strokeLinejoin: 'round' };
  const ear = (dx) => (
    <g>
      <path {...s} fill={B.pattern === 'points' ? B.alt : body} d={`M${50 + dx * 10} 30 L${50 + dx * 30} 4 L${50 + dx * 34} 36 Z`} />
      <path fill="#ffb3c6" d={`M${50 + dx * 16} 30 L${50 + dx * 29} 12 L${50 + dx * 30} 32 Z`} />
      {B.tufts && <path stroke={INK} strokeWidth="2" d={`M${50 + dx * 30} 4 l${dx * 3} -8 M${50 + dx * 30} 4 l${dx * -2} -7`} />}
    </g>
  );
  const eyes = mood === 'happy' || mood === 'sleepy'
    ? <g stroke={INK} strokeWidth="3" fill="none" strokeLinecap="round">{mood === 'happy' ? <><path d="M34 42 Q39 36 44 42" /><path d="M56 42 Q61 36 66 42" /></> : <><path d="M34 42 Q39 46 44 42" /><path d="M56 42 Q61 46 66 42" /></>}</g>
    : <g><ellipse cx="39" cy="41" rx="6" ry="7" fill={B.eyes} stroke={INK} strokeWidth="2" /><ellipse cx="61" cy="41" rx="6" ry="7" fill={B.eyes} stroke={INK} strokeWidth="2" /><ellipse cx="39" cy="42" rx="2" ry="5" fill={INK} /><ellipse cx="61" cy="42" rx="2" ry="5" fill={INK} /><circle cx="41" cy="38" r="1.6" fill="#fff" /><circle cx="63" cy="38" r="1.6" fill="#fff" /></g>;
  return (
    <svg viewBox="-10 -12 120 124" width={size} height={size * 1.03} x={x} y={y} style={{ overflow: 'visible' }} aria-hidden="true">
      <g transform={flip ? 'translate(100 0) scale(-1 1)' : undefined}>
      {/* tail */}
      <path d="M78 88 Q104 80 96 56 Q92 46 86 52" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" />
      <path d="M78 88 Q104 80 96 56 Q92 46 86 52" fill="none" stroke={B.pattern === 'points' ? B.alt : body} strokeWidth="7" strokeLinecap="round" />
      {/* body */}
      <path {...s} fill={body} d={fluffy ? 'M28 96 Q18 92 22 80 Q16 70 26 62 Q24 52 36 52 L64 52 Q76 52 74 62 Q84 70 78 80 Q82 92 72 96 Z' : 'M28 96 Q20 70 34 54 L66 54 Q80 70 72 96 Z'} />
      {B.pattern === 'bib' && <path fill={B.alt} d="M42 56 Q50 80 58 56 Z" />}
      {B.pattern === 'patches' && <><path fill={B.alt} d="M30 78 Q36 66 48 74 Q44 88 32 88 Z" /><path fill={B.alt2} d="M58 64 Q70 62 70 76 Q62 80 56 72 Z" /></>}
      {B.pattern === 'stripes' && <g stroke={B.alt} strokeWidth="3.5" strokeLinecap="round"><path d="M30 76 L40 74" /><path d="M28 86 L40 84" /><path d="M70 76 L60 74" /><path d="M72 86 L60 84" /></g>}
      {B.pattern === 'spots' && <g fill={B.alt}><circle cx="36" cy="74" r="3.5" /><circle cx="46" cy="86" r="3" /><circle cx="62" cy="72" r="3.5" /><circle cx="64" cy="86" r="3" /></g>}
      {/* paws */}
      <ellipse cx="40" cy="96" rx="9" ry="5" fill={B.pattern === 'bib' ? B.alt : body} {...s} />
      <ellipse cx="60" cy="96" rx="9" ry="5" fill={B.pattern === 'bib' ? B.alt : body} {...s} />
      {/* head */}
      {ear(-1)}{ear(1)}
      <path {...s} fill={body} d={fluffy ? 'M50 14 Q66 12 74 24 Q84 32 78 44 Q82 56 68 60 Q60 66 50 64 Q40 66 32 60 Q18 56 22 44 Q16 32 26 24 Q34 12 50 14 Z' : 'M50 16 Q76 16 78 40 Q78 62 50 62 Q22 62 22 40 Q24 16 50 16 Z'} />
      {B.pattern === 'points' && <ellipse cx="50" cy="48" rx="16" ry="12" fill={B.alt} opacity="0.75" />}
      {B.pattern === 'stripes' && <g stroke={B.alt} strokeWidth="3.5" strokeLinecap="round"><path d="M44 20 L46 28" /><path d="M50 18 L50 27" /><path d="M56 20 L54 28" /></g>}
      {B.pattern === 'patches' && <path fill={B.alt} d="M26 30 Q34 18 46 22 Q40 34 28 38 Z" />}
      {B.pattern === 'bib' && <path fill={B.alt} d="M40 54 Q50 64 60 54 Q56 48 50 50 Q44 48 40 54 Z" />}
      {B.pattern === 'wrinkles' && <g stroke={B.alt} strokeWidth="2" fill="none"><path d="M40 24 Q50 20 60 24" /><path d="M42 29 Q50 26 58 29" /></g>}
      {B.pattern === 'spots' && <g fill={B.alt}><circle cx="36" cy="28" r="2.5" /><circle cx="64" cy="28" r="2.5" /><circle cx="50" cy="22" r="2" /></g>}
      {eyes}
      <path d="M47 50 L53 50 L50 54 Z" fill="#ff8aa8" stroke={INK} strokeWidth="1.5" />
      <path d="M50 54 Q46 59 42 56 M50 54 Q54 59 58 56" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <g stroke={INK} strokeWidth="1.3" opacity="0.6"><path d="M34 52 L18 50" /><path d="M34 55 L19 57" /><path d="M66 52 L82 50" /><path d="M66 55 L81 57" /></g>
      {mood !== 'sleepy' && <><circle cx="31" cy="51" r="4" fill="#ff9fc0" opacity="0.5" /><circle cx="69" cy="51" r="4" fill="#ff9fc0" opacity="0.5" /></>}
      {bubbles > 0 && <g fill="#ffffff" stroke="#9fd8ff" strokeWidth="2">{Array.from({ length: Math.min(14, bubbles) }, (_, i) => <circle key={i} cx={22 + ((i * 37) % 60)} cy={24 + ((i * 53) % 70)} r={5 + (i % 3) * 2} />)}</g>}
      {A?.collar && <g><path d="M34 60 Q50 68 66 60" fill="none" stroke={A.collar} strokeWidth="5" strokeLinecap="round" /><circle cx="50" cy="66" r="4.5" fill="#ffd23d" stroke={INK} strokeWidth="1.5" /></g>}
      {A?.hat === 'party' && <g><path d="M40 18 L50 -14 L60 18 Z" fill="#ff5c8a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" /><circle cx="50" cy="-14" r="4" fill="#ffd23d" stroke={INK} strokeWidth="1.5" /><path d="M44 6 L56 4 M42 12 L58 10" stroke="#fff" strokeWidth="2.5" /></g>}
      {A?.hat === 'crown' && <path d="M34 18 L36 2 L43 12 L50 -2 L57 12 L64 2 L66 18 Z" fill="#ffd23d" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />}
      {A?.hat === 'beret' && <g><ellipse cx="46" cy="14" rx="22" ry="9" fill="#e8402f" stroke={INK} strokeWidth="2.5" /><path d="M46 5 l0 -5" stroke={INK} strokeWidth="3" strokeLinecap="round" /></g>}
      {A?.hat === 'flower' && <g transform="translate(66 16)">{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 6} cy={Math.sin((a * Math.PI) / 180) * 6} r="5" fill="#fff" stroke={INK} strokeWidth="1.5" />)}<circle r="4" fill="#ffd23d" stroke={INK} strokeWidth="1.5" /></g>}
      {bow && <g transform="translate(64 14)"><path d="M0 0 L-10 -7 L-10 7 Z M0 0 L10 -7 L10 7 Z" fill={bow} stroke={INK} strokeWidth="2" strokeLinejoin="round" /><circle r="3.5" fill={bow} stroke={INK} strokeWidth="2" /></g>}
      </g>
    </svg>
  );
}

// The girl, about 60 x 110: brown hair, and whatever she's wearing today.
export function GirlArt({ size = 64, walking = false, facing = 1, t = 0, x, y, outfit = DEFAULT_GIRL }) {
  const step = walking ? Math.sin(t * 12) * 6 : 0;
  const o = { ...DEFAULT_GIRL, ...outfit };
  const D = DRESSES[o.dress] || DRESSES.teal;
  const shoe = (SHOES[o.shoes] || SHOES.pink).color;
  const HAIR = '#7a4a2a';
  return (
    <svg viewBox="0 0 60 110" width={size} height={size * (110 / 60)} x={x} y={y} style={{ overflow: 'visible' }} aria-hidden="true">
      <defs>
        <linearGradient id="kd-rainbow" x1="0" y1="0" x2="0" y2="1">
          {['#ff5c5c', '#ffb02e', '#ffd23d', '#3cbf6a', '#3cb4ff', '#8a4fe0'].map((c, i) => <stop key={c} offset={i / 5} stopColor={c} />)}
        </linearGradient>
      </defs>
      <g transform={facing < 0 ? 'translate(60 0) scale(-1 1)' : undefined}>
      {/* hair behind */}
      {o.hair === 'ponytail' && <path d="M44 20 Q62 26 54 52 Q50 44 44 38 Z" fill={HAIR} stroke={INK} strokeWidth="2.5" />}
      {o.hair === 'long' && <path d="M12 24 Q8 60 16 66 L44 66 Q52 60 48 24 Z" fill={HAIR} stroke={INK} strokeWidth="2.5" />}
      {o.hair === 'pigtails' && <><path d="M12 22 Q-2 30 4 50 Q8 42 14 36 Z" fill={HAIR} stroke={INK} strokeWidth="2.5" /><path d="M48 22 Q62 30 56 50 Q52 42 46 36 Z" fill={HAIR} stroke={INK} strokeWidth="2.5" /></>}
      {o.hair === 'braids' && [12, 48].map((bx) => <g key={bx}>{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={bx + (bx < 30 ? -2 : 2)} cy={34 + i * 8} rx="4.5" ry="5" fill={HAIR} stroke={INK} strokeWidth="2" />)}</g>)}
      {/* legs */}
      <path d={`M24 82 L${22 + step} 104`} stroke="#f2c29a" strokeWidth="6" strokeLinecap="round" />
      <path d={`M36 82 L${38 - step} 104`} stroke="#f2c29a" strokeWidth="6" strokeLinecap="round" />
      <ellipse cx={21 + step} cy="105" rx="6" ry="3.5" fill={shoe} stroke={INK} strokeWidth="2" />
      <ellipse cx={39 - step} cy="105" rx="6" ry="3.5" fill={shoe} stroke={INK} strokeWidth="2" />
      {/* dress */}
      <path d="M20 46 L40 46 L48 86 L12 86 Z" fill={D.rainbow ? 'url(#kd-rainbow)' : D.color} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      {D.dots && <g fill={D.trim}><circle cx="24" cy="60" r="2.4" /><circle cx="34" cy="56" r="2.4" /><circle cx="20" cy="76" r="2.4" /><circle cx="31" cy="70" r="2.4" /><circle cx="41" cy="78" r="2.4" /></g>}
      {o.dress === 'blue' && <><rect x="22" y="40" width="4" height="10" fill={D.color} stroke={INK} strokeWidth="1.5" /><rect x="34" y="40" width="4" height="10" fill={D.color} stroke={INK} strokeWidth="1.5" /><rect x="24" y="60" width="12" height="9" rx="2" fill={D.trim} stroke={INK} strokeWidth="1.5" /></>}
      {!D.dots && o.dress !== 'blue' && !D.ears && <path d="M30 58 l2.4 5 5.4 0.6 -4 3.6 1.2 5.3 -5 -2.8 -5 2.8 1.2 -5.3 -4 -3.6 5.4 -0.6 Z" fill={D.trim} />}
      {D.ears && <><ellipse cx="30" cy="68" rx="8" ry="10" fill={D.trim} /><path d="M48 80 Q60 74 56 62" stroke={D.color} strokeWidth="5" fill="none" strokeLinecap="round" /></>}
      <path d="M12 86 L48 86" stroke={D.trim} strokeWidth="3" />
      {/* arms */}
      <path d={`M20 50 Q12 62 ${14 - step / 2} 72`} stroke="#f2c29a" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d={`M40 50 Q48 62 ${46 + step / 2} 72`} stroke="#f2c29a" strokeWidth="6" strokeLinecap="round" fill="none" />
      {/* head */}
      <circle cx="30" cy="26" r="17" fill="#f2c29a" stroke={INK} strokeWidth="2.5" />
      <path d="M13 26 Q12 6 30 6 Q48 6 47 26 Q42 16 34 16 Q30 22 22 18 Q16 20 13 26 Z" fill={HAIR} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      {o.hair === 'bun' && <circle cx="30" cy="4" r="8" fill={HAIR} stroke={INK} strokeWidth="2.5" />}
      {(D.ears || o.acc === 'catears') && [[16, 6, 12, -6, 24, 2], [44, 6, 48, -6, 36, 2]].map(([a1, b1, a2, b2, a3, b3], i) => <path key={i} d={`M${a1} ${b1} L${a2} ${b2} L${a3} ${b3} Z`} fill={D.ears ? D.color : HAIR} stroke={INK} strokeWidth="2" />)}
      <ellipse cx="24" cy="28" rx="2.6" ry="3.2" fill={INK} /><ellipse cx="36" cy="28" rx="2.6" ry="3.2" fill={INK} />
      <circle cx="25" cy="27" r="0.9" fill="#fff" /><circle cx="37" cy="27" r="0.9" fill="#fff" />
      {o.acc === 'glasses' && <g fill="none" stroke={INK} strokeWidth="1.8"><circle cx="24" cy="28" r="5" /><circle cx="36" cy="28" r="5" /><path d="M29 28 L31 28" /></g>}
      <path d="M25 35 Q30 39 35 35" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <circle cx="20" cy="33" r="2.6" fill="#ff9fc0" opacity="0.6" /><circle cx="40" cy="33" r="2.6" fill="#ff9fc0" opacity="0.6" />
      {o.acc === 'star' && <path d="M44 12 l2 -5 2 5 5 0 -4 3 1.6 5 -4.6 -3 -4.6 3 1.6 -5 -4 -3 Z" fill="#ffd23d" stroke={INK} strokeWidth="1.2" />}
      {o.acc === 'bow' && <g transform="translate(44 10)"><path d="M0 0 L-9 -6 L-9 6 Z M0 0 L9 -6 L9 6 Z" fill="#ff5c8a" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" /><circle r="3" fill="#ff5c8a" stroke={INK} strokeWidth="1.5" /></g>}
      {o.acc === 'flower' && <g transform="translate(45 11)">{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 4} cy={Math.sin((a * Math.PI) / 180) * 4} r="3.4" fill="#ff9fc8" stroke={INK} strokeWidth="1" />)}<circle r="2.6" fill="#ffd23d" /></g>}
      {o.acc === 'crown' && <path d="M18 8 L19 -4 L25 3 L30 -7 L35 3 L41 -4 L42 8 Z" fill="#ffd23d" stroke={INK} strokeWidth="2" strokeLinejoin="round" />}
      </g>
    </svg>
  );
}
