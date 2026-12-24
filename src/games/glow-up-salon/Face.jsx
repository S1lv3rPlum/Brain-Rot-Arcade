// The salon client's face, drawn in SVG from a look.
const HAIR = {
  bob: { back: 'M58 150 Q60 60 150 52 Q240 60 242 150 L246 250 Q210 262 200 230 L100 230 Q90 262 54 250 Z', front: 'M70 140 Q90 70 150 66 Q215 70 232 140 Q200 110 150 108 Q100 110 70 140 Z' },
  long: { back: 'M52 150 Q56 56 150 50 Q244 56 248 150 L258 330 Q220 340 210 300 L90 300 Q80 340 42 330 Z', front: 'M68 150 Q80 66 150 62 Q222 66 234 150 Q215 100 150 96 Q110 98 68 150 Z' },
  curly: { back: 'M40 160 Q30 100 70 70 Q100 30 150 40 Q205 30 232 70 Q272 100 260 160 Q280 210 250 250 Q250 280 220 270 L80 270 Q50 280 50 250 Q20 210 40 160 Z', front: 'M64 140 Q70 80 110 74 Q130 56 150 70 Q172 56 192 74 Q232 80 236 140 Q216 112 190 118 Q170 100 150 112 Q130 100 110 118 Q84 112 64 140 Z' },
  ponytail: { back: 'M60 150 Q62 62 150 54 Q238 62 240 150 L236 190 L64 190 Z M236 110 Q300 120 290 240 Q280 280 262 250 Q276 180 236 160 Z', front: 'M68 140 Q84 70 150 66 Q216 70 232 140 Q206 104 150 100 Q94 104 68 140 Z' },
  pigtails: { back: 'M60 150 Q62 62 150 54 Q238 62 240 150 L236 190 L64 190 Z M62 140 Q10 160 22 250 Q40 270 50 230 Q46 190 66 176 Z M238 140 Q290 160 278 250 Q260 270 250 230 Q254 190 234 176 Z', front: 'M68 140 Q84 70 150 66 Q216 70 232 140 Q190 118 150 120 Q110 118 68 140 Z' },
  buns: { back: 'M60 150 Q62 62 150 54 Q238 62 240 150 L236 190 L64 190 Z', front: 'M68 140 Q84 70 150 66 Q216 70 232 140 Q206 104 150 100 Q94 104 68 140 Z', extra: [[78, 62, 34], [222, 62, 34]] },
  mohawk: { back: 'M70 160 Q70 120 90 110 L210 110 Q230 120 230 160 Z', front: 'M120 120 L128 20 L142 70 L150 10 L160 70 L172 22 L180 120 Z' },
  short: { back: 'M62 150 Q64 64 150 58 Q236 64 238 150 L232 170 L68 170 Z', front: 'M70 130 Q86 72 150 68 Q214 72 230 130 Q216 100 180 98 L170 112 L150 96 L130 112 L118 98 Q84 100 70 130 Z' },
};

const BG = {
  salon: ['#ffd6ec', '#ffb3d9'], beach: ['#8fd3ff', '#ffe5a3'], night: ['#1b0b3a', '#3a1066'],
  snow: ['#dff6ff', '#ffffff'], castle: ['#b48cff', '#ffe680'], stage: ['#1b1622', '#ff5c8a'], field: ['#8fd3ff', '#6cc24a'],
};

