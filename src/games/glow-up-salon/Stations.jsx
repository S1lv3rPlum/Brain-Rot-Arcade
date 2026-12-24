// Drawings for Run the Salon: the hand with nails, and the full-body model
// for the runway. Uses the client face from Face.jsx.
import Face from './Face.jsx';
import { outfitById } from './salon.js';

function NailArt({ art, x, y, w }) {
  const c = '#ffffff';
  switch (art) {
    case 'stars': return <path d={`M${x} ${y - 7}l2 5 5 .5-4 3.5 1 5-4-2.5-4 2.5 1-5-4-3.5 5-.5z`} fill="#ffd23d" />;
    case 'hearts': return <path d={`M${x} ${y + 5} l-6 -6 a3.5 3.5 0 0 1 6 -4 a3.5 3.5 0 0 1 6 4z`} fill="#ff2a6a" />;
    case 'dots': return <g fill={c}>{[[-4, -4], [4, -1], [-2, 4], [4, 6]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r="2" />)}</g>;
    case 'stripes': return <g stroke={c} strokeWidth="2.5">{[-5, 0, 5].map((dy) => <path key={dy} d={`M${x - w / 2 + 2} ${y + dy} h${w - 4}`} />)}</g>;
    case 'tips': return <path d={`M${x - w / 2} ${y - 6} q${w / 2} -10 ${w} 0 v-6 h-${w} z`} fill={c} />;
    default: return null;
  }
}

// A hand from above, fingers up. nails: { color, painted[5], art, gem }
export function Hand({ skin, nails, onNail, size = 280 }) {
  const fingers = [
    { x: 78, top: 88, w: 30, h: 120, rot: -14 },
    { x: 118, top: 52, w: 32, h: 150, rot: -5 },
    { x: 158, top: 42, w: 33, h: 160, rot: 0 },
    { x: 198, top: 56, w: 32, h: 148, rot: 5 },
    { x: 238, top: 96, w: 28, h: 116, rot: 13 },
  ];
  return (
    <svg viewBox="0 0 300 320" width={size} height={(size * 320) / 300} role="img" aria-label="Hand for painting nails">
      <rect width="300" height="320" rx="24" fill="#fff0f7" />
      <path d="M60 330 Q40 220 70 190 L240 190 Q275 230 250 330 Z" fill={skin} />
      {/* thumb */}
      <g transform="rotate(-48 52 230)"><rect x="34" y="150" width="34" height="110" rx="17" fill={skin} /></g>
      {fingers.map((f, i) => {
        const nx = f.x; const ny = f.top + 22;
        const on = nails.painted[i];
        return (
          <g key={i} transform={`rotate(${f.rot} ${f.x} 220)`} onClick={() => onNail?.(i)} style={{ cursor: onNail ? 'pointer' : 'default' }}>
            <rect x={f.x - f.w / 2} y={f.top} width={f.w} height={f.h} rx={f.w / 2} fill={skin} />
            <rect x={nx - f.w / 2 + 5} y={f.top + 6} width={f.w - 10} height="34" rx="11" fill={on && nails.color ? nails.color : '#ffe3ea'} stroke="rgba(0,0,0,.15)" strokeWidth="2" />
            {on && nails.art !== 'none' && <NailArt art={nails.art} x={nx} y={ny} w={f.w - 10} />}
            {on && nails.gem && <circle cx={nx} cy={f.top + 34} r="4.5" fill="#bff3ff" stroke="#3ad1ff" strokeWidth="1.5" />}
          </g>
        );
      })}
    </svg>
  );
}

// The client from head to toe, in an outfit, for the runway.
export function Model({ look, size = 200 }) {
  const o = look.outfit ? outfitById(look.outfit) : null;
  const main = o?.main || '#ff8ad8'; const trim = o?.trim || '#ffffff';
  return (
    <svg viewBox="0 0 300 640" width={size} height={(size * 640) / 300} role="img" aria-label="Model on the runway">
      {/* legs */}
      {(!o || o.kind !== 'gown') && [125, 175].map((x) => <rect key={x} x={x - 14} y="430" width="28" height="170" rx="12" fill={o?.kind === 'pants' ? main : look.skin} />)}
      {[125, 175].map((x) => <ellipse key={x} cx={x} cy="606" rx="22" ry="12" fill={o?.id === 'sporty' ? '#ffffff' : '#1b1622'} />)}
      {/* body + outfit */}
      {o?.kind === 'gown' && <path d="M110 300 L190 300 L250 610 L50 610 Z" fill={main} />}
      {o?.kind === 'dress' && <path d="M108 300 L192 300 L230 460 L70 460 Z" fill={main} />}
      {o?.kind === 'pants' && <rect x="98" y="300" width="104" height="150" rx="20" fill={o.id === 'rock' ? '#2a2a3a' : main} />}
      <rect x="104" y="290" width="92" height="120" rx="30" fill={main} />
      {o && <path d="M104 330 h92" stroke={trim} strokeWidth="8" />}
      {o?.id === 'party' && [[130, 360], [170, 380], [150, 420], [120, 440]].map(([x, y]) => <path key={x} d={`M${x} ${y - 6}l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z`} fill={trim} />)}
      {o?.id === 'gown' && [[150, 320]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="9" fill="#ffd23d" />)}
      {o?.id === 'sporty' && <text x="150" y="385" fontSize="40" fontWeight="900" textAnchor="middle" fill={trim}>7</text>}
      {o?.id === 'rock' && <path d="M150 300 L130 380 M150 300 L170 380" stroke={trim} strokeWidth="6" />}
      {o?.id === 'cozy' && [320, 345, 370, 395].map((y) => <path key={y} d={`M106 ${y} h88`} stroke={trim} strokeWidth="4" strokeDasharray="8 6" />)}
      {o?.id === 'beach' && [[125, 350], [175, 400], [140, 430]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill={trim} />)}
      {/* arms */}
      {[84, 216].map((x, i) => <rect key={x} x={x - 13} y="300" width="26" height="130" rx="13" fill={o?.kind === 'pants' && o.id !== 'beach' ? main : look.skin} transform={`rotate(${i ? -8 : 8} ${x} 300)`} />)}
      {/* head */}
      <g transform="translate(30 -10) scale(0.8)"><Face look={{ ...look, bg: 'none' }} size={300} bare /></g>
    </svg>
  );
}
