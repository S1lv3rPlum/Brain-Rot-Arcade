// Group photos: a selfie camera in front of you snaps you and friends nearby.
// The picture is saved to your house's photo album.
import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { savePhoto, authMessage } from '../lib/api.js';
import { sfx } from '../lib/sound.js';

const W = 480;

// Inside the Canvas: sets shotRef.current to a function that takes the picture.
export function PhotoCam({ shotRef, me }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const DIST = 7.5;
    const ray = new THREE.Raycaster();
    let dir = 0;
    // Pick a side with a clear view (no tree or wall between the camera and
    // you), then turn to face it for the picture.
    const aim = () => {
      const m = me.current;
      const head = new THREE.Vector3(m.x, (m.y || 0) + 1.2, m.z);
      const base = m.rot || 0;
      dir = base;
      for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI]) {
        const a = base + off;
        const to = new THREE.Vector3(m.x + Math.sin(a) * DIST, (m.y || 0) + 2.8, m.z + Math.cos(a) * DIST);
        const d = to.clone().sub(head);
        ray.set(head, d.clone().normalize());
        ray.near = 1.3; ray.far = d.length();
        const hit = ray.intersectObjects(scene.children, true).find((h) => h.object.isMesh && !h.object.material?.transparent);
        if (!hit) { dir = a; break; }
      }
      Object.assign(m, { rot: dir, dirty: true });
      if (m.sit) m.sit = { ...m.sit, rot: dir };
    };
    const take = () => {
      const m = me.current;
      const H = Math.round(W * 0.75);
      // a wide camera in front of you, a little above, looking back at you (a selfie)
      const cam = new THREE.PerspectiveCamera(50, W / H, 0.1, 400);
      const fx = Math.sin(dir); const fz = Math.cos(dir);
      cam.position.set(m.x + fx * DIST, (m.y || 0) + 2.8, m.z + fz * DIST);
      cam.lookAt(new THREE.Vector3(m.x, (m.y || 0) + 1, m.z));
      cam.updateMatrixWorld();
      const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
      rt.texture.colorSpace = THREE.SRGBColorSpace;
      const prev = gl.getRenderTarget();
      gl.setRenderTarget(rt);
      gl.render(scene, cam);
      const px = new Uint8Array(W * H * 4);
      gl.readRenderTargetPixels(rt, 0, 0, W, H, px);
      gl.setRenderTarget(prev);
      rt.dispose();
      const out = document.createElement('canvas');
      out.width = W; out.height = H;
      const ctx = out.getContext('2d');
      const img = ctx.createImageData(W, H);
      // the GPU's rows are upside down
      for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      ctx.putImageData(img, 0, 0);
      ctx.fillStyle = 'rgba(27,11,58,.65)';
      ctx.fillRect(0, H - 28, W, 28);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('📸 Brain Rot Arcade', 10, H - 9);
      ctx.textAlign = 'right';
      ctx.fillText(new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), W - 10, H - 9);
      return out.toDataURL('image/jpeg', 0.75);
    };
    shotRef.current = { aim, take };
    return () => { shotRef.current = null; };
  }, [gl, scene, shotRef, me]);
  return null;
}

// The countdown, flash, and preview with Save.
export function PhotoBooth({ shotRef, kid, household, who, onClose }) {
  const [count, setCount] = useState(3);
  const [img, setImg] = useState(null);
  const [names, setNames] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (img || count <= 0) return undefined;
    if (count === 3) shotRef.current?.aim();
    const t = setTimeout(() => {
      if (count === 1) {
        const shot = shotRef.current?.take();
        if (shot) { sfx.win(); setImg(shot); setNames(who()); } else onClose();
      }
      setCount((c) => c - 1);
    }, 900);
    return () => clearTimeout(t);
  }, [count, img]); // eslint-disable-line react-hooks/exhaustive-deps
  const retake = () => { setImg(null); setMsg(''); setCount(3); };
  const keep = async () => {
    setBusy(true);
    try { await savePhoto(household, kid, { img, who: names }); setMsg('Saved to your house! Find it in the 📸 album.'); setTimeout(onClose, 1400); } catch (e) { setMsg(authMessage(e)); }
    setBusy(false);
  };
  if (!img) {
    return (
      <div className="photo-booth">
        <div className="photo-count">{count > 0 ? count : '📸'}</div>
        <div className="photo-say">Get your friends close and say “brain rot!”</div>
      </div>
    );
  }
  return (
    <div className="photo-booth done">
      <div className="photo-flash" />
      <div className="photo-card">
        <img src={img} alt="Your group photo" />
        <div className="small">{names.length ? `With ${names.join(', ')}` : 'Just you! Grab some friends next time.'}</div>
        {msg && <div className="small" role="status"><b>{msg}</b></div>}
        <div className="row" style={{ gap: 8, justifyContent: 'center' }}>
          <button disabled={busy || !!msg} onClick={keep}>💾 Save to my house</button>
          <button className="secondary" onClick={retake}>🔄 Retake</button>
          <button className="secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}
