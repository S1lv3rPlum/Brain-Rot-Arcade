// Fanum Farm: the screen. Tabs for the farm, the stand, the kitchen, the
// shop and the barn. The farm is saved to the kid, and keeps going while away.
import { useEffect, useRef, useState } from 'react';
import { updateKid, watchPlayers } from '../../lib/api.js';
import { sendWater, watchWater, clearWater } from '../../lib/farmLink.js';
import { sfx } from '../../lib/sound.js';
import {
  CROPS, ANIMALS, GOODS, RECIPES, HELPERS, DECOR, CHORES, HELPER_MAX, MAX_PLOTS, MAX_ANIMALS, KEEP,
  fromSave, toSave, tick, plant, water, harvest, collect, cook, canCook, sell, fill, canFill, skipOrder,
  buyPlot, buyAnimal, hire, buyDecor, plotCost, animalCost, helperEvery, helperUpgradeCost, levelNeed,
  isReady, growth, itemInfo, chorePoints, unpaidPoints, payChores, CHORE_POINTS, CHORE_BONUS,
  publicView, friendPlots, helpsLeft, helped, friendWatered, FRIEND_WATERS, FRIEND_PAY,
} from './farm.js';

const left = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${String(s % 60).padStart(2, '0')}s`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};
const coinsFmt = (n) => (n >= 100000 ? `${Math.floor(n / 1000)}k` : n.toLocaleString());
const TABS = [['farm', '🌱', 'Farm'], ['stand', '🏪', 'Stand'], ['kitchen', '🍳', 'Kitchen'], ['shop', '🛒', 'Shop'], ['barn', '🧺', 'Barn']];

function Need({ m, needs }) {
  return (
    <span className="ff-needs">
      {Object.entries(needs).map(([id, n]) => {
        const have = m.barn[id] || 0;
        return <span key={id} className={have >= n ? 'ok' : ''}>{itemInfo(id).emoji} {Math.min(have, n)}/{n}</span>;
      })}
    </span>
  );
}

export default function FanumFarm({ kid, household, onEnd, exitRef }) {
  const model = useRef(null);
  const before = useRef(null);
  if (!model.current) {
    const now = Date.now();
    before.current = kid?.farm ? { coins: kid.farm.coins || 0, barn: Object.values(kid.farm.barn || {}).reduce((a, b) => a + b, 0) } : null;
    model.current = fromSave(kid?.farm, now);
  }
  const m = model.current;
  const [, force] = useState(0);
  const [tab, setTab] = useState('farm');
  const [panel, setPanel] = useState(() => {
    if (!m.help) return 'help';
    if (before.current && m.away > 2 * 60000) return 'away';
    return null;
  });
  const [seedFor, setSeedFor] = useState(null);
  const [toast, setToast] = useState('');
  const toastT = useRef(null);
  const say = (s) => { setToast(s); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(''), 2400); };
  const away = useRef(null);
  if (panel === 'away' && !away.current) {
    away.current = {
      coins: m.coins - before.current.coins,
      items: Object.values(m.barn).reduce((a, b) => a + b, 0) - before.current.barn,
      ready: m.plots.filter((p) => isReady(p, Date.now())).length,
    };
  }

  // the farm clock: everything moves once a second
  useEffect(() => {
    const t = setInterval(() => {
      tick(model.current, Date.now());
      const lv = model.current.log.find((e) => e.type === 'level');
      if (lv) { sfx.win(); say(`⭐ Level ${lv.level}! New stuff in the shop`); }
      if (model.current.log.some((e) => e.type === 'gift')) say('🎁 Grandma sent 10 coins to help!');
      model.current.log = [];
      force((n) => n + 1);
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // saving: a moment after anything changes, and when you leave
  const save = () => {
    const mm = model.current;
    if (!mm.dirty || !kid) return;
    mm.dirty = false;
    const fields = { farm: toSave(mm) };
    const view = publicView(mm);
    const viewJson = JSON.stringify(view);
    if (viewJson !== lastView.current) { fields.farmView = view; lastView.current = viewJson; }
    updateKid(household, kid.id, fields).catch(() => { mm.dirty = true; lastView.current = ''; });
  };
  const lastView = useRef(JSON.stringify(kid?.farmView || null));
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => { const t = setInterval(() => saveRef.current(), 2000); return () => { clearInterval(t); saveRef.current(); clearTimeout(toastT.current); }; }, []);

  // friends: who has a farm, and waterings they sent while you were away
  const [players, setPlayers] = useState(null);
  useEffect(() => watchPlayers(setPlayers), []);
  const names = Object.fromEntries((players || []).map((p) => [p.id, p.nickname]));
  const namesRef = useRef(names);
  namesRef.current = names;
  const [waters, setWaters] = useState([]);
  const kidId = kid?.id;
  useEffect(() => (kidId ? watchWater(kidId, household, setWaters) : undefined), [kidId, household]);
  const seenWater = useRef(new Set());
  useEffect(() => {
    if (!players || !kidId) return;
    const thanks = new Set();
    for (const w of waters) {
      if (seenWater.current.has(w.id)) continue;
      seenWater.current.add(w.id);
      const who = namesRef.current[w.from] || 'A friend';
      if (friendWatered(model.current, Number(w.plot), Number(w.t), who)) thanks.add(who);
      clearWater(kidId, household, w.id);
    }
    if (thanks.size) { sfx.win(); say(`💧 ${[...thanks].join(' & ')} watered your crops!`); force((n) => n + 1); }
  }, [waters, players, kidId, household]);
  const [visit, setVisit] = useState(null); // friend id
  const hidden = new Set(kid?.hidden || []);
  const farmers = (players || []).filter((p) => p.id !== kid?.id && !hidden.has(p.id) && p.farmView);
  const [sent, setSent] = useState({}); // `${friend}:${plot}` watered just now

  const act = (ok, good, bad) => {
    if (ok) { if (good) say(good); sfx.point(); } else if (bad) { say(bad); sfx.bonk(); }
    const lv = m.log.find((e) => e.type === 'level');
    if (lv) { sfx.win(); say(`⭐ Level ${lv.level}! New stuff in the shop`); }
    m.log = [];
    force((n) => n + 1);
  };
  // Exit (top corner): save the farm, and if chores earned tickets, show them
  const leave = (leaveWorld) => {
    const pts = payChores(m);
    m.dirty = true;
    save();
    if (pts > 0 || !leaveWorld) onEnd(pts); else leaveWorld();
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  useEffect(() => {
    if (!exitRef) return undefined;
    exitRef.current = (leaveWorld) => leaveRef.current(leaveWorld);
    return () => { exitRef.current = null; };
  }, [exitRef]);

  const now = Date.now();
  const doneChores = m.chores.list.filter((c) => c.have >= c.need).length;
  const fillable = m.orders.filter((o) => canFill(m, o)).length;
  const tapPlot = (i) => {
    const p = m.plots[i];
    if (!p) { setSeedFor(i); return; }
    if (isReady(p, now)) { act(harvest(m, i, now)); return; }
    if (!p.w) { act(water(m, i, now), `💧 Watered! ${CROPS[p.c].name} grows faster`); return; }
    say(`${CROPS[p.c].emoji} Ready in ${left(p.at - now)}`);
  };

  return (
    <div className="ff">
      <div className="ff-top">
        <span className="pill">🪙 {coinsFmt(m.coins)}</span>
        <span className="pill ff-lv">⭐ {m.level}<i style={{ width: `${(m.xp / levelNeed(m.level)) * 100}%` }} /></span>
        <button className="small secondary" onClick={() => setPanel('chores')}>📋 {doneChores}/3</button>
        <button className="small secondary" aria-label="Visit friends" onClick={() => setPanel('friends')}>👫</button>
        <button className="small secondary" aria-label="How to play" onClick={() => setPanel('help')}>❓</button>
      </div>

      <div className="ff-body">
        {visit && (() => {
          const f = (players || []).find((p) => p.id === visit);
          const plots = friendPlots(f?.farmView, now);
          const left5 = helpsLeft(m, visit, now);
          const waterIt = (i) => {
            const k = `${visit}:${i}`;
            const pl = plots[i];
            if (!pl) { say('Nothing planted here'); return; }
            if (pl.ready) { say(`${CROPS[pl.c].emoji} Ready! ${f.nickname} can pick it`); return; }
            if (!pl.thirsty || sent[k]) { say('💧 Already watered'); return; }
            if (left5 <= 0) { say(`You helped ${f.nickname} ${FRIEND_WATERS} times today. Thanks!`); return; }
            sendWater(visit, f.household || '', kid.id, household, i).catch(() => {});
            setSent((x) => ({ ...x, [k]: true }));
            act(helped(m, visit, Date.now()), `💧 Watered! +${FRIEND_PAY} 🪙`);
          };
          return (
            <div className="ff-farm">
              <div className="ff-visit-top">
                <b>🚜 {f?.nickname || 'Friend'}'s farm · ⭐ {f?.farmView?.lv || 1}</b>
                <button className="small" onClick={() => setVisit(null)}>Back home</button>
              </div>
              <p className="ff-visit-tip">Tap 💧 crops to water them for {f?.nickname}! ({left5} left today, +{FRIEND_PAY} 🪙 each)</p>
              {(f?.farmView?.decor || []).length > 0 && <div className="ff-decor">{f.farmView.decor.filter((d) => DECOR[d]).map((d) => <span key={d}>{DECOR[d].emoji}</span>)}</div>}
              <div className="ff-plots">
                {plots.map((pl, i) => {
                  const done = sent[`${visit}:${i}`] || pl?.w;
                  return (
                    <button key={i} className={`ff-plot ${pl?.ready ? 'ready' : ''} ${done ? 'wet' : ''}`} onClick={() => waterIt(i)} aria-label={pl ? CROPS[pl.c].name : 'Empty plot'}>
                      {!pl && <span className="ff-plus" style={{ opacity: 0.25 }}>·</span>}
                      {pl && !pl.ready && <><span style={{ fontSize: 14 + pl.growth * 18 }}>{pl.growth < 0.35 ? '🌱' : CROPS[pl.c].emoji}</span>{!done && <b className="ff-drop">💧</b>}</>}
                      {pl?.ready && <span className="ff-ripe">{CROPS[pl.c].emoji}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="ff-pen" style={{ marginTop: 12 }}>
                {(f?.farmView?.an || []).filter((a) => ANIMALS[a]).map((a, i) => <div key={i} className="ff-animal"><span className="ff-a-emoji">{ANIMALS[a].emoji}</span></div>)}
              </div>
            </div>
          );
        })()}
        {!visit && tab === 'farm' && (
          <div className="ff-farm">
            {m.decor.length > 0 && <div className="ff-decor">{m.decor.map((d) => <span key={d} title={DECOR[d].name}>{DECOR[d].emoji}</span>)}</div>}
            <div className="ff-plots">
              {m.plots.map((p, i) => {
                const ready = isReady(p, now);
                const g = growth(p, now);
                return (
                  <button key={i} className={`ff-plot ${ready ? 'ready' : ''} ${p?.w ? 'wet' : ''}`} onClick={() => tapPlot(i)} aria-label={p ? CROPS[p.c].name : 'Empty plot'}>
                    {!p && <span className="ff-plus">＋</span>}
                    {p && !ready && (
                      <>
                        <span style={{ fontSize: 14 + g * 18 }}>{g < 0.35 ? '🌱' : CROPS[p.c].emoji}</span>
                        <small>{left(p.at - now)}</small>
                        {!p.w && <b className="ff-drop">💧</b>}
                      </>
                    )}
                    {ready && <span className="ff-ripe">{CROPS[p.c].emoji}</span>}
                    {p?.by && !ready && <em>💧 {p.by}</em>}
                  </button>
                );
              })}
            </div>
            <h3 className="ff-h">Animals</h3>
            <div className="ff-pen">
              {m.animals.map((a, i) => {
                const A = ANIMALS[a.kind];
                const full = a.have >= A.cap;
                return (
                  <button key={i} className={`ff-animal ${a.have ? 'has' : ''}`} onClick={() => act(collect(m, i) > 0, null, null)} aria-label={A.name}>
                    <span className="ff-a-emoji">{A.emoji}</span>
                    <span className="ff-nest">{GOODS[A.item].emoji} {a.have}/{A.cap}</span>
                    <i className="ff-bar"><i style={{ width: full ? '100%' : `${(a.acc / A.every) * 100}%` }} /></i>
                  </button>
                );
              })}
              {m.animals.length < MAX_ANIMALS && <button className="ff-animal add" onClick={() => setTab('shop')}>＋<small>Buy more</small></button>}
            </div>
            {Object.keys(m.helpers).length > 0 && (
              <>
                <h3 className="ff-h">Your helpers</h3>
                <div className="ff-helpers">
                  {Object.entries(m.helpers).map(([id, h]) => (
                    <div key={id} className="ff-helper">
                      <span className="ff-a-emoji">{HELPERS[id].emoji}</span>
                      <b>{HELPERS[id].name}</b><small>Lv {h.lv}</small>
                      <i className="ff-bar"><i style={{ width: `${(h.acc / helperEvery(id, h.lv)) * 100}%` }} /></i>
                    </div>
                  ))}
                </div>
              </>
            )}
            {Object.keys(m.helpers).length === 0 && m.coins >= HELPERS.collector.cost && (
              <button className="ff-tip" onClick={() => setTab('shop')}>🧑‍🌾 You can hire Eggbert to collect eggs for you! Tap to go to the shop</button>
            )}
          </div>
        )}

        {!visit && tab === 'stand' && (
          <div className="ff-list">
            {m.orders.map((o) => (
              <div key={o.id} className="ff-card">
                <span className="ff-face">{o.face}</span>
                <div className="ff-card-main">
                  <b>{o.name}{o.name === 'Fanum' ? ' (loves fries)' : ''}</b>
                  <Need m={m} needs={o.want} />
                  <span>Pays 🪙 {o.pay}</span>
                </div>
                <div className="ff-card-btns">
                  <button disabled={!canFill(m, o)} onClick={() => act(fill(m, o.id, Date.now()), `🪙 +${o.pay}! ${o.name} is happy`)}>Sell</button>
                  <button className="small secondary" onClick={() => act(skipOrder(m, o.id, Date.now()))}>Not now</button>
                </div>
              </div>
            ))}
            {m.orders.length < 3 && <p className="muted ff-center">🚶 Next customer in {left(m.nextOrderAt - now)}</p>}
          </div>
        )}

        {!visit && tab === 'kitchen' && (
          <div className="ff-list">
            {Object.entries(RECIPES).map(([id, r]) => (
              <div key={id} className={`ff-card ${r.lv > m.level ? 'locked' : ''}`}>
                <span className="ff-face">{r.emoji}</span>
                <div className="ff-card-main">
                  <b>{r.name}</b>
                  {r.lv > m.level ? <span>Unlocks at level {r.lv}</span> : <Need m={m} needs={r.needs} />}
                  <span>Sells for 🪙 {r.price} · You have {m.barn[id] || 0}</span>
                </div>
                <button disabled={!canCook(m, id)} onClick={() => act(cook(m, id), `${r.emoji} Made ${r.name}!`)}>Cook</button>
              </div>
            ))}
          </div>
        )}

        {!visit && tab === 'shop' && (
          <div className="ff-list">
            <h3 className="ff-h">Land</h3>
            <div className="ff-card">
              <span className="ff-face">🟫</span>
              <div className="ff-card-main"><b>More farmland</b><span>{m.plots.length}/{MAX_PLOTS} plots</span></div>
              {m.plots.length < MAX_PLOTS && <button disabled={m.coins < plotCost(m.plots.length)} onClick={() => act(buyPlot(m), '🟫 New plot!')}>🪙 {plotCost(m.plots.length)}</button>}
            </div>
            <h3 className="ff-h">Helpers</h3>
            {Object.entries(HELPERS).map(([id, H]) => {
              const h = m.helpers[id];
              const cost = h ? helperUpgradeCost(id, h.lv) : H.cost;
              return (
                <div key={id} className={`ff-card ${H.lv > m.level ? 'locked' : ''}`}>
                  <span className="ff-face">{H.emoji}</span>
                  <div className="ff-card-main">
                    <b>{H.name}{h ? ` · Lv ${h.lv}` : ''}</b>
                    <span>{H.job}</span>
                    <span>{H.lv > m.level ? `Unlocks at level ${H.lv}` : `Works every ${left(helperEvery(id, h?.lv || 1))}${h && h.lv < HELPER_MAX ? ` → ${left(helperEvery(id, h.lv + 1))}` : ''}`}</span>
                  </div>
                  {H.lv <= m.level && (!h || h.lv < HELPER_MAX)
                    ? <button disabled={m.coins < cost} onClick={() => act(hire(m, id), h ? `${H.emoji} ${H.name} got faster!` : `${H.emoji} ${H.name} is on the job!`)}>{h ? 'Upgrade' : 'Hire'} 🪙 {coinsFmt(cost)}</button>
                    : h && <span className="pill">MAX</span>}
                </div>
              );
            })}
            <h3 className="ff-h">Animals</h3>
            {Object.entries(ANIMALS).map(([id, A]) => (
              <div key={id} className={`ff-card ${A.lv > m.level ? 'locked' : ''}`}>
                <span className="ff-face">{A.emoji}</span>
                <div className="ff-card-main">
                  <b>{A.name}</b>
                  <span>{A.lv > m.level ? `Unlocks at level ${A.lv}` : `Makes ${GOODS[A.item].emoji} every ${left(A.every)}`}</span>
                </div>
                {A.lv <= m.level && <button disabled={m.coins < animalCost(m, id) || m.animals.length >= MAX_ANIMALS} onClick={() => act(buyAnimal(m, id), `${A.emoji} Welcome to the farm!`)}>🪙 {coinsFmt(animalCost(m, id))}</button>}
              </div>
            ))}
            <h3 className="ff-h">Decorations</h3>
            <div className="ff-decor-shop">
              {Object.entries(DECOR).map(([id, D]) => (
                <button key={id} className={m.decor.includes(id) ? 'owned' : ''} disabled={m.decor.includes(id) || m.coins < D.cost} onClick={() => act(buyDecor(m, id), `${D.emoji} Looks great!`)}>
                  <span>{D.emoji}</span><small>{D.name}</small><small>{m.decor.includes(id) ? '✓ Yours' : `🪙 ${coinsFmt(D.cost)}`}</small>
                </button>
              ))}
            </div>
          </div>
        )}

        {!visit && tab === 'barn' && (
          <div className="ff-list">
            {Object.keys(m.barn).length === 0 && <p className="muted ff-center">The barn is empty. Go harvest something!</p>}
            <div className="ff-barn">
              {Object.entries(m.barn).map(([id, n]) => (
                <div key={id} className="ff-item">
                  <span>{itemInfo(id).emoji}</span><b>{n}</b><small>{itemInfo(id).name}</small>
                  <button className="small" onClick={() => act(sell(m, id, 1) > 0)}>Sell 1 · 🪙{itemInfo(id).price}</button>
                  {n > 1 && <button className="small secondary" onClick={() => act(sell(m, id, n) > 0)}>Sell all</button>}
                </div>
              ))}
            </div>
            {m.helpers.seller && <p className="muted ff-center">🧢 Stand Stan keeps {KEEP} of each thing and sells the rest.</p>}
          </div>
        )}
      </div>

      <nav className="ff-tabs">
        {TABS.map(([id, e, name]) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => { setTab(id); sfx.tap(); }}>
            <span>{e}</span>{name}{id === 'stand' && fillable > 0 && <b className="ff-badge">{fillable}</b>}
          </button>
        ))}
      </nav>

      {seedFor != null && (
        <div className="ff-sheet" onClick={() => setSeedFor(null)}>
          <div className="ff-sheet-in" onClick={(e) => e.stopPropagation()}>
            <h3>What should we plant?</h3>
            <div className="ff-seeds">
              {Object.entries(CROPS).map(([id, C]) => {
                const locked = C.lv > m.level;
                return (
                  <button key={id} disabled={locked || m.coins < C.seed} onClick={() => { const i = seedFor; setSeedFor(null); act(plant(m, i, id, Date.now())); }}>
                    <span>{locked ? '🔒' : C.emoji}</span>
                    <b>{C.name}</b>
                    <small>{locked ? `Level ${C.lv}` : `🪙 ${C.seed} · ⏱ ${left(C.grow)}`}</small>
                    {!locked && <small>Sells 🪙 {C.price}</small>}
                  </button>
                );
              })}
            </div>
            <button className="secondary" onClick={() => setSeedFor(null)}>Never mind</button>
          </div>
        </div>
      )}

      {panel && (
        <div className="ff-sheet" onClick={() => setPanel(null)}>
          <div className="ff-sheet-in" onClick={(e) => e.stopPropagation()}>
            {panel === 'help' && (
              <>
                <h2>🌱 Welcome to Fanum Farm!</h2>
                <ul className="ff-help">
                  <li><b>Tap an empty plot</b> to plant seeds. Crops grow even when you leave!</li>
                  <li><b>Tap 💧</b> to water a crop: it grows faster and you get a bonus one.</li>
                  <li><b>Tap your animals</b> to collect eggs, milk and more.</li>
                  <li><b>🏪 Stand:</b> customers pay extra for what they want.</li>
                  <li><b>🍳 Kitchen:</b> cook crops into fries, pancakes and more. They sell for lots!</li>
                  <li><b>🛒 Shop:</b> hire helpers who do the work for you, buy animals, land and decorations.</li>
                  <li><b>👫 Friends:</b> visit a friend's farm and water their crops for coins.</li>
                  <li><b>📋 Chores:</b> do 3 chores a day for arcade tickets. You get them when you tap Exit.</li>
                </ul>
                <button onClick={() => { m.help = true; m.dirty = true; setPanel(null); }}>Let's farm! 🚜</button>
              </>
            )}
            {panel === 'away' && away.current && (
              <>
                <h2>Welcome back! 👋</h2>
                <p>Your farm kept going while you were gone.</p>
                {away.current.coins > 0 && <p>🪙 Your helpers earned <b>{away.current.coins}</b> coins</p>}
                {away.current.items > 0 && <p>🧺 <b>{away.current.items}</b> new things in the barn</p>}
                {away.current.ready > 0 && <p>🌾 <b>{away.current.ready}</b> crops are ready to pick</p>}
                {m.animals.some((a) => a.have > 0) && <p>🥚 The animals have goodies for you</p>}
                <button onClick={() => setPanel(null)}>Let's go!</button>
              </>
            )}
            {panel === 'friends' && (
              <>
                <h2>👫 Visit a friend's farm</h2>
                {!players && <p className="ff-center">Looking for farms…</p>}
                {players && farmers.length === 0 && <p className="ff-center">No friends have a farm yet. Tell them about Fanum Farm!</p>}
                <div className="ff-chores">
                  {farmers.map((f) => {
                    const thirsty = friendPlots(f.farmView, now).filter((pl) => pl?.thirsty).length;
                    return (
                      <button key={f.id} className="ff-friend" onClick={() => { setVisit(f.id); setTab('farm'); setPanel(null); sfx.point(); }}>
                        <b>{f.nickname}</b><small>⭐ {f.farmView.lv || 1}</small>
                        <small>{thirsty ? `💧 ${thirsty} thirsty crop${thirsty > 1 ? 's' : ''}` : '🌿 All good'}</small>
                      </button>
                    );
                  })}
                </div>
                <button className="secondary" onClick={() => setPanel(null)}>Close</button>
              </>
            )}
            {panel === 'chores' && (
              <>
                <h2>📋 Today's chores</h2>
                <div className="ff-chores">
                  {m.chores.list.map((c) => (
                    <div key={c.id} className={c.have >= c.need ? 'done' : ''}>
                      <span>{c.have >= c.need ? '✅' : '⬜'}</span>
                      <b>{CHORES[c.id].text(c.need)}</b>
                      <small>{c.have}/{c.need}</small>
                    </div>
                  ))}
                </div>
                <p>Each chore is worth <b>{CHORE_POINTS}</b> tickets, plus <b>{CHORE_BONUS}</b> more for all three. New chores every day!</p>
                {unpaidPoints(m) > 0 && <p className="ff-ready">🎟️ {unpaidPoints(m)} tickets waiting. You'll get them when you tap <b>Exit</b>!</p>}
                {chorePoints(m) > 0 && unpaidPoints(m) === 0 && <p className="muted">You already got today's tickets. Come back tomorrow!</p>}
                <button onClick={() => setPanel(null)}>OK</button>
              </>
            )}
          </div>
        </div>
      )}

      {toast && <div className="kd-toast">{toast}</div>}
    </div>
  );
}
