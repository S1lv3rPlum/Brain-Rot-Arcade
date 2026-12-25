// Monster Melody Island: the screen. Your island (3D) with singing monsters,
// plus the Market, Breeding, the Monster Book and the tap-along Rhythm round.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { updateKid, watchPlayers } from '../../lib/api.js';
import { sendLike, watchLikes, clearLike } from '../../lib/islandLink.js';
import { sfx, unlockAudio, audioCtx } from '../../lib/sound.js';
import { useExitButton } from '../kit.jsx';
import {
  ELEMENTS, MONSTERS, monsterById, tier, fromSave, toSave, banked, bankFull, collect, collectAll, coinRate,
  buyMonster, buyFood, buySlot, sell, feed, feedsToLevel, breedOptions, startBreed, breedLeft, tick, hatch,
  FOOD_PACKS, slotCost, MAX_SLOTS, MAX_LEVEL, sellBack, BREED_MINUTES, rhythmNotes, judge, RHYTHM_BARS, RHYTHM_COINS,
  publicView, friendMons, like, likedToday, gotLike, LIKE_COINS, VISIT_COINS,
} from './island.js';
import { startSong, stopSong, songPos, STEP, BAR } from './song.js';
import { MonsterModel, Island, slotPos } from './MonsterArt.jsx';
import { WanderPet } from '../../world/GamePet.jsx';

const left = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
};
const els = (k) => monsterById(k)?.els.map((e) => ELEMENTS[e].emoji).join('') || '';
const TABS = [['island', '🏝️', 'Island'], ['market', '🛒', 'Market'], ['breed', '🥚', 'Breed'], ['book', '📖', 'Book'], ['rhythm', '🥁', 'Rhythm']];

function Coin({ amount, full }) {
  const g = useRef();
  useFrame(({ clock }) => { if (g.current) { g.current.rotation.y = clock.elapsedTime * 2; g.current.position.y = 2.1 + Math.sin(clock.elapsedTime * 3) * 0.06; } });
  if (amount < 5) return null;
  return (
    <group ref={g} position={[0, 2.1, 0]} scale={full ? 1.4 : 1}>
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.05, 16]} /><meshStandardMaterial color="#ffd23d" emissive="#aa7a00" emissiveIntensity={0.4} metalness={0.4} /></mesh>
    </group>
  );
}

function IslandScene({ m, selected, onPick, now, visiting = false }) {
  return (
    <>
      <color attach="background" args={['#8fd8ff']} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 10, 6]} intensity={1.2} castShadow />
      <Island slots={m.slots} />
      {m.mons.map((mon, i) => {
        const [x, z] = slotPos(i, m.mons.length);
        return (
          <group key={mon.id} position={[x, 0.05, z]} rotation={[0, Math.atan2(-x, 8 - z) * 0.6, 0]}
            onClick={(e) => { e.stopPropagation(); if (!visiting) onPick(mon.id); }}>
            <group scale={1.3}><MonsterModel k={mon.k} lv={mon.lv} /></group>
            {!visiting && <Coin amount={banked(mon, now)} full={bankFull(mon, now)} />}
            {selected === mon.id && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}><ringGeometry args={[0.55, 0.7, 24]} /><meshBasicMaterial color="#ffd23d" /></mesh>}
          </group>
        );
      })}
      {!visiting && Array.from({ length: Math.max(0, m.slots - m.mons.length) }, (_, j) => {
        const [x, z] = slotPos(m.mons.length + j, m.mons.length);
        return <mesh key={j} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.06, z]}><ringGeometry args={[0.35, 0.45, 20]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.5} /></mesh>;
      })}
    </>
  );
}

function CameraRig({ slots }) {
  useFrame(({ camera, size }) => {
    const far = (slots > 6 ? 1.4 : 1) * (size.width < size.height ? 1.55 : 1);
    camera.position.lerp({ x: 0, y: 7.5 * far, z: 9 * far }, 0.1);
    camera.lookAt(0, 0.4, 0.4);
  });
  return null;
}

