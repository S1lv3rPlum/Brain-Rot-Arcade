// Kitty Dollhouse (cozy 2020s dollhouse-app style): a big cut-away house in
// candy colors, an elevator up the middle, cats with wishes, a Sneaky Kitty.
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/sound.js';
import { updateKid } from '../../lib/api.js';
import {
  W, H, ELEV_X, ELEV_W, FLOOR_Y, ROOM_H, ROOMS, WISHES, BREEDS, NAMES, MAX_CATS,
  fromSave, toSave, step, goTo, goToRoom, arrived, girlRoom, petCat, grant, findSneaky, adopt, adoptCost, moveCatTo, roomMid,
} from './house.js';
import { CatArt, GirlArt } from './Art.jsx';
import { ACTIVITY_FOR } from './MoreActivities.jsx';

const top = (f) => FLOOR_Y[f] - ROOM_H;
const E = (props) => <text textAnchor="middle" fontSize={props.s || 34} x={props.x} y={props.y} style={{ pointerEvents: 'none' }}>{props.e}</text>;

// Furniture for each room (drawn behind the cats).
function Furniture({ id }) {
  const r = ROOMS[id];
  const fy = FLOOR_Y[r.floor];
  switch (id) {
    case 'kitchen': return (<g>
      <rect x={r.x0 + 6} y={fy - 62} width={110} height={50} rx="6" fill="#fff" stroke="#e08aa8" strokeWidth="3" />
      <rect x={r.x0 + 14} y={fy - 52} width={40} height={30} rx="4" fill="#3a2a3a" /><E e="🔥" x={r.x0 + 34} y={fy - 28} s={16} />
      <rect x={r.x1 - 50} y={fy - 128} width={42} height={116} rx="8" fill="#bfe9ff" stroke="#7ab0d8" strokeWidth="3" />
      <E e="🧁" x={r.x0 + 90} y={fy - 68} s={26} /><E e="🍪" x={r.x0 + 30} y={fy - 100} s={22} /><E e="🫖" x={r.x0 + 70} y={fy - 100} s={22} />
    </g>);
    case 'garage': return (<g>
      <rect x={r.x0 + 8} y={top(r.floor) + 20} width={r.x1 - r.x0 - 16} height={30} fill="#c8d2dc" />
      <E e="🚗" x={r.x0 + 90} y={fy - 14} s={70} /><E e="🧰" x={r.x1 - 30} y={fy - 14} s={30} /><E e="🛞" x={r.x1 - 24} y={fy - 60} s={26} />
    </g>);
    case 'craft': return (<g><E e="🎨" x={r.x0 + 150} y={fy - 30} s={46} /><E e="🧺" x={r.x0 + 40} y={fy - 12} s={34} /><E e="✂️" x={r.x0 + 90} y={fy - 90} s={22} /><E e="🖍️" x={r.x0 + 120} y={fy - 90} s={22} /><rect x={r.x0 + 70} y={fy - 84} width={80} height={6} fill="#c89060" /></g>);
    case 'music': return (<g><E e="🎹" x={r.x0 + 60} y={fy - 14} s={56} /><E e="🥁" x={r.x0 + 140} y={fy - 14} s={40} /><E e="🔊" x={r.x1 - 20} y={fy - 14} s={30} /><E e="🎸" x={r.x1 - 26} y={fy - 80} s={30} /></g>);
    case 'spa': return (<g><E e="🛁" x={r.x0 + 70} y={fy - 10} s={64} /><E e="🧴" x={r.x1 - 30} y={fy - 70} s={24} /><E e="🧽" x={r.x1 - 60} y={fy - 70} s={22} /><rect x={r.x1 - 80} y={fy - 64} width={70} height={6} fill="#9fd8d0" /><E e="🪞" x={r.x1 - 40} y={top(r.floor) + 60} s={30} /></g>);
    case 'bedroom': return (<g><E e="🛏️" x={r.x0 + 80} y={fy - 10} s={74} /><E e="💡" x={r.x1 - 30} y={fy - 50} s={26} /><rect x={r.x1 - 44} y={fy - 40} width={28} height={30} fill="#c98fb5" /><E e="🧸" x={r.x0 + 150} y={fy - 14} s={26} /><E e="⭐" x={r.x0 + 40} y={top(r.floor) + 40} s={18} /></g>);
    case 'garden': return (<g><E e="🌳" x={r.x0 + 30} y={fy - 10} s={70} /><E e="🌷" x={r.x0 + 110} y={fy - 8} s={28} /><E e="🌻" x={r.x0 + 150} y={fy - 8} s={34} /><E e="🌼" x={r.x1 - 140} y={fy - 8} s={26} /><E e="🪴" x={r.x1 - 90} y={fy - 8} s={30} /><E e="🦋" x={r.x1 - 40} y={top(r.floor) + 60} s={24} /><E e="☀️" x={r.x1 - 30} y={top(r.floor) + 30} s={30} /></g>);
    default: return null;
  }
}

