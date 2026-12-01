import { useEffect, useRef } from 'react';
import { WORLD_RADIUS, ROADS, PLAZA } from './layout.js';

// Corner map: roads, shops, games, and houses; you as a yellow dot, friends as pink dots.
export default function Minimap({ buildings, me, others, kidId }) {
  const canvas = useRef();
  useEffect(() => {
    let raf;
    const draw = () => {
      const c = canvas.current;
      if (c) {
        const dpr = window.devicePixelRatio || 1;
        const size = c.clientWidth;
        if (c.width !== size * dpr) { c.width = size * dpr; c.height = size * dpr; }
        const g = c.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, size, size);
        const mid = size / 2;
        const s = (mid - 6) / WORLD_RADIUS;
        const px = (x) => mid + x * s;
        const pz = (z) => mid + z * s;
        // roads and plaza
        g.strokeStyle = 'rgba(255,255,255,.28)';
        g.lineWidth = 2;
        for (const road of ROADS) { g.beginPath(); g.arc(mid, mid, road.r * s, 0, Math.PI * 2); g.stroke(); }
        g.beginPath(); g.moveTo(mid, 6); g.lineTo(mid, size - 6); g.moveTo(6, mid); g.lineTo(size - 6, mid); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.35)';
        g.beginPath(); g.arc(mid, mid, PLAZA.r * s, 0, Math.PI * 2); g.fill();
        // buildings
        for (const b of buildings) {
          if (b.state === 'future') continue;
          const size2 = b.kind === 'house' ? 5 : 8;
          if (b.kind === 'house') g.fillStyle = b.owner?.id === kidId ? '#ffcc33' : '#3cf0b4';
          else if (b.state === 'construction') g.fillStyle = '#8a7fb0';
          else g.fillStyle = b.kind === 'shop' ? b.shop.color : b.game.color;
          g.fillRect(px(b.x) - size2 / 2, pz(b.z) - size2 / 2, size2, size2);
        }
        // friends, then you on top
        g.fillStyle = '#ff5c8a';
        for (const o of Object.values(others.current)) { g.beginPath(); g.arc(px(o.x), pz(o.z), 3.5, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#ffcc33';
        g.strokeStyle = '#1b0b3a';
        g.lineWidth = 2;
        g.beginPath(); g.arc(px(me.current.x), pz(me.current.z), 5, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [buildings, me, others, kidId]);
  return <canvas ref={canvas} className="minimap" aria-label="Map" />;
}