function Backdrop({ id }) {
  const [a, b] = BG[id] || BG.salon;
  return (
    <g>
      <defs><linearGradient id={`bg-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <rect width="300" height="380" fill={`url(#bg-${id})`} />
      {id === 'beach' && <><circle cx="250" cy="60" r="28" fill="#ffdd33" /><path d="M0 300 Q75 280 150 300 T300 300 V380 H0Z" fill="#ffe5a3" /></>}
      {id === 'night' && <><circle cx="240" cy="60" r="26" fill="#fff6b0" /><circle cx="252" cy="52" r="24" fill="#1b0b3a" />{[[40, 40], [90, 80], [200, 120], [30, 150]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.5" fill="#fff" />)}</>}
      {id === 'snow' && [[30, 40], [80, 110], [260, 90], [220, 30], [40, 200], [270, 220]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#bfe6ff" />)}
      {id === 'castle' && <path d="M0 260 V180 H30 V160 H50 V180 H80 V140 H100 V120 H120 V140 H140 V260 Z M300 260 V170 H270 V150 H250 V170 H220 V260Z" fill="rgba(255,255,255,.35)" />}
      {id === 'stage' && <><path d="M40 0 L100 380 H0 V0Z" fill="rgba(255,255,170,.18)" /><path d="M260 0 L200 380 H300 V0Z" fill="rgba(255,255,170,.18)" /></>}
      {id === 'field' && <path d="M0 290 H300 M0 330 H300" stroke="#fff" strokeWidth="4" />}
      {id === 'salon' && [[40, 60], [260, 110], [50, 250], [250, 270]].map(([x, y]) => <path key={x} d={`M${x} ${y - 10}l3 7 7 3-7 3-3 7-3-7-7-3 7-3z`} fill="#fff" />)}
    </g>
  );
}

function Eyes({ kind, shadow }) {
  return (
    <g>
      {shadow !== 'none' && [118, 182].map((x) => <ellipse key={x} cx={x} cy="168" rx="24" ry="14" fill={shadow} opacity="0.7" />)}
      {[118, 182].map((x, i) => {
        if (kind === 'sleepy') return <path key={x} d={`M${x - 14} 176 Q${x} 186 ${x + 14} 176`} stroke="#1b0b3a" strokeWidth="4" fill="none" strokeLinecap="round" />;
        if (kind === 'wink' && i === 1) return <path key={x} d={`M${x - 14} 178 Q${x} 168 ${x + 14} 178`} stroke="#1b0b3a" strokeWidth="4" fill="none" strokeLinecap="round" />;
        return (
          <g key={x}>
            <ellipse cx={x} cy="176" rx="13" ry="15" fill="#fff" />
            <circle cx={x} cy="178" r="9" fill="#3b2416" />
            <circle cx={x + 3} cy="173" r="3.5" fill="#fff" />
            {kind === 'sparkle' && <path d={`M${x - 5} 182l2-4 2 4-2 3z`} fill="#fff" />}
            {/* lashes */}
            <path d={`M${x - 13} 166 l-5 -5 M${x - 6} 162 l-2 -6 M${x + 6} 162 l2 -6 M${x + 13} 166 l5 -5`} stroke="#1b0b3a" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

function Glasses({ kind }) {
  if (kind === 'none') return null;
  const lens = (x) => {
    if (kind === 'hearts') return <path key={x} d={`M${x} 196 l-20 -20 a11 11 0 0 1 20 -10 a11 11 0 0 1 20 10z`} fill="rgba(255,90,140,.55)" stroke="#ff2a6a" strokeWidth="4" />;
    if (kind === 'stars') return <path key={x} d={`M${x} 152 l7 14 15 2 -11 10 3 15 -14 -7 -14 7 3 -15 -11 -10 15 -2z`} fill="rgba(255,220,60,.6)" stroke="#ffb300" strokeWidth="3.5" />;
    if (kind === 'shades') return <rect key={x} x={x - 24} y="162" width="48" height="28" rx="10" fill="#1b1622" />;
    if (kind === 'goggles') return <rect key={x} x={x - 22} y="160" width="44" height="32" rx="14" fill="rgba(120,220,255,.45)" stroke="#ff9f43" strokeWidth="5" />;
    return <circle key={x} cx={x} cy="176" r="20" fill="rgba(255,255,255,.15)" stroke="#5a3a1a" strokeWidth="4" />;
  };
  return (
    <g>
      {[118, 182].map(lens)}
      <path d="M140 174 Q150 168 160 174" stroke={kind === 'goggles' ? '#ff9f43' : '#1b1622'} strokeWidth="4" fill="none" />
      {kind === 'goggles' && <path d="M60 176 H96 M204 176 H240" stroke="#ff9f43" strokeWidth="6" />}
    </g>
  );
}

function Paint({ kind }) {
  switch (kind) {
    case 'freckles': return <g fill="#a8693f">{[[100, 202], [110, 208], [92, 210], [190, 202], [200, 208], [208, 210]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" />)}</g>;
    case 'stars': return <g fill="#ffcc33">{[[96, 214], [210, 150]].map(([x, y]) => <path key={x} d={`M${x} ${y - 9}l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z`} />)}</g>;
    case 'rainbow': return <g fill="none" strokeWidth="4">{['#ff5c5c', '#ffcc33', '#3cbf8a', '#3d9bff'].map((c, i) => <path key={c} d={`M${190 + i * 4} 224 a${18 - i * 4} ${18 - i * 4} 0 0 1 ${36 - i * 8} 0`} stroke={c} />)}</g>;
    case 'snowflake': return <g stroke="#3ad1ff" strokeWidth="3" strokeLinecap="round"><path d="M100 200 v24 M88 212 h24 M91 203 l18 18 M109 203 l-18 18" /></g>;
    case 'bat': return <path d="M186 214 q6 -10 12 -4 q4 -8 8 0 q6 -6 12 4 q-8 -2 -12 6 q-4 -6 -8 0 q-4 -8 -12 -6z" fill="#1b1622" />;
    case 'stripes': return <g><path d="M88 200 h22 M88 208 h22" stroke="#3d9bff" strokeWidth="4" /><path d="M190 200 h22 M190 208 h22" stroke="#ff5c5c" strokeWidth="4" /></g>;
    default: return null;
  }
}

function Earrings({ kind }) {
  if (kind === 'none') return null;
  return [62, 238].map((x) => {
    if (kind === 'hoops') return <circle key={x} cx={x} cy="222" r="12" fill="none" stroke="#ffcc33" strokeWidth="4" />;
    if (kind === 'pearls') return <circle key={x} cx={x} cy="216" r="7" fill="#fff6f0" stroke="#d8c8b8" />;
    if (kind === 'stars') return <path key={x} d={`M${x} 206l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z`} fill="#ffcc33" />;
    return <g key={x}><circle cx={x} cy="216" r="8" fill="#fff" /><circle cx={x - 3} cy="214" r="2" fill="#1b1622" /><circle cx={x + 3} cy="214" r="2" fill="#1b1622" /></g>;
  });
}

function Hat({ kind, hairColor }) {
  switch (kind) {
    case 'bow': return <g><path d="M150 60 L100 30 L104 90 Z M150 60 L200 30 L196 90 Z" fill="#ff5c8a" stroke="#c2185b" strokeWidth="3" /><circle cx="150" cy="60" r="13" fill="#ff8ab0" /></g>;
    case 'crown': return <path d="M96 84 L104 30 L126 60 L150 22 L174 60 L196 30 L204 84 Z" fill="#ffcc33" stroke="#c8962b" strokeWidth="3" />;
    case 'flowers': return <g>{[78, 104, 130, 150, 170, 196, 222].map((x, i) => <g key={x}><circle cx={x} cy={i % 2 ? 66 : 74} r="11" fill={['#ff5c8a', '#ffcc33', '#b07cff', '#ff9f43'][i % 4]} /><circle cx={x} cy={i % 2 ? 66 : 74} r="4" fill="#fff6b0" /></g>)}</g>;
    case 'beanie': return <g><path d="M62 120 Q66 36 150 32 Q234 36 238 120 Z" fill="#3d9bff" /><rect x="58" y="108" width="184" height="22" rx="10" fill="#2a7ad9" /><circle cx="150" cy="26" r="16" fill="#fff" /></g>;
    case 'witch': return <g><ellipse cx="150" cy="100" rx="120" ry="16" fill="#3a2a5a" /><path d="M96 98 L160 -10 L200 98 Z" fill="#3a2a5a" /><rect x="100" y="80" width="98" height="12" fill="#ff9f43" /></g>;
    case 'headband': return <rect x="66" y="96" width="168" height="18" rx="9" fill="#ff5c5c" />;
    case 'cat': return <g><path d="M74 96 L86 30 L124 78 Z M226 96 L214 30 L176 78 Z" fill={hairColor} /><path d="M86 84 L92 48 L112 76 Z M214 84 L208 48 L188 76 Z" fill="#ff9fc6" /></g>;
    default: return null;
  }
}

// bare: just the head (no backdrop or shoulders), for the runway model
export default function Face({ look, size = 300, bare = false, shirt = '#ff8ad8' }) {
  const hair = HAIR[look.hair] || HAIR.bob;
  const blush = look.blush;
  return (
    <svg viewBox="0 0 300 380" width={size} height={(size * 380) / 300} role="img" aria-label="Salon client">
      {!bare && <Backdrop id={look.bg} />}
      <path d={hair.back} fill={look.hairColor} />
      {/* shoulders and neck */}
      {!bare && <path d="M40 380 Q50 300 150 296 Q250 300 260 380 Z" fill={shirt} />}
      <rect x="128" y="250" width="44" height="56" rx="12" fill={look.skin} />
      {/* ears and head */}
      <circle cx="62" cy="196" r="16" fill={look.skin} />
      <circle cx="238" cy="196" r="16" fill={look.skin} />
      <ellipse cx="150" cy="180" rx="90" ry="100" fill={look.skin} />
      <Earrings kind={look.earrings} />
      <Paint kind={look.paint} />
      {blush === 'pink' && [98, 202].map((x) => <ellipse key={x} cx={x} cy="214" rx="17" ry="10" fill="#ff8ab0" opacity="0.6" />)}
      {blush === 'peach' && [98, 202].map((x) => <ellipse key={x} cx={x} cy="214" rx="17" ry="10" fill="#ffb07a" opacity="0.6" />)}
      {blush === 'hearts' && [98, 202].map((x) => <path key={x} d={`M${x} 222 l-10 -10 a6 6 0 0 1 10 -6 a6 6 0 0 1 10 6z`} fill="#ff5c8a" opacity="0.8" />)}
      <Eyes kind={look.eyes} shadow={look.shadow} />
      {/* nose and mouth */}
      <path d="M146 196 Q150 206 156 200" stroke="rgba(0,0,0,.25)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M124 228 Q150 252 176 228 Q150 238 124 228 Z" fill={look.lips === 'none' ? '#d9776a' : look.lips} stroke={look.lips === 'none' ? '#b85a4e' : 'rgba(0,0,0,.2)'} strokeWidth="2" />
      <Glasses kind={look.glasses} />
      <path d={hair.front} fill={look.hairColor} />
      {hair.extra?.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={look.hairColor} />)}
      <Hat kind={look.hat} hairColor={look.hairColor} />
    </svg>
  );
}