const SNEAKY_HIDE = { cupboard: '🗄️', pot: '🍲', box: '📦', tire: '🛞', basket: '🧺', easel: '🖼️', drum: '🥁', speaker: '🔊', tub: '🛁', towels: '🧺', pillow: '🛏️', closet: '🚪', bush: '🌳', flowerpot: '🪴', 'watering can': '🪣' };

export default function KittyDollhouse({ kid, household, onEnd }) {
  const model = useRef(null);
  if (!model.current) model.current = fromSave(kid?.dollhouse);
  const m = model.current;
  const [, force] = useState(0);
  const [act, setAct] = useState(null); // { catId, room }
  const [panel, setPanel] = useState(m.seenHelp ? null : 'help'); // 'help' | 'adopt' | { breed, names }
  const [toast, setToast] = useState('');
  const pending = useRef(null);
  const toastT = useRef(null);
  const say = (s) => { setToast(s); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(''), 2600); };

  // saving: a moment after anything changes, and when you leave
  const save = () => { if (!m.dirty || !kid) return; m.dirty = false; updateKid(household, kid.id, { dollhouse: toSave(m) }).catch(() => { m.dirty = true; }); };
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => { const t = setInterval(() => saveRef.current(), 1500); return () => { clearInterval(t); saveRef.current(); clearTimeout(toastT.current); }; }, []);

  // the house runs on its own clock
  const actOpen = useRef(false);
  actOpen.current = !!act || !!panel;
  useEffect(() => {
    let raf; let last = performance.now(); let frame = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!actOpen.current) {
        for (const e of step(m, dt)) if (e === 'ding') sfx.point();
        const p = pending.current;
        if (p && arrived(m) && girlRoom(m) === p.room) { pending.current = null; setAct(p); }
      }
      if (++frame % 2 === 0) force((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [m]);

  const svg = useRef();
  const toHouse = (e) => {
    const pt = svg.current.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.current.getScreenCTM().inverse());
  };
  const tapHouse = (e) => {
    const p = toHouse(e);
    const f = FLOOR_Y.findIndex((y) => p.y <= y && p.y >= y - ROOM_H);
    if (f < 0) return;
    if (Math.abs(p.x - ELEV_X) < ELEV_W / 2) { goTo(m, f, ELEV_X); return; }
    pending.current = null;
    goTo(m, f, Math.max(30, Math.min(450, p.x)));
  };
  const tapCat = (c, e) => {
    e.stopPropagation();
    if (c.wish) {
      const room = WISHES[c.wish].room;
      if (c.room !== room) moveCatTo(c, room, roomMid(room) + 50);
      goToRoom(m, room, roomMid(room) - 20);
      pending.current = { catId: c.id, room };
      say(`${c.name} ${WISHES[c.wish].say} Off to the ${ROOMS[room].name}!`);
      sfx.tap();
      return;
    }
    if (petCat(m, c)) { sfx.point(); say(`${c.name} purrs 💕`); } else say(`${c.name} is happy!`);
  };
  const tapSneaky = (e) => {
    e.stopPropagation();
    if (findSneaky(m)) { sfx.win(); say('You found the Sneaky Kitty! +5 ❤️'); }
  };
  const finishAct = () => {
    const c = m.cats.find((x) => x.id === act.catId);
    if (c) grant(m, c);
    setAct(null);
  };
  const leave = () => { save(); onEnd(Math.min(100, m.earned)); };

  const wishing = m.cats.filter((c) => c.wish);
  const actCat = act && m.cats.find((x) => x.id === act.catId);
  const Activity = act && ACTIVITY_FOR[act.room];
  const gl = m.girl;
  const sn = m.sneaky;
  const snFloor = ROOMS[sn.room].floor;

  return (
    <div className="kd">
      <div className="kd-top">
        <span className="pill">❤️ {m.hearts}</span>
        <span className="pill">🐱 {m.cats.length}</span>
        <button className="small secondary" aria-label="How to play" onClick={() => setPanel('help')}>❓</button>
        <button className="small" onClick={() => setPanel('adopt')}>🐾 Adopt</button>
        <button className="small secondary" onClick={leave}>Done</button>
      </div>
      <div className="kd-wishes">
        {wishing.length
          ? wishing.map((c) => <button key={c.id} className="kd-wish-chip" onClick={(e) => tapCat(c, e)}>{WISHES[c.wish].emoji} {c.name} ▶</button>)
          : <span>Tap a cat to pet it. Find the Sneaky Kitty! 👀</span>}
      </div>
      <svg ref={svg} className="kd-house" viewBox={`0 0 ${W} ${H}`} onPointerDown={tapHouse} role="img" aria-label="The dollhouse">
        <defs>
          <linearGradient id="kd-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe9ff" /><stop offset="1" stopColor="#ffe3f4" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#kd-sky)" />
        <rect x="0" y={FLOOR_Y[0] + 8} width={W} height={H} fill="#7ccf4a" />
        {/* house frame */}
        <rect x="10" y={top(3) - 6} width={W - 20} height={FLOOR_Y[0] - top(3) + 14} rx="14" fill="#ff9fc8" stroke="#c0507a" strokeWidth="4" />
        <path d={`M4 ${top(3) + 2} Q240 ${top(3) - 30} 476 ${top(3) + 2}`} fill="none" stroke="#c0507a" strokeWidth="6" />
        {Object.entries(ROOMS).map(([id, r]) => (
          <g key={id}>
            <rect x={r.x0} y={top(r.floor)} width={r.x1 - r.x0} height={ROOM_H} fill={r.wall} />
            {id !== 'garden' && Array.from({ length: 5 }, (_, i) => <circle key={i} cx={r.x0 + 20 + i * 40} cy={top(r.floor) + 16} r="4" fill="#fff" opacity="0.6" />)}
            <rect x={r.x0} y={FLOOR_Y[r.floor] - 10} width={r.x1 - r.x0} height={12} fill={r.floorC} />
            <Furniture id={id} />
            <text x={r.x0 + 8} y={top(r.floor) + 34} fontSize="13" fontWeight="800" fill="#6a3a5a" style={{ pointerEvents: 'none' }}>{r.name}</text>
          </g>
        ))}
        {/* elevator */}
        <rect x={ELEV_X - ELEV_W / 2} y={top(3)} width={ELEV_W} height={FLOOR_Y[0] - top(3)} fill="#8a6cff" opacity="0.25" />
        {FLOOR_Y.map((y, f) => <circle key={f} cx={ELEV_X} cy={y - ROOM_H + 14} r="7" fill={Math.abs(m.elev.y - y) < 2 ? '#ffd23d' : '#fff'} stroke="#5a3a8a" strokeWidth="2" />)}
        <g transform={`translate(${ELEV_X - ELEV_W / 2 + 3} ${m.elev.y - 132})`}>
          <rect width={ELEV_W - 6} height="132" rx="6" fill="#ffd9f0" stroke="#8a4fe0" strokeWidth="3" />
          <line x1={(ELEV_W - 6) / 2} y1="0" x2={(ELEV_W - 6) / 2} y2="132" stroke="#8a4fe0" strokeWidth="2" opacity={gl.riding ? 0.2 : 0.8} />
        </g>
        {/* sneaky kitty peeking from her hiding spot */}
        <g onPointerDown={tapSneaky} style={{ cursor: 'pointer' }}>
          {sn.found > 0
            ? <><CatArt breed="gray" mood="happy" size={50} x={sn.x - 25} y={FLOOR_Y[snFloor] - 60} bow="#ff7ad8" /><text x={sn.x} y={FLOOR_Y[snFloor] - 66} textAnchor="middle" fontSize="14" fontWeight="900" fill="#c0507a">Found me!</text></>
            : <>
              <clipPath id="kd-peek"><rect x={sn.x - 30} y={FLOOR_Y[snFloor] - 80} width="60" height="27" /></clipPath>
              <g clipPath="url(#kd-peek)"><CatArt breed="gray" size={44} x={sn.x - 22} y={FLOOR_Y[snFloor] - 74 + Math.sin(m.t * 2) * 2} bow="#ff7ad8" /></g>
              <E e={SNEAKY_HIDE[sn.spot] || '📦'} x={sn.x} y={FLOOR_Y[snFloor] - 10} s={44} />
            </>}
        </g>
        {/* cats */}
        {m.cats.map((c) => {
          const fy = FLOOR_Y[ROOMS[c.room].floor];
          const bob = c.happy > 0 ? Math.abs(Math.sin(m.t * 8 + c.id)) * -5 : 0;
          return (
            <g key={c.id} onPointerDown={(e) => tapCat(c, e)} style={{ cursor: 'pointer', opacity: c.poof > 0 ? 1 - c.poof * 2 : 1 }}>
              <CatArt breed={c.breed} mood={c.happy > 0 ? 'happy' : 'idle'} size={52} flip={c.facing < 0} x={c.x - 26} y={fy - 60 + bob} />
              {c.wish && (
                <g transform={`translate(${c.x + 16} ${fy - 84 + Math.sin(m.t * 4 + c.id) * 3})`}>
                  <ellipse rx="19" ry="16" fill="#fff" stroke="#8a4fe0" strokeWidth="2.5" />
                  <circle cx="-12" cy="16" r="3.5" fill="#fff" stroke="#8a4fe0" strokeWidth="2" />
                  <text y="7" textAnchor="middle" fontSize="20">{WISHES[c.wish].emoji}</text>
                </g>
              )}
              {c.happy > 0 && !c.wish && <text x={c.x} y={fy - 66 + bob} textAnchor="middle" fontSize="14">💕</text>}
            </g>
          );
        })}
        {/* the girl */}
        <GirlArt size={44} walking={gl.walking} facing={gl.facing} t={m.t} x={gl.x - 22} y={gl.y - 82} />
        {m.floaters.map((f, i) => <text key={i} x={f.x} y={f.y - (1.2 - f.t) * 40} textAnchor="middle" fontSize="18" fontWeight="900" fill="#e0306a" opacity={Math.min(1, f.t * 2)}>{f.text}</text>)}
      </svg>
      {toast && <div className="kd-toast">{toast}</div>}

      {Activity && actCat && <Activity cat={actCat} onDone={finishAct} onCancel={() => setAct(null)} />}

      {panel === 'help' && (
        <div className="kd-panel">
          <div className="kd-panel-top"><b>How to play</b><span /></div>
          <div className="kd-help">
            <p><i>💭</i><span>When a cat has a <b>thought bubble</b>, it wants something. Tap the cat (or its name at the top)!</span></p>
            <p><i>🚶‍♀️</i><span>You both walk to the right room, and a little game opens. Follow the words at the top.</span></p>
            <p><i>❤️</i><span>Happy cats give you <b>hearts</b>. Tap a cat with no bubble to pet it.</span></p>
            <p><i>👀</i><span>The <b>Sneaky Kitty</b> hides somewhere in the house. Look for little gray ears peeking out!</span></p>
            <p><i>🐾</i><span>Use hearts to <b>adopt</b> more cats. Tap a room or the elevator to go anywhere.</span></p>
          </div>
          <button onClick={() => { if (!m.seenHelp) { m.seenHelp = true; m.dirty = true; } setPanel(null); }}>Let&apos;s play! 🐱</button>
        </div>
      )}
      {panel === 'adopt' && (
        <div className="kd-panel">
          <div className="kd-panel-top"><b>Adopt a kitty</b><span className="pill">❤️ {m.hearts}</span><button className="small secondary" onClick={() => setPanel(null)}>✕</button></div>
          {m.cats.length >= MAX_CATS && <p style={{ margin: 0 }}>Your house is full of cats! 😻</p>}
          <div className="kd-breeds">
            {Object.entries(BREEDS).map(([id, b]) => {
              const cost = adoptCost(m, id);
              const can = m.hearts >= cost && m.cats.length < MAX_CATS;
              return (
                <button key={id} className="kd-breed" disabled={!can} onClick={() => {
                  const used = new Set(m.cats.map((c) => c.name));
                  const free = NAMES.filter((n) => !used.has(n)).sort(() => Math.random() - 0.5).slice(0, 3);
                  setPanel({ breed: id, names: free });
                }}>
                  <CatArt breed={id} size={64} />
                  <b>{b.name}</b>
                  <small>❤️ {cost}</small>
                </button>
              );
            })}
          </div>
          <p className="small" style={{ margin: 0, opacity: 0.8 }}>Earn hearts by making cats happy and finding the Sneaky Kitty.</p>
        </div>
      )}
      {panel?.breed && (
        <div className="kd-panel">
          <div className="kd-panel-top"><b>Name your {BREEDS[panel.breed].name}!</b><button className="small secondary" onClick={() => setPanel('adopt')}>←</button></div>
          <CatArt breed={panel.breed} mood="happy" size={140} />
          <div className="kd-names">
            {panel.names.map((n) => (
              <button key={n} onClick={() => {
                const c = adopt(m, panel.breed, n);
                if (c) { sfx.win(); say(`Welcome home, ${n}! 🏠`); }
                setPanel(null);
              }}>{n}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
