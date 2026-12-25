// A picture for every game and shop. Each is the inside of a 64x64 SVG and
// sits on a colored tile (see tileSvg). Used on building signs, prompts,
// Hall of Fame tabs, lobbies, and shop screens.

const OUT = 'stroke="#1b0b3a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';

export const PLACE_ICONS = {
  // ---------- Games ----------
  'flappy-nugget': `
    <path d="M14 34c0-10 9-17 20-16 11 0 18 7 17 16-1 10-10 14-20 14-10 0-17-5-17-14z" fill="#f2b33d" ${OUT}/>
    <path d="M18 32c-8-6-12-2-11 4 4 2 8 1 11-4z" fill="#fff" ${OUT}/>
    <circle cx="40" cy="28" r="6" fill="#fff" ${OUT}/><circle cx="42" cy="28" r="2.5" fill="#1b0b3a"/>
    <path d="M50 34l8 2-8 3z" fill="#ff8a3d" ${OUT}/>`,
  'aura-maze': `
    <path d="M8 8h48v48H8z M8 22h22 M42 8v22 M20 34h36 M20 34v14 M32 46h24" fill="none" stroke="#c04dff" stroke-width="4" stroke-linecap="round"/>
    <circle cx="14" cy="15" r="3" fill="#ffd9f0"/><circle cx="26" cy="15" r="3" fill="#ffd9f0"/>
    <circle cx="48" cy="41" r="6" fill="#ffcc33" ${OUT}/>`,
  'aura-army': `
    <rect x="6" y="8" width="22" height="18" rx="4" fill="#2fbf71" ${OUT}/><text x="17" y="22" font-size="12" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">x2</text>
    <rect x="36" y="8" width="22" height="18" rx="4" fill="#ff5c8a" ${OUT}/><text x="47" y="22" font-size="12" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">-5</text>
    ${[14, 24, 34, 44, 19, 29, 39].map((x, i) => `<circle cx="${x}" cy="${i < 4 ? 42 : 52}" r="5" fill="#ffcc33" ${OUT}/>`).join('')}`,
  'fanum-tax': `
    <path d="M18 30h28l-4 26H22z" fill="#e8402f" ${OUT}/>
    ${[22, 28, 34, 40].map((x, i) => `<rect x="${x}" y="${16 + (i % 2) * 4}" width="5" height="18" fill="#ffd34d" ${OUT}/>`).join('')}
    <path d="M44 14c6-6 14-2 12 4l-6 6-8-4z" fill="#fcbc94" ${OUT}/><path d="M50 10v6 M54 12l-3 5" ${OUT}/>`,
  'splat-art': `
    <path d="M30 10c4 8 10 2 14 8s-4 8 2 14 10 2 8 10-10 4-14 10-12 2-14-4-10-2-12-10 6-8 2-14 2-10 8-10 4-8 6-4z" fill="#9b5cff" ${OUT}/>
    <circle cx="16" cy="14" r="4" fill="#ff5c8a" ${OUT}/><circle cx="52" cy="52" r="4" fill="#3cf0b4" ${OUT}/>
    <circle cx="32" cy="34" r="7" fill="#ffcc33" ${OUT}/>`,
  'black-hole-rizz': `
    <ellipse cx="32" cy="38" rx="26" ry="12" fill="#7a5cff" ${OUT}/>
    <ellipse cx="32" cy="38" rx="17" ry="7" fill="#1b0b3a"/>
    <rect x="22" y="12" width="9" height="16" fill="#fff4e0" ${OUT}/><rect x="36" y="18" width="7" height="10" fill="#ff8a3d" ${OUT}/>
    <path d="M14 22l4 4 M50 14l-4 4" ${OUT}/>`,
  'glow-up-salon': `
    <rect x="8" y="16" width="30" height="16" rx="8" fill="#ff8ad8" ${OUT}/>
    <path d="M38 18h8v12h-8z" fill="#b07cff" ${OUT}/>
    <path d="M18 32l4 18h8l-2-18z" fill="#ff8ad8" ${OUT}/>
    <path d="M50 20h6 M50 24h8 M50 28h6" stroke="#1b0b3a" stroke-width="3"/>
    <path d="M48 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffcc33" ${OUT}/>`,
  'pop-defense': `
    <ellipse cx="22" cy="20" rx="9" ry="11" fill="#ff5c5c" ${OUT}/><path d="M22 31l-2 4h4z M22 35v6" ${OUT}/>
    <path d="M44 10l3 7 7-3-4 7 7 3-7 3 4 7-7-3-3 7-3-7-7 3 4-7-7-3 7-3-4-7 7 3z" fill="#ffcc33" ${OUT}/>
    <circle cx="44" cy="20" r="4" fill="#3d9bff" ${OUT}/>
    <path d="M14 54l20-18" ${OUT}/><path d="M34 36l-7 1 6 6z" fill="#8a929e" ${OUT}/>
    <path d="M14 54l-4-1 3-3z M14 54l1 4-3-3z" fill="#3cbf8a" ${OUT}/>`,
  'tower-takeover': `
    <rect x="8" y="34" width="12" height="20" fill="#3d9bff" ${OUT}/><path d="M14 34V24l7 3-7 3" fill="#3d9bff" ${OUT}/>
    <rect x="44" y="30" width="12" height="24" fill="#ff5c5c" ${OUT}/><path d="M50 30V20l7 3-7 3" fill="#ff5c5c" ${OUT}/>
    <rect x="27" y="14" width="10" height="16" fill="#fff4e0" ${OUT}/>
    <path d="M20 40c6-8 12-10 18-12" fill="none" stroke="#3d9bff" stroke-width="3" stroke-dasharray="4 3"/>
    <path d="M38 28l-5-1 3 4z" fill="#3d9bff" ${OUT}/>`,
  'whos-sus': `
    <path d="M12 48c0-12 8-20 20-20s20 8 20 20z" fill="#d7261e" ${OUT}/>
    <circle cx="32" cy="22" r="12" fill="#e0a043" ${OUT}/>
    <path d="M24 20l6 2 M40 20l-6 2" ${OUT}/>
    <circle cx="27" cy="25" r="2" fill="#1b0b3a"/><circle cx="37" cy="25" r="2" fill="#1b0b3a"/>
    <path d="M28 31h8" ${OUT}/>
    <text x="50" y="20" font-family="Arial Black, Arial" font-weight="900" font-size="18" fill="#ffcc33" stroke="#1b0b3a" stroke-width="2" paint-order="stroke">?</text>`,
  'brain-rot-sandbox': `
    <rect x="10" y="44" width="44" height="8" rx="4" fill="#3cbf8a" ${OUT}/>
    <path d="M16 52v6 M48 52v6" ${OUT}/>
    <path d="M24 10c6-2 12 2 11 8 0 6-4 10-10 10s-9-4-8-10c0-4 3-7 7-8z" fill="#e0a043" ${OUT}/>
    <circle cx="23" cy="18" r="2" fill="#1b0b3a"/><circle cx="30" cy="17" r="2" fill="#1b0b3a"/>
    <path d="M14 22l-6-4 M35 20l7-4 M20 28l-4 8 M30 28l4 8" ${OUT}/>
    <ellipse cx="46" cy="14" rx="6" ry="7" fill="#ff5c8a" ${OUT}/><path d="M46 21v10" stroke="#1b0b3a" stroke-width="2"/>
    <path d="M12 38c4-3 8-3 12 0" fill="none" stroke="#fff4e0" stroke-width="3"/>`,
  'mega-ninja': `
    <circle cx="32" cy="32" r="20" fill="#2b2d42" ${OUT}/>
    <path d="M14 28h36v10H14z" fill="#fff4e0" ${OUT}/>
    <circle cx="25" cy="33" r="3" fill="#1b0b3a"/><circle cx="39" cy="33" r="3" fill="#1b0b3a"/>
    <path d="M16 22h32" stroke="#d7261e" stroke-width="5"/>
    <path d="M48 20l9-5v8z M48 24l9 3-6 6z" fill="#d7261e" ${OUT}/>`,
  'suggestion-box': `
    <path d="M14 30a12 12 0 0 1 12-12h12a12 12 0 0 1 12 12v16H14z" fill="#3d6bff" ${OUT}/>
    <path d="M22 32h20" stroke="#1b0b3a" stroke-width="4"/>
    <path d="M30 46v12h4V46" fill="#555" ${OUT}/>
    <path d="M50 22v-10h6v6h-6" fill="#ffcc33" ${OUT}/>
    <path d="M22 14l-4-4 M42 14l4-4 M32 10V5" stroke="#ffcc33" stroke-width="3"/>`,
  teleporter: `
    <ellipse cx="32" cy="50" rx="24" ry="8" fill="#b46bff" ${OUT}/>
    <path d="M14 48V20M50 48V20" stroke="#d6a8ff" stroke-width="4"/>
    <ellipse cx="32" cy="24" rx="16" ry="5" fill="none" stroke="#5ad8ff" stroke-width="4"/>
    <ellipse cx="32" cy="36" rx="12" ry="4" fill="none" stroke="#5ad8ff" stroke-width="3"/>
    <path d="M32 8l3 6 6 1-5 4 2 6-6-3-6 3 2-6-5-4 6-1z" fill="#ffd23d" ${OUT}/>`,
  'bus-stop': `
    <rect x="10" y="16" width="44" height="30" rx="6" fill="#ffcc00" ${OUT}/>
    <rect x="14" y="20" width="16" height="10" rx="2" fill="#bfe9ff" ${OUT}/>
    <rect x="34" y="20" width="16" height="10" rx="2" fill="#bfe9ff" ${OUT}/>
    <circle cx="20" cy="48" r="5" fill="#3a3450" ${OUT}/>
    <circle cx="44" cy="48" r="5" fill="#3a3450" ${OUT}/>`,
  'brain-rot-drop': `
    <path d="M12 14h40v40a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="#e8f4ff" ${OUT}/>
    <circle cx="22" cy="50" r="7" fill="#ff7ad8" ${OUT}/>
    <circle cx="40" cy="48" r="9" fill="#3d6bff" ${OUT}/>
    <circle cx="30" cy="36" r="6" fill="#ffd23d" ${OUT}/>
    <circle cx="32" cy="8" r="5" fill="#3cbf8a" ${OUT}/>`,
  'rizz-lemonade': `
    <path d="M8 22h48l-4-10H12z" fill="#ff7ad8" ${OUT}/>
    <rect x="12" y="22" width="40" height="30" fill="#fff" ${OUT}/>
    <path d="M26 30h12l-2 18h-8z" fill="#ffe066" ${OUT}/>
    <circle cx="42" cy="30" r="5" fill="#ffd23d" ${OUT}/>
    <path d="M10 52h44" ${OUT}/>`,
  'drip-check': `
    <circle cx="32" cy="14" r="8" fill="#e0a043" ${OUT}/>
    <path d="M22 24h20l6 30H16z" fill="#c9a0ff" ${OUT}/>
    <path d="M24 10l4-6 4 4 4-4 4 6z" fill="#ffd23d" ${OUT}/>
    <path d="M10 58h44" ${OUT}/>
    <path d="M50 8l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#ff7ad8" ${OUT}/>`,
  'block-blitz': `
    <rect x="8" y="34" width="16" height="16" rx="4" fill="#ff5c8a" ${OUT}/>
    <rect x="24" y="34" width="16" height="16" rx="4" fill="#ff5c8a" ${OUT}/>
    <rect x="24" y="18" width="16" height="16" rx="4" fill="#5a7cff" ${OUT}/>
    <rect x="40" y="34" width="16" height="16" rx="4" fill="#ffe14d" ${OUT}/>
    <rect x="40" y="18" width="16" height="16" rx="4" fill="#4be07a" ${OUT}/>
    <path d="M6 56h52" ${OUT}/>`,
  'wobble-run': `
    <ellipse cx="32" cy="32" rx="14" ry="20" fill="#ff9fe0" ${OUT}/>
    <ellipse cx="32" cy="26" rx="10" ry="7" fill="#fff" ${OUT}/>
    <circle cx="28" cy="26" r="2" fill="#1b0b3a"/><circle cx="36" cy="26" r="2" fill="#1b0b3a"/>
    <path d="M26 4l6 6 6-6" fill="#ffd23d" ${OUT}/>
    <path d="M8 56h48" ${OUT}/>`,
  'rizz-ball': `
    <circle cx="40" cy="22" r="12" fill="#f4f2f8" ${OUT}/>
    <circle cx="40" cy="22" r="4" fill="#ff7ad8"/>
    <path d="M6 48v-8l10-4h16l8 8v4z" fill="#3cb4ff" ${OUT}/>
    <circle cx="14" cy="50" r="5" fill="#1b0b3a" ${OUT}/><circle cx="34" cy="50" r="5" fill="#1b0b3a" ${OUT}/>
    <path d="M48 58V36h10" fill="none" stroke="#ff8a3d" stroke-width="4"/>`,
  'daily-rot': `
    <rect x="6" y="10" width="16" height="16" rx="3" fill="#3cbf6a" ${OUT}/>
    <rect x="24" y="10" width="16" height="16" rx="3" fill="#e8b830" ${OUT}/>
    <rect x="42" y="10" width="16" height="16" rx="3" fill="#8a8598" ${OUT}/>
    <rect x="6" y="30" width="16" height="16" rx="3" fill="#3cbf6a" ${OUT}/>
    <rect x="24" y="30" width="16" height="16" rx="3" fill="#3cbf6a" ${OUT}/>
    <rect x="42" y="30" width="16" height="16" rx="3" fill="#3cbf6a" ${OUT}/>
    <path d="M6 56h52" ${OUT}/>`,
  'munch-math': `
    <ellipse cx="32" cy="36" rx="24" ry="20" fill="#8a6cff" ${OUT}/>
    <ellipse cx="32" cy="42" rx="11" ry="7" fill="#3a1030" ${OUT}/>
    <circle cx="24" cy="28" r="5" fill="#fff" ${OUT}/><circle cx="40" cy="28" r="5" fill="#fff" ${OUT}/>
    <path d="M12 20l-2-12 10 8M52 20l2-12-10 8" fill="#8a6cff" ${OUT}/>
    <text x="50" y="62" font-size="16" font-weight="900" fill="#ffd23d" stroke="#1b0b3a" stroke-width="1">+</text>`,
  'ohio-survivors': `
    <circle cx="32" cy="34" r="12" fill="#e0a043" ${OUT}/>
    <circle cx="28" cy="31" r="2.5" fill="#1b0b3a"/><circle cx="36" cy="31" r="2.5" fill="#1b0b3a"/>
    <path d="M8 18l8 8M56 18l-8 8M8 50l8-6M56 50l-8-6" stroke="#4be07a" stroke-width="5" stroke-linecap="round"/>
    <circle cx="8" cy="18" r="5" fill="#4be07a" ${OUT}/><circle cx="56" cy="18" r="5" fill="#b06cff" ${OUT}/>
    <circle cx="8" cy="50" r="5" fill="#ff5c5c" ${OUT}/><circle cx="56" cy="50" r="5" fill="#4be07a" ${OUT}/>
    <circle cx="32" cy="34" r="20" fill="none" stroke="#ffd23d" stroke-width="3" stroke-dasharray="4 4"/>`,
  'i-spy': `
    <circle cx="26" cy="26" r="17" fill="#bfe9ff" ${OUT}/>
    <circle cx="26" cy="26" r="11" fill="#fff6b0" ${OUT}/>
    <path d="M39 39l16 16" stroke="#ffb02e" stroke-width="9" stroke-linecap="round"/>
    <path d="M39 39l16 16" ${OUT} fill="none"/>
    <text x="19" y="32" font-size="16">⭐</text>`,
  'kitty-dollhouse': `
    <path d="M8 28 L32 8 L56 28 Z" fill="#c0507a" ${OUT}/>
    <path d="M14 22 L12 10 L20 17 M50 22 L52 10 L44 17" fill="#c0507a" ${OUT}/>
    <rect x="12" y="28" width="40" height="30" fill="#ff9fc8" ${OUT}/>
    <path d="M32 28v30M12 43h40" ${OUT}/>
    <circle cx="22" cy="51" r="4" fill="#c98a4a" ${OUT}/><circle cx="42" cy="36" r="4" fill="#fff6ea" ${OUT}/>`,
  'mow-town': `
    <path d="M4 58h56" stroke="#3a8a3a" stroke-width="4"/>
    <path d="M6 58V34l18-14 18 14v24z" fill="#c8904a" ${OUT}/>
    <path d="M16 58V42h16v16" fill="#8a5a30" ${OUT}/>
    <rect x="38" y="44" width="20" height="10" rx="3" fill="#e8402f" ${OUT}/>
    <circle cx="42" cy="56" r="4" fill="#2a2433"/><circle cx="54" cy="56" r="4" fill="#2a2433"/>
    <path d="M44 44v-6h6" fill="none" stroke="#2a2433" stroke-width="3"/>`,
  'mech-mayhem': `
    <path d="M6 58h52" stroke="#3a8a3a" stroke-width="4"/>
    <path d="M8 58V30q24-16 48 0v28z" fill="#8a96a0" ${OUT}/>
    <rect x="22" y="34" width="20" height="16" rx="3" fill="#3c7ae0" ${OUT}/>
    <rect x="27" y="38" width="10" height="4" fill="#9fe8ff"/>
    <path d="M24 50v8M40 50v8" stroke="#2a2433" stroke-width="4"/>
    <path d="M18 40h-6M46 40h6" stroke="#2a2433" stroke-width="4" stroke-linecap="round"/>`,
  'mini-golf': `
    <ellipse cx="32" cy="50" rx="26" ry="8" fill="#5fd39a" ${OUT}/>
    <ellipse cx="40" cy="49" rx="5" ry="2" fill="#1b1622"/>
    <path d="M40 48V14" stroke="#fff" stroke-width="3"/>
    <path d="M40 14l13 5-13 5z" fill="#ffd23d" ${OUT}/>
    <circle cx="20" cy="45" r="5" fill="#fff" ${OUT}/>
    <circle cx="18" cy="26" r="8" fill="none" stroke="#ff4f7b" stroke-width="5"/>`,
  'monster-island': `
    <ellipse cx="32" cy="50" rx="26" ry="8" fill="#3da8ff" ${OUT}/>
    <ellipse cx="32" cy="46" rx="20" ry="6" fill="#6cc24a" ${OUT}/>
    <ellipse cx="26" cy="36" rx="11" ry="10" fill="#ff6a3d" ${OUT}/>
    <circle cx="23" cy="34" r="3" fill="#fff"/><circle cx="29" cy="34" r="3" fill="#fff"/>
    <circle cx="23.5" cy="34.5" r="1.4" fill="#1b1622"/><circle cx="29.5" cy="34.5" r="1.4" fill="#1b1622"/>
    <ellipse cx="26" cy="40" rx="3" ry="2" fill="#5a1a2a"/>
    <path d="M44 12v20" stroke="#1b1622" stroke-width="3"/>
    <ellipse cx="40" cy="32" rx="5" ry="4" fill="#1b1622"/>
    <path d="M44 12l9 4v6l-9-4z" fill="#1b1622"/>`,
  'goat-town': `
    <path d="M6 58h52" stroke="#3a8a3a" stroke-width="4"/>
    <rect x="14" y="26" width="30" height="20" rx="6" fill="#f4f0e6" ${OUT}/>
    <path d="M18 46v12M26 46v12M34 46v12M40 46v12" stroke="#1b1622" stroke-width="4" stroke-linecap="round"/>
    <rect x="38" y="16" width="16" height="16" rx="4" fill="#f4f0e6" ${OUT}/>
    <path d="M42 16l-4-8M50 16l4-8" stroke="#8a7a60" stroke-width="3" stroke-linecap="round"/>
    <circle cx="44" cy="22" r="2.4" fill="#1b1622"/><circle cx="50" cy="22" r="2.4" fill="#1b1622"/>
    <path d="M46 32l-1 6 3-3z" fill="#d8d0c0" ${OUT}/>
    <path d="M14 22c6-6 24-6 30 0" fill="#f0d060" ${OUT}/>`,
  'fanum-farm': `
    <path d="M6 58h52" stroke="#3a8a3a" stroke-width="4"/>
    <path d="M10 30 L26 18 L42 30 V58 H10 Z" fill="#e8402f" ${OUT}/>
    <path d="M20 58V42h12v16M20 42l12 16M32 42L20 58" fill="#fff6ea" ${OUT}/>
    <rect x="44" y="20" width="12" height="38" rx="2" fill="#ffd23d" ${OUT}/>
    <path d="M45 20v-8M49 20v-10M53 20v-7" stroke="#ffd23d" stroke-width="3" stroke-linecap="round"/>
    <path d="M44 24c4 3 8 3 12 0" fill="#e8402f" ${OUT}/>`,
  'garden-rot': `
    <path d="M6 50h52v8H6z" fill="#6cc24a" ${OUT}/>
    <path d="M30 50V30" stroke="#3a8a3a" stroke-width="4"/>
    <circle cx="30" cy="22" r="13" fill="#ffd23d" ${OUT}/>
    <circle cx="30" cy="22" r="6" fill="#e0a043" ${OUT}/>
    <path d="M30 38c-6 0-10-4-10-4" fill="none" stroke="#3a8a3a" stroke-width="4"/>
    <circle cx="48" cy="44" r="7" fill="#c9a0ff" ${OUT}/>
    <path d="M42 40l6-12 6 12z" fill="#e8402f" ${OUT}/>
    <circle cx="14" cy="44" r="5" fill="#5bd15b" ${OUT}/>`,
  'cat-burglar': `
    <path d="M14 50a18 18 0 0 1 36 0z" fill="#2a2a44" ${OUT}/>
    <path d="M18 30l4-16 8 10h4l8-10 4 16a14 14 0 1 1-28 0z" fill="#2a2a44" ${OUT}/>
    <path d="M18 30h28v6H18z" fill="#7a5cff" ${OUT}/>
    <circle cx="26" cy="33" r="2.5" fill="#4fe0ff"/><circle cx="38" cy="33" r="2.5" fill="#4fe0ff"/>
    <path d="M50 46c8-2 8-12 2-14" fill="none" stroke="#2a2a44" stroke-width="5" stroke-linecap="round"/>
    <path d="M10 12l3 4 5-1-3 4 2 5-5-2-4 3 1-5-4-3 5 0z" fill="#ffe14d"/>`,
  'brain-rot-snap': `
    <rect x="8" y="20" width="48" height="32" rx="6" fill="#3a3450" ${OUT}/>
    <rect x="20" y="14" width="16" height="8" rx="2" fill="#3a3450" ${OUT}/>
    <circle cx="32" cy="36" r="11" fill="#3cbf8a" ${OUT}/>
    <circle cx="32" cy="36" r="5" fill="#1b0b3a"/>
    <circle cx="48" cy="27" r="3" fill="#ffe14d"/>
    <path d="M6 8l4 4M58 8l-4 4M32 4v6" stroke="#ffe14d" stroke-width="3"/>`,
  'turf-rizz': `
    <rect x="8" y="8" width="48" height="48" rx="6" fill="#fff4e0" ${OUT}/>
    <path d="M8 30h18v-8h14v18H22v16H14a6 6 0 0 1-6-6z" fill="#ff7a5c" ${OUT}/>
    <path d="M40 40h16v10a6 6 0 0 1-6 6H36V46h4z" fill="#3d6bff" ${OUT}/>
    <path d="M40 22V14h10v12" fill="none" stroke="#ff7a5c" stroke-width="4" stroke-dasharray="4 3"/>
    <circle cx="50" cy="30" r="5.5" fill="#e0a043" ${OUT}/>`,
  'nugget-kart': `
    <path d="M8 40l6-12h24l8 8h10v8H8z" fill="#2fbf71" ${OUT}/>
    <circle cx="18" cy="46" r="7" fill="#333" ${OUT}/><circle cx="48" cy="46" r="7" fill="#333" ${OUT}/>
    <ellipse cx="26" cy="24" rx="8" ry="7" fill="#f2b33d" ${OUT}/><circle cx="29" cy="22" r="2" fill="#1b0b3a"/>`,
  'rizz-reflex': `
    <circle cx="32" cy="36" r="20" fill="#fff" ${OUT}/>
    <path d="M32 36V22 M32 36l9 6" ${OUT}/><rect x="27" y="8" width="10" height="6" rx="2" fill="#ffcc33" ${OUT}/>
    <path d="M50 10l-6 10h6l-6 10" fill="none" stroke="#ffcc33" stroke-width="4" stroke-linecap="round"/>`,
  'sus-invaders': `
    <path d="M20 20h24v8h6v14h-6v6H20v-6h-6V28h6z" fill="#3cff6a" ${OUT}/>
    <rect x="24" y="28" width="5" height="6" fill="#1b0b3a"/><rect x="35" y="28" width="5" height="6" fill="#1b0b3a"/>
    <path d="M22 54l4-6 M42 54l-4-6 M26 14l-4-6 M38 14l4-6" ${OUT}/>`,
  'ohio-crossing': `
    <rect x="4" y="22" width="56" height="22" fill="#555" ${OUT}/>
    ${[8, 20, 32, 44].map((x) => `<rect x="${x}" y="31" width="8" height="4" fill="#fff"/>`).join('')}
    <rect x="30" y="12" width="24" height="16" rx="3" fill="#ffcc00" ${OUT}/><rect x="34" y="15" width="6" height="5" fill="#bfe8ff"/><rect x="44" y="15" width="6" height="5" fill="#bfe8ff"/>
    <ellipse cx="16" cy="52" rx="7" ry="6" fill="#9fe08a" ${OUT}/>`,
  'barrel-brainrot': `
    <path d="M14 8v48 M30 8v48 M14 18h16 M14 30h16 M14 42h16" ${OUT}/>
    <circle cx="46" cy="44" r="10" fill="#c06a2b" ${OUT}/><path d="M40 40c4 2 8 2 12 0 M42 48c3 1 6 1 8 0" stroke="#7a3a12" stroke-width="2" fill="none"/>`,
  'ohio-dodge': `
    <path d="M22 26c0-8 6-12 12-12s10 4 10 10c6 0 10 4 10 10s-8 10-18 10-14-6-14-18z" fill="#ffd400" ${OUT}/>
    <path d="M44 22l10-2-8 6" fill="#ff8a00" ${OUT}/><circle cx="38" cy="20" r="2.5" fill="#1b0b3a"/>
    <path d="M14 10v10 M8 16v8 M54 50v8" stroke="#00e5ff" stroke-width="3" stroke-linecap="round"/>`,
  'block-rot': `
    <rect x="8" y="36" width="12" height="12" fill="#8bac0f" ${OUT}/><rect x="20" y="36" width="12" height="12" fill="#8bac0f" ${OUT}/>
    <rect x="20" y="24" width="12" height="12" fill="#8bac0f" ${OUT}/><rect x="32" y="36" width="12" height="12" fill="#306230" ${OUT}/>
    <rect x="44" y="36" width="12" height="12" fill="#306230" ${OUT}/><rect x="44" y="24" width="12" height="12" fill="#306230" ${OUT}/>
    <text x="32" y="16" font-size="12" font-weight="900" text-anchor="middle" fill="#1b0b3a" font-family="Arial">W</text>`,
  'mewing-memory': `
    <rect x="8" y="12" width="22" height="30" rx="4" fill="#fff" ${OUT} transform="rotate(-8 19 27)"/>
    <rect x="32" y="18" width="22" height="30" rx="4" fill="#ff8ad8" ${OUT} transform="rotate(8 43 33)"/>
    <circle cx="16" cy="24" r="2" fill="#1b0b3a"/><circle cx="23" cy="23" r="2" fill="#1b0b3a"/><path d="M16 32h8" ${OUT}/>
    <text x="43" y="40" font-size="16" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">?</text>`,
  'aura-farmer': `
    <path d="M10 30l22-18 22 18v24H10z" fill="#e8402f" ${OUT}/><rect x="24" y="36" width="16" height="18" fill="#fff4e0" ${OUT}/>
    <path d="M24 36l16 18 M40 36L24 54" stroke="#e8402f" stroke-width="2.5"/>
    <path d="M52 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd166" ${OUT}/>`,
  'brain-rot-quiz': `
    <path d="M8 14h48v28H30l-12 10v-10H8z" fill="#fff" ${OUT}/>
    <text x="32" y="36" font-size="24" font-weight="900" text-anchor="middle" fill="#008080" font-family="Arial">?</text>`,
  'sigma-snake': `
    <path d="M10 50c10 0 10-14 20-14s10 14 20 14" fill="none" stroke="#9bbc0f" stroke-width="9" stroke-linecap="round"/>
    <path d="M10 50c10 0 10-14 20-14s10 14 20 14" fill="none" stroke="#1b0b3a" stroke-width="1"/>
    <circle cx="50" cy="40" r="9" fill="#9bbc0f" ${OUT}/><circle cx="53" cy="38" r="2" fill="#1b0b3a"/>
    <rect x="20" y="10" width="10" height="8" rx="2" fill="#f2b33d" ${OUT}/>`,
  'rizz-four': `
    <rect x="6" y="10" width="52" height="44" rx="6" fill="#2f4bff" ${OUT}/>
    ${[0, 1, 2, 3].map((i) => `<circle cx="${14 + i * 12}" cy="${46 - i * 9}" r="5" fill="#ffcc33" ${OUT}/>`).join('')}
    <circle cx="26" cy="46" r="5" fill="#ff5c8a" ${OUT}/><circle cx="38" cy="46" r="5" fill="#ff5c8a" ${OUT}/>`,
  'freeze-dance': `
    <path d="M24 10v28 M12 17l24 14 M12 31l24-14" stroke="#bfe8ff" stroke-width="4" stroke-linecap="round"/>
    <path d="M44 44V18l12-4v26" fill="none" ${OUT}/><circle cx="40" cy="46" r="5" fill="#ff5c8a" ${OUT}/><circle cx="52" cy="42" r="5" fill="#ff5c8a" ${OUT}/>`,

  // ---------- Shops ----------
  'prize-booth': `
    <path d="M10 20h44v10a5 5 0 000 8v10H10V38a5 5 0 000-8z" fill="#ffcc33" ${OUT}/>
    <path d="M22 30l4-6 6 5 6-5 4 6-2 6H24z" fill="#ff5c8a" ${OUT}/>`,
  'home-shop': `
    <path d="M8 30L32 10l24 20" fill="none" ${OUT}/><path d="M14 26v28h36V26" fill="#fff4e0" ${OUT}/>
    <rect x="20" y="38" width="24" height="10" rx="3" fill="#3cbf8a" ${OUT}/><rect x="18" y="44" width="28" height="6" rx="2" fill="#2a8a5f" ${OUT}/>`,
  'pet-shop': `
    <ellipse cx="32" cy="42" rx="12" ry="10" fill="#ff9f43" ${OUT}/>
    <circle cx="16" cy="28" r="6" fill="#ff9f43" ${OUT}/><circle cx="26" cy="18" r="6" fill="#ff9f43" ${OUT}/>
    <circle cx="38" cy="18" r="6" fill="#ff9f43" ${OUT}/><circle cx="48" cy="28" r="6" fill="#ff9f43" ${OUT}/>`,
  'toy-box': `
    <rect x="10" y="30" width="44" height="26" rx="4" fill="#4f8bff" ${OUT}/><path d="M10 38h44" ${OUT}/>
    <circle cx="24" cy="22" r="9" fill="#ff5c8a" ${OUT}/><path d="M15 22h18 M24 13v18" stroke="#fff" stroke-width="2.5"/>
    <path d="M40 8l4 14h-8z" fill="#ffcc33" ${OUT}/>`,
  garage: `
    <rect x="8" y="34" width="40" height="8" rx="4" fill="#ff5c8a" ${OUT}/>
    <circle cx="16" cy="48" r="5" fill="#333" ${OUT}/><circle cx="40" cy="48" r="5" fill="#333" ${OUT}/>
    <path d="M44 10a8 8 0 00-8 11L22 35l4 4 14-14a8 8 0 0011-8l-5 5-5-1-1-5z" fill="#c9c9d6" ${OUT}/>`,
  'hall-of-fame': `
    <path d="M20 10h24v12a12 12 0 01-24 0z" fill="#ffcc33" ${OUT}/>
    <path d="M20 14h-8a8 8 0 008 10 M44 14h8a8 8 0 01-8 10" fill="none" ${OUT}/>
    <path d="M28 34h8v8h-8z" fill="#ffcc33" ${OUT}/><rect x="20" y="42" width="24" height="10" rx="2" fill="#b07c2a" ${OUT}/>`,
  'event-stage': `
    <circle cx="32" cy="24" r="14" fill="#c9c9d6" ${OUT}/>
    <path d="M22 16h20 M19 24h26 M22 32h20 M32 10v28 M24 12v24 M40 12v24" stroke="#8a8aa0" stroke-width="2"/>
    <path d="M32 6v4" ${OUT}/><path d="M10 52l10-12 M54 52L44 40" stroke="#ff5c8a" stroke-width="4" stroke-linecap="round"/>`,
};

// Mix a color toward white so dark icons still read on the tile.
function tint(hex, amount = 0.7) {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * amount));
  return `rgb(${ch.join(',')})`;
}

// A complete SVG: the icon on a rounded tile, lightly tinted with the place's color.
export function tileSvg(id, color = '#b07cff', size = 64) {
  const inner = PLACE_ICONS[id] || '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">`
    + `<rect x="2" y="2" width="60" height="60" rx="14" fill="${tint(color)}" stroke="#1b0b3a" stroke-width="3"/>`
    + `<g transform="translate(4 4) scale(.875)">${inner}</g></svg>`;
}

export const tileUrl = (id, color, size) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(tileSvg(id, color, size))}`;
