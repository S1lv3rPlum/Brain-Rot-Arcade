// Your house's photo album: group photos you took in the arcade.
import { useEffect, useState } from 'react';
import { listPhotos, deletePhoto, MAX_PHOTOS } from '../lib/api.js';
import UiIcon from '../icons/UiIcon.jsx';

export default function PhotoAlbum({ kid, household, onClose }) {
  const [photos, setPhotos] = useState(null);
  const [open, setOpen] = useState(null);
  const load = () => listPhotos(household, kid.id).then(setPhotos).catch(() => setPhotos([]));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const big = open && photos?.find((p) => p.id === open);
  return (
    <div className="sheet" style={{ top: 70, bottom: 'auto', maxHeight: 'calc(100dvh - 90px)', overflowY: 'auto' }}>
      <div className="title" style={{ width: '100%', textAlign: 'center' }}>📸 Photo album</div>
      {photos == null && <p className="small">Loading…</p>}
      {photos?.length === 0 && <p className="small">No photos yet. Tap 📸 in the arcade to take a group photo with friends!</p>}
      {big ? (
        <div className="photo-card" style={{ transform: 'none', width: '100%' }}>
          <img src={big.img} alt="Group photo" />
          <div className="small">{new Date(big.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}{big.who?.length ? ` · with ${big.who.join(', ')}` : ''}</div>
          <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
            <button className="secondary" onClick={() => setOpen(null)}>Back</button>
            <button className="secondary" onClick={async () => { await deletePhoto(household, kid.id, big.id); setOpen(null); load(); }}>🗑️ Delete</button>
          </div>
        </div>
      ) : (
        <div className="album" style={{ width: '100%' }}>
          {(photos || []).map((p) => (
            <button key={p.id} onClick={() => setOpen(p.id)} aria-label="Open photo">
              <img src={p.img} alt="Group photo" />
              <span className="small">{p.who?.length ? `with ${p.who.slice(0, 3).join(', ')}` : 'Just me'}</span>
            </button>
          ))}
        </div>
      )}
      {photos?.length > 0 && !big && <p className="small" style={{ width: '100%', textAlign: 'center' }}>Your newest {MAX_PHOTOS} photos are kept.</p>}
      <button className="chip icon-label" onClick={onClose}><UiIcon name="close" size={22} />Close</button>
    </div>
  );
}
