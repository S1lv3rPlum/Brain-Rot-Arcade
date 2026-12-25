// Your pet's panel in the world: level, XP, care, tricks and accessories.
import { useEffect, useState } from 'react';
import {
  petById, petLevel, PET_LEVELS, PET_MAX, PET_TRICKS, PET_ACCESSORIES, TREAT_MINUTES, MAX_PATS, buddyBonus, ownsStuff,
} from '../config/stuff.js';
import { dayKey } from '../lib/periods.js';
import UiIcon from '../icons/UiIcon.jsx';

export default function PetSheet({ kid, petId, petXp, onGive, onTrick, onAcc, onClose }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const pet = petById(petId);
  if (!pet) return null;
  const e = petXp?.[petId] || { xp: 0 };
  const lv = petLevel(e.xp);
  const name = kid.petNames?.[petId] || pet.name;
  const lo = PET_LEVELS[lv - 1]; const hi = PET_LEVELS[lv];
  const today = dayKey();
  const treatLeft = Math.max(0, (e.treatAt || 0) + TREAT_MINUTES * 60000 - Date.now());
  const patsLeft = MAX_PATS - (e.day === today ? e.pats || 0 : 0);
  const cared = e.care === today;
  const bonus = buddyBonus(lv);
  const owned = PET_ACCESSORIES.filter((a) => ownsStuff(kid.inventory, 'petacc', a.id));
  return (
    <div className="sheet pet-sheet" style={{ top: 70, bottom: 'auto' }}>
      <div className="title" style={{ width: '100%', textAlign: 'center' }}>🐾 {name} · Level {lv}</div>
      <div className="st-row" style={{ width: '100%' }}><span>{lv >= PET_MAX ? 'Max level! ✨' : `${e.xp - lo} / ${hi - lo} XP to level ${lv + 1}`}</span></div>
      <div className="st-bar" style={{ width: '100%' }}><i style={{ width: `${lv >= PET_MAX ? 100 : ((e.xp - lo) / (hi - lo)) * 100}%`, background: '#ffd23d' }} /></div>
      <div className="small" style={{ width: '100%' }}>
        {bonus ? `🎟️ Game buddy: +${Math.round(bonus * 100)}% tickets when ${name} plays with you!` : `At level 3, ${name} earns you bonus tickets in games.`}
      </div>
      <div className="pet-care">
        <button className="chip" disabled={treatLeft > 0} onClick={() => onGive('treat')}>🍖 Treat{treatLeft > 0 ? ` (${Math.ceil(treatLeft / 60000)}m)` : ' +8'}</button>
        <button className="chip" disabled={patsLeft <= 0} onClick={() => onGive('pat')}>🤚 Pat{patsLeft > 0 ? ' +2' : ' (tomorrow)'}</button>
        <button className="chip" disabled={cared} onClick={() => onGive('care')}>📅 Daily care{cared ? ' ✓' : ' +25'}</button>
      </div>
      <div className="small" style={{ width: '100%' }}>🎮 Games with {name} out: +10 XP · 🚶 Walks: +1 XP every few steps</div>
      <b style={{ width: '100%' }}>Tricks</b>
      <div className="pet-tricks">
        {PET_TRICKS.map((t) => (
          <button key={t.lv} className="chip" disabled={t.lv > lv} onClick={() => onTrick(t.lv)}>
            <span className="emote-emoji">{t.lv > lv ? '🔒' : t.emoji}</span>{t.lv > lv ? `Lv ${t.lv}` : t.name}
          </button>
        ))}
      </div>
      <b style={{ width: '100%' }}>Accessory</b>
      {owned.length === 0
        ? <div className="small" style={{ width: '100%' }}>Get bows, hats, capes and crowns for {name} at the Pet Shop!</div>
        : (
          <div className="pet-tricks">
            <button className={`chip ${!e.acc ? 'on' : ''}`} onClick={() => onAcc(null)}>None</button>
            {owned.map((a) => <button key={a.id} className={`chip ${e.acc === a.id ? 'on' : ''}`} onClick={() => onAcc(a.id)}>{a.name}</button>)}
          </div>
        )}
      <button className="chip icon-label" onClick={onClose}><UiIcon name="close" size={22} />Close</button>
    </div>
  );
}