// ---------- tap-along rhythm ----------
function Rhythm({ onDone, onQuit }) {
  const notes = useMemo(() => rhythmNotes().map((n) => ({ ...n, hit: 0, judged: false })), []);
  const start = useRef(null);
  const fallback = useRef(performance.now());
  const pos = () => songPos() ?? (performance.now() - fallback.current) / (STEP * 1000);
  if (start.current == null) start.current = Math.ceil((pos() + 2) / BAR) * BAR;
  const [, force] = useState(0);
  const score = useRef(0);
  const [flash, setFlash] = useState(null);
  const ended = useRef(false);
  useEffect(() => {
    let raf;
    const loop = () => {
      const p = pos();
      for (const n of notes) {
        const step = start.current + n.beat * 4;
        if (!n.judged && p - step > 0.14 / STEP) { n.judged = true; }
      }
      if (!ended.current && p > start.current + RHYTHM_BARS * BAR + 4) { ended.current = true; onDone(score.current); return; }
      force((x) => x + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const tap = (lane) => {
    const p = pos();
    let best = null; let bestMs = 1e9;
    for (const n of notes) {
      if (n.judged || n.lane !== lane) continue;
      const ms = (p - (start.current + n.beat * 4)) * STEP * 1000;
      if (Math.abs(ms) < Math.abs(bestMs)) { best = n; bestMs = ms; }
    }
    const pts = best ? judge(bestMs) : 0;
    if (best && pts) { best.judged = true; best.hit = pts; score.current += pts; sfx.tap(); }
    setFlash({ lane, pts, t: Date.now() });
  };
  const p = pos();
  const beatNow = (p - start.current) / 4;
  const count = Math.ceil(-beatNow);
  return (
    <div className="mi-rhythm">
      <div className="mi-r-top">
        <b>🥁 Tap on the beat!</b><span className="pill">⭐ {score.current}</span>
        <button className="small secondary" onClick={onQuit}>Stop</button>
      </div>
      {beatNow < 0 && <div className="mi-count">{count > 4 ? 'Get ready…' : count}</div>}
      <div className="mi-lanes">
        {[0, 1, 2].map((lane) => (
          <div key={lane} className="mi-lane">
            {notes.filter((n) => n.lane === lane && !n.hit).map((n, i) => {
              const ahead = n.beat - beatNow; // beats until it hits the line
              if (ahead > 3 || ahead < -0.6) return null;
              return <div key={i} className="mi-note" style={{ bottom: `${14 + ahead * 26}%`, opacity: n.judged ? 0.25 : 1 }}>{['🔥', '💧', '🌿'][lane]}</div>;
            })}
            <div className="mi-line" />
            {flash?.lane === lane && Date.now() - flash.t < 300 && <div className="mi-judge">{['Miss', 'Good!', 'PERFECT!'][flash.pts]}</div>}
          </div>
        ))}
      </div>
      <div className="mi-pads">
        {[0, 1, 2].map((lane) => <button key={lane} className={`mi-pad mi-pad-${lane}`} onPointerDown={(e) => { e.preventDefault(); tap(lane); }}>{['🔥', '💧', '🌿'][lane]}</button>)}
      </div>
    </div>
  );
}

export default function MonsterIsland({ kid, household, onEnd, exitRef }) {
  const model = useRef(null);
  if (!model.current) model.current = fromSave(kid?.monsters, Date.now());
  const m = model.current;
  const [, force] = useState(0);
  const [tab, setTab] = useState('island');
  const [panel, setPanel] = useState(() => (m.help ? null : 'help'));
  const [selected, setSelected] = useState(null);
  const [pickA, setPickA] = useState(null);
  const [pickB, setPickB] = useState(null);
  const [rhythmOn, setRhythmOn] = useState(false);
  const [toast, setToast] = useState('');
  const toastT = useRef(null);
  const say = (s) => { setToast(s); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(''), 2400); };
  const unpaid = useRef(0);
  const [soundOn, setSoundOn] = useState(false);
  // friends: islands to visit, and likes sent to you
  const [players, setPlayers] = useState(null);
  useEffect(() => watchPlayers(setPlayers), []);
  const [visit, setVisit] = useState(null); // friend id
  const hidden = new Set(kid?.hidden || []);
  const friends = (players || []).filter((p) => p.id !== kid?.id && !hidden.has(p.id) && p.islandView?.mons?.length);
  const friend = visit ? friends.find((p) => p.id === visit) : null;
  const friendIsland = useMemo(() => (friend ? { mons: friendMons(friend.islandView), slots: friend.islandView.slots || 6 } : null), [friend?.islandView]); // eslint-disable-line react-hooks/exhaustive-deps
  const [likes, setLikes] = useState([]);
  const kidId = kid?.id;
  useEffect(() => (kidId ? watchLikes(kidId, household, setLikes) : undefined), [kidId, household]);
  const namesRef = useRef({});
  namesRef.current = Object.fromEntries((players || []).map((p) => [p.id, p.nickname]));
  const seenLikes = useRef(new Set());
  useEffect(() => {
    if (!players || !kidId) return;
    const who = new Set();
    for (const l of likes) {
      if (seenLikes.current.has(l.id)) continue;
      seenLikes.current.add(l.id);
      gotLike(model.current); model.current.dirty = true;
      who.add(namesRef.current[l.from] || 'A friend');
      clearLike(kidId, household, l.id);
    }
    if (who.size) { sfx.win(); say(`❤️ ${[...who].join(' & ')} liked your island! +${LIKE_COINS * who.size} 🪙`); force((n) => n + 1); }
  }, [likes, players, kidId, household]);

  // the island clock
  useEffect(() => {
    const t = setInterval(() => {
      if (tick(model.current, Date.now()) === 'egg') { sfx.win(); say('🥚 An egg is ready to hatch!'); model.current.dirty = true; }
      force((n) => n + 1);
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // the song: every kind on the island sings its part
  const partsRef = useRef([]);
  const shown = friendIsland || m;
  partsRef.current = useMemo(() => {
    const best = {};
    for (const mon of shown.mons) {
      const p = monsterById(mon.k).part;
      best[p] = Math.max(best[p] || 0, mon.lv);
    }
    return Object.entries(best).map(([part, lv]) => ({ part, vol: 0.55 + lv * 0.045 }));
  }, [shown.mons.length, shown.mons.map((x) => `${x.k}${x.lv}`).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const startMusic = () => { unlockAudio(); if (audioCtx() && startSong(() => partsRef.current)) setSoundOn(true); };
  useEffect(() => { startMusic(); return () => stopSong(); }, []);

  // saving
  const save = () => {
    const mm = model.current;
    if (!mm.dirty || !kid) return;
    mm.dirty = false;
    const fields = { monsters: toSave(mm) };
    const view = publicView(mm);
    const viewJson = JSON.stringify(view);
    if (viewJson !== lastView.current) { fields.islandView = view; lastView.current = viewJson; }
    updateKid(household, kid.id, fields).catch(() => { mm.dirty = true; lastView.current = ''; });
  };
  const lastView = useRef(JSON.stringify(kid?.islandView || null));
  const saveRef = useRef(save); saveRef.current = save;
  useEffect(() => { const t = setInterval(() => saveRef.current(), 2000); return () => { clearInterval(t); saveRef.current(); clearTimeout(toastT.current); }; }, []);

  const act = (err, good) => {
    if (err) { say(err); sfx.bonk(); } else { if (good) say(good); sfx.point(); m.dirty = true; }
    force((n) => n + 1);
  };
  const leave = (goBack) => {
    m.dirty = true; save(); stopSong();
    if (unpaid.current > 0) onEnd(unpaid.current); else goBack();
  };
  useExitButton(exitRef, leave);

  const now = Date.now();
  const mon = m.mons.find((x) => x.id === selected);
  const ready = m.mons.reduce((s, x) => s + banked(x, now), 0);
  const kinds = new Set(m.mons.map((x) => x.k));

  if (rhythmOn) {
    return (
      <div className="mi" onPointerDown={() => !soundOn && startMusic()}>
        <Rhythm
          onQuit={() => setRhythmOn(false)}
          onDone={(score) => {
            setRhythmOn(false);
            const coins = score * RHYTHM_COINS;
            m.coins += coins; unpaid.current += score; m.dirty = true;
            const best = score > m.best; if (best) m.best = score;
            sfx.win();
            say(`🥁 ${score} points! +${coins} 🪙${best ? ' NEW BEST!' : ''} (tickets when you leave)`);
          }} />
      </div>
    );
  }

  return (
    <div className="mi" onPointerDown={() => !soundOn && startMusic()}>
      <div className="mi-top">
        <span className="pill">🪙 {Math.floor(m.coins).toLocaleString('en-US')}</span>
        <span className="pill">🍎 {m.food}</span>
        {!soundOn && <button className="small" onClick={startMusic}>🔊 Sound on</button>}
        <button className="small secondary" aria-label="Visit friends" onClick={() => setPanel('friends')}>👫</button>
        <button className="small secondary" aria-label="How to play" onClick={() => setPanel('help')}>❓</button>
      </div>

      {tab === 'island' && friend && (
        <div className="mi-stage">
          <Canvas shadows camera={{ position: [0, 8, 10], fov: 45 }}>
            <CameraRig slots={friendIsland.slots} />
            <IslandScene m={friendIsland} now={now} visiting onPick={() => {}} />
          </Canvas>
          <div className="mi-visit">
            <b>🎶 {friend.nickname}&apos;s island</b>
            <span className="small">❤️ {friend.islandView.likes || 0} · 📖 {friend.islandView.found || friendIsland.mons.length}/{MONSTERS.length} found · 🥁 best {friend.islandView.best || 0}</span>
            <div className="mi-card-btns">
              <button disabled={likedToday(m, friend.id, now)} onClick={() => {
                const err = like(m, friend.id, Date.now());
                if (!err) sendLike(friend.id, friend.household || '', kid.id, household).catch(() => {});
                act(err, `❤️ You liked ${friend.nickname}'s island! +${VISIT_COINS} 🪙`);
              }}>{likedToday(m, friend.id, now) ? '❤️ Liked today' : '❤️ Like'}</button>
              <button className="secondary" onClick={() => { sfx.tap(); setVisit(null); }}>🏠 Back home</button>
            </div>
          </div>
        </div>
      )}

      {tab === 'island' && !friend && (
        <div className="mi-stage">
          <Canvas shadows camera={{ position: [0, 8, 10], fov: 45 }} onPointerMissed={() => setSelected(null)}>
            <CameraRig slots={m.slots} />
            <IslandScene m={m} selected={selected} onPick={(id) => { sfx.tap(); setSelected(id); }} now={now} />
            <WanderPet kid={kid} radius={m.slots > 6 ? 4.8 : 3.1} y={0.05} scale={1.6} />
          </Canvas>
          {ready > 0 && !mon && <button className="mi-collect" onClick={() => { const c = collectAll(m, Date.now()); act(null, `+${c} 🪙 collected!`); }}>🪙 Collect all ({ready})</button>}
          {m.egg && !mon && <button className="mi-egg" onClick={() => setTab('breed')}>🥚 Egg ready!</button>}
          {mon && (() => {
            const def = monsterById(mon.k);
            const c = banked(mon, now);
            return (
              <div className="mi-card">
                <div className="mi-card-head"><b>{def.name}</b><span>{els(mon.k)}</span><span className="pill">Lv {mon.lv}</span></div>
                <div className="small">Sings: {def.part} · {coinRate(mon).toFixed(1)} 🪙 a minute{bankFull(mon, now) ? ' · FULL!' : ''}</div>
                {mon.lv < MAX_LEVEL && <div className="mi-bar"><i style={{ width: `${(mon.fed / feedsToLevel(mon.lv)) * 100}%` }} /></div>}
                <div className="mi-card-btns">
                  <button disabled={c <= 0} onClick={() => act(null, `+${collect(m, mon.id, Date.now())} 🪙`)}>🪙 {c}</button>
                  <button disabled={mon.lv >= MAX_LEVEL} onClick={() => { const r = feed(m, mon.id); act(r.err, r.level ? `⭐ ${def.name} is level ${r.level}! Sings louder!` : `Yum! ${feedsToLevel(mon.lv) - mon.fed} more to level up`); if (r.level) sfx.win(); }}>
                    🍎 Feed{mon.lv >= MAX_LEVEL ? ' (max)' : ''}
                  </button>
                  <button className="secondary" onClick={() => setPanel(`sell:${mon.id}`)}>👋</button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {tab === 'market' && (
        <div className="mi-page">
          <h3>Monsters</h3>
          <div className="mi-grid">
            {MONSTERS.filter((x) => x.els.length === 1).map((x) => (
              <button key={x.id} className="mi-shop" onClick={() => act(buyMonster(m, x.id, Date.now()), `${x.name} joined your island! 🎶`)}>
                <span className="mi-shop-emoji">{els(x.id)}</span><b>{x.name}</b>
                <span className="small">{x.price ? `${x.price} 🪙` : 'Free'} · {m.mons.filter((y) => y.k === x.id).length} on island</span>
              </button>
            ))}
          </div>
          <h3>Food</h3>
          <div className="mi-grid">
            {FOOD_PACKS.map((p) => <button key={p.food} className="mi-shop" onClick={() => act(buyFood(m, p), `+${p.food} 🍎`)}><span className="mi-shop-emoji">🍎</span><b>{p.food} food</b><span className="small">{p.price} 🪙</span></button>)}
          </div>
          <h3>Island</h3>
          <div className="mi-grid">
            <button className="mi-shop" disabled={m.slots >= MAX_SLOTS} onClick={() => act(buySlot(m), '🏝️ Your island has room for one more monster!')}>
              <span className="mi-shop-emoji">🏝️</span><b>More space</b><span className="small">{m.slots >= MAX_SLOTS ? 'Max size!' : `${slotCost(m.slots)} 🪙`} · {m.mons.length}/{m.slots} used</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'breed' && (
        <div className="mi-page">
          {m.egg && (
            <div className="mi-hatch">
              <div className="mi-big">🥚</div>
              <button onClick={() => {
                const r = hatch(m, Date.now());
                if (typeof r === 'string') { act(r); return; }
                sfx.win(); act(null, r.isNew ? `🎉 NEW MONSTER! ${monsterById(r.k).name}!` : `${monsterById(r.k).name} hatched!`);
                setTab('island');
              }}>Hatch it!</button>
            </div>
          )}
          {m.breed && !m.egg && (
            <div className="mi-hatch">
              <div className="mi-big mi-wobble">🥚</div>
              <b>Breeding… {left(breedLeft(m, now))}</b>
              <div className="small">{monsterById(m.mons.find((x) => x.id === m.breed.a)?.k)?.name} + {monsterById(m.mons.find((x) => x.id === m.breed.b)?.k)?.name}</div>
            </div>
          )}
          {!m.breed && !m.egg && (
            <>
              <p className="small">Pick two monsters. Monsters with different elements can make a brand new kind!</p>
              <div className="mi-grid">
                {m.mons.map((x) => (
                  <button key={x.id} className={`mi-shop ${pickA === x.id || pickB === x.id ? 'on' : ''}`}
                    onClick={() => {
                      sfx.tap();
                      if (pickA === x.id) { setPickA(pickB); setPickB(null); } else if (pickB === x.id) setPickB(null);
                      else if (pickA == null) setPickA(x.id); else setPickB(x.id);
                    }}>
                    <span className="mi-shop-emoji">{els(x.k)}</span><b>{monsterById(x.k).name}</b><span className="small">Lv {x.lv}</span>
                  </button>
                ))}
              </div>
              {pickA != null && pickB != null && (() => {
                const a = m.mons.find((x) => x.id === pickA); const b = m.mons.find((x) => x.id === pickB);
                const opts = breedOptions(a.k, b.k);
                return (
                  <div className="mi-breed-box">
                    <b>Might make:</b>
                    {opts.map((o) => (
                      <div key={o.k} className="small">{m.seen.includes(o.k) ? `${els(o.k)} ${monsterById(o.k).name}` : `❓ A new ${els(o.k)} monster!`} · {Math.round(o.chance * 100)}% · {BREED_MINUTES[tier(o.k)]} min</div>
                    ))}
                    <button onClick={() => { const err = startBreed(m, pickA, pickB, Date.now()); act(err, '💕 Breeding started!'); if (!err) { setPickA(null); setPickB(null); } }}>💕 Breed!</button>
                  </div>
                );
              })()}
            </>
          )}
        </div>
      )}

      {tab === 'book' && (
        <div className="mi-page">
          <p className="small">{m.seen.length}/{MONSTERS.length} monsters found</p>
          <div className="mi-grid">
            {MONSTERS.map((x) => {
              const seen = m.seen.includes(x.id);
              return (
                <div key={x.id} className={`mi-shop mi-book ${seen ? '' : 'mi-unseen'}`}>
                  <span className="mi-shop-emoji">{els(x.id)}</span>
                  <b>{seen ? x.name : '???'}</b>
                  <span className="small">{seen ? `Sings ${x.part}${kinds.has(x.id) ? ' · on island' : ''}` : x.els.length === 1 ? 'In the Market' : `Breed ${x.els.map((e) => ELEMENTS[e].name).join(' + ')}`}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'rhythm' && (
        <div className="mi-page" style={{ textAlign: 'center' }}>
          <div className="mi-big">🥁</div>
          <p>Your monsters play, and you tap along to the beat!</p>
          <p className="small">Perfect taps = 2 points, good = 1. Each point is {RHYTHM_COINS} 🪙, and points turn into arcade tickets when you leave.</p>
          <p className="small">Best: ⭐ {m.best}</p>
          <button onClick={() => { startMusic(); setRhythmOn(true); }}>▶ Start</button>
        </div>
      )}

      <div className="mi-tabs ff-tabs">
        {TABS.map(([id, emoji, name]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => { sfx.tap(); setTab(id); setSelected(null); if (id !== 'island') setVisit(null); }}>
            <span>{emoji}</span>{name}{id === 'breed' && m.egg ? ' !' : ''}
          </button>
        ))}
      </div>

      {toast && <div className="mi-toast">{toast}</div>}

      {panel === 'help' && (
        <div className="mi-panel" onClick={() => { m.help = true; m.dirty = true; setPanel(null); }}>
          <div className="mi-panel-box" onClick={(e) => e.stopPropagation()}>
            <h2>🎶 Monster Melody Island</h2>
            <ul>
              <li>Every monster sings its own part of the song. More kinds = a fuller song!</li>
              <li>Monsters make 🪙 coins, even while you're away. Tap one to collect.</li>
              <li>Feed 🍎 monsters to level them up: they make more coins and sing louder.</li>
              <li>🥚 Breed two monsters to hatch new ones. Mix elements (🔥💧🌿💨🪨) for new kinds, and find all {MONSTERS.length}!</li>
              <li>🥁 Tap along in Rhythm for coins and arcade tickets.</li>
              <li>👫 Visit friends&apos; islands to hear their songs and leave a ❤️ like!</li>
            </ul>
            <button onClick={() => { m.help = true; m.dirty = true; setPanel(null); startMusic(); }}>Let&apos;s go!</button>
          </div>
        </div>
      )}
      {panel === 'friends' && (
        <div className="mi-panel" onClick={() => setPanel(null)}>
          <div className="mi-panel-box" onClick={(e) => e.stopPropagation()}>
            <h3>👫 Visit friends&apos; islands</h3>
            <p className="small">Hear their monsters sing, and leave a ❤️ like (once a day each). You get {VISIT_COINS} 🪙 and they get {LIKE_COINS} 🪙!</p>
            {players == null && <p className="small">Looking…</p>}
            {players != null && friends.length === 0 && <p className="small">No friends have an island yet. Tell them to play Monster Melody Island!</p>}
            {friends.map((f) => (
              <button key={f.id} className="mi-shop" style={{ width: '100%', marginBottom: 6 }} onClick={() => { sfx.tap(); setVisit(f.id); setTab('island'); setSelected(null); setPanel(null); }}>
                <b>{f.nickname}{likedToday(m, f.id, now) ? ' ❤️' : ''}</b>
                <span className="small">{f.islandView.mons.length} monsters · ❤️ {f.islandView.likes || 0} · {f.islandView.mons.slice(0, 8).map((x) => els(x.k)).join(' ')}</span>
              </button>
            ))}
            <button className="secondary" onClick={() => setPanel(null)}>Close</button>
          </div>
        </div>
      )}
      {panel?.startsWith('sell:') && (() => {
        const id = Number(panel.slice(5)); const x = m.mons.find((y) => y.id === id);
        if (!x) return null;
        return (
          <div className="mi-panel" onClick={() => setPanel(null)}>
            <div className="mi-panel-box" onClick={(e) => e.stopPropagation()}>
              <h3>Say bye to {monsterById(x.k).name}?</h3>
              <p className="small">It goes to live on a happy island far away. You get {sellBack(x)} 🪙.</p>
              <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
                <button onClick={() => { const err = sell(m, id); act(err, `Bye ${monsterById(x.k).name}! +${sellBack(x)} 🪙`); setSelected(null); setPanel(null); }}>Bye bye 👋</button>
                <button className="secondary" onClick={() => setPanel(null)}>Keep it</button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
