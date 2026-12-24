import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import Character from '../world/Character.jsx';
import { SHOPS, BOUTIQUE } from '../config/shops.js';
import { ITEMS, SETS, SLOTS, itemById, checkBuy, setPrice, onSale } from '../config/items.js';
import { auraLevel } from '../config/catalog.js';
import { buyItem, buySet, updateKid, authMessage, claimQuest } from '../lib/api.js';
import { sfx } from '../lib/sound.js';
import PlaceIcon from '../icons/PlaceIcon.jsx';

// A shop screen: your character spins on the left (or top); tap an item to
// try it on, then buy it or wear it. 3D shop interiors come in a later update.
export default function ShopScreen({ shopId, kid, household, onExit, holiday = null, leaveLabel = 'Leave shop', leaveLeft = 12 }) {
  const shop = SHOPS.find((s) => s.id === shopId) || (shopId === BOUTIQUE.id ? BOUTIQUE : null);
  const inventory = useMemo(() => kid.inventory || [], [kid.inventory]);
  const outfit = useMemo(() => kid.outfit || {}, [kid.outfit]);
  const wallet = { tickets: kid.tickets || 0, aura: auraLevel(kid.lifetimeTickets || 0), inventory };

  // event prizes you've won show up in the Prize Booth so you can wear them
  const items = ITEMS.filter((i) => (i.shop === shopId || (i.event && shopId === 'prize-booth')) && (onSale(i, new Date(), holiday?.id) || inventory.includes(i.id)));
  const slots = SLOTS.filter((s) => items.some((i) => i.slot === s.id));
  const [slot, setSlot] = useState(slots[0]?.id);
  const [tryOn, setTryOn] = useState(null); // item id being previewed
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const selected = tryOn ? itemById(tryOn) : null;
  const preview = selected ? { ...outfit, [selected.slot]: selected.id } : outfit;
  const sets = SETS.filter((s) => s.items.some((id) => itemById(id)?.shop === shopId));

  const run = async (fn, okText) => {
    setBusy(true);
    setMsg('');
    try {
      await fn();
      if (okText) { sfx.win(); setMsg(okText); }
    } catch (e) {
      setMsg(authMessage(e));
    } finally {
      setBusy(false);
    }
  };

  // Changing clothes counts for the "Make it yours" starter quest.
  const dress = async (next) => {
    await updateKid(household, kid.id, { outfit: next });
    claimQuest(kid, 'look').catch(() => {});
  };
  const wear = (item) => run(() => dress({ ...outfit, [item.slot]: item.id }), `Wearing the ${item.name}!`);
  const takeOff = (item) => {
    const next = { ...outfit };
    delete next[item.slot];
    return run(() => dress(next), 'Taken off');
  };
  const buy = (item) => run(async () => {
    await buyItem(household, kid, item.id);
    await dress({ ...outfit, [item.slot]: item.id });
  }, `You got the ${item.name}!`);

  let action = null;
  if (selected) {
    const owned = inventory.includes(selected.id);
    const wearing = outfit[selected.slot] === selected.id;
    if (owned && wearing) action = <button className="secondary" disabled={busy} onClick={() => takeOff(selected)}>Take off</button>;
    else if (owned) action = <button disabled={busy} onClick={() => wear(selected)}>Wear it</button>;
    else {
      const v = checkBuy(selected, wallet, new Date(), holiday?.id);
      action = v.ok
        ? <button disabled={busy} onClick={() => buy(selected)}>{v.cost ? `Buy for ${v.cost.toLocaleString('en-US')} tickets` : 'Unlock'}</button>
        : <button className="secondary" disabled>{v.reason}</button>;
    }
  }

  return (
    <div className="builder">
      <div className="stage">
        <Canvas camera={{ position: [0, 1.4, 3.6], fov: 40 }} shadows>
          <color attach="background" args={[shop?.color || '#2c1460']} />
          <ambientLight intensity={0.75} />
          <directionalLight position={[3, 5, 4]} intensity={1.4} castShadow />
          <Character look={kid.character} outfit={preview} spin position={[0, -0.6, 0]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} receiveShadow>
            <circleGeometry args={[1.4, 32]} />
            <meshStandardMaterial color="#1b0b3a" transparent opacity={0.35} />
          </mesh>
        </Canvas>
        <button className="ghost small" style={{ position: 'absolute', top: 12, left: leaveLeft, background: 'rgba(27,11,58,.6)' }} onClick={onExit}>{leaveLabel}</button>
      </div>
      <div className="controls">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 className="icon-label"><PlaceIcon id={shopId} size={40} />{shop?.name}</h2>
          <span className="pill">Tickets {wallet.tickets.toLocaleString('en-US')}</span>
        </div>
        <div className="row" role="tablist" style={{ margin: '12px 0' }}>
          {slots.map((s) => (
            <button key={s.id} role="tab" aria-selected={slot === s.id} className={`chip ${slot === s.id ? 'on' : ''}`}
              onClick={() => { sfx.tap(); setSlot(s.id); }}>{s.name}</button>
          ))}
        </div>
        <div className="grid">
          {items.filter((i) => i.slot === slot).map((i) => {
            const owned = inventory.includes(i.id);
            const wearing = outfit[i.slot] === i.id;
            const tag = wearing ? 'Wearing' : owned ? 'Owned' : i.aura != null ? `Aura Lv ${i.aura}` : `${i.price.toLocaleString('en-US')} tickets`;
            return (
              <button key={i.id} className={`chip ${tryOn === i.id ? 'on' : ''}`} aria-pressed={tryOn === i.id}
                style={{ minHeight: 76, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, textAlign: 'left' }}
                onClick={() => { sfx.tap(); setTryOn(i.id); setMsg(''); }}>
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ width: 14, height: 14, borderRadius: 7, background: i.color, border: '2px solid rgba(255,255,255,.5)', flex: 'none' }} />
                  {i.name}
                </span>
                <span className="small" style={{ opacity: 0.85 }}>{tag}{i.months || i.holiday ? ' · Holiday' : ''}{i.set ? ' · Set piece' : ''}</span>
              </button>
            );
          })}
        </div>
        <div style={{ marginTop: 16, minHeight: 56 }}>
          {action || <p className="muted">Tap something to try it on.</p>}
          {msg && <p role="status" style={{ marginTop: 10 }}>{msg}</p>}
        </div>
        {sets.length > 0 && (
          <>
            <h3 style={{ marginTop: 18 }}>Outfit sets</h3>
            {sets.map((s) => {
              const p = setPrice(s, inventory);
              const done = p.missing.length === 0;
              return (
                <div key={s.id} className="panel" style={{ marginTop: 10, width: '100%' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <b>{s.name}</b>
                    <span className="small">{done ? 'Complete! Trophy earned' : `${Math.round(s.discount * 100)}% off the pieces you need`}</span>
                  </div>
                  <p className="small muted">{s.items.map((id) => itemById(id)?.name).join(', ')}</p>
                  <div className="row">
                    {!done && (
                      <button className="small" disabled={busy || wallet.tickets < p.cost}
                        onClick={() => run(async () => {
                          await buySet(household, kid, s.id);
                          const next = { ...outfit };
                          for (const id of s.items) next[itemById(id).slot] = id;
                          await dress(next);
                        }, `${s.name} complete! Check your trophies.`)}>
                        {wallet.tickets < p.cost ? `Needs ${(p.cost - wallet.tickets).toLocaleString('en-US')} more tickets` : `Buy set for ${p.cost.toLocaleString('en-US')} tickets`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
