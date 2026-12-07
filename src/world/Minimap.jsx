import { useEffect, useRef } from 'react';
import { WORLD_RADIUS, ROADS, PLAZA } from './layout.js';

// Corner map: roads, shops, games, and houses; you as a yellow dot, friends as pink dots.
export default function Minimap({ buildings, me, others, kidId, partyAt = null }) {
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
        // buildings: open ones are filled squares; not-open-yet ones are
        // hollow dashed squares, so kids can tell them apart at a glance.
        for (const b of buildings) {
          if (b.state === 'future') continue;
          const bx = px(b.x);
          const bz = pz(b.z);
          if (b.kind === 'house') {
            g.fillStyle = b.owner?.id === kidId ? '#ffcc33' : '#3cf0b4';
            g.fillRect(bx - 2.5, bz - 2.5, 5, 5);
            continue;
          }
          if (b.kind === 'box') continue; // the Suggestion Box is too small for the map
          const color = b.kind === 'shop' ? b.shop.color : b.game.color;
          const open = b.state === 'open' || b.state === 'test';
          if (open) {
            g.fillStyle = color;
            g.fillRect(bx - 4.5, bz - 4.5, 9, 9);
          } else {
            g.setLineDash([2, 2]);
            g.strokeStyle = 'rgba(255,255,255,.75)';
            g.lineWidth = 1.5;
            g.strokeRect(bx - 4, bz - 4, 8, 8);
            g.setLineDash([]);
          }
        }
        // a pulsing ring where the dance party is
        const partySpot = partyAt && buildings.find((b) => b.id === partyAt);
        if (partySpot) {
          const pulse = 6 + ((Date.now() / 120) % 8);
          g.strokeStyle = '#ff5c8a';
          g.lineWidth = 2.5;
          g.beginPath(); g.arc(px(partySpot.x), pz(partySpot.z), pulse, 0, Math.PI * 2); g.stroke();
        }
        // friends, then you on top
        g.fillStyle = '#ff5c8a';
        for (const o of Object.values(others.current)) { g.beginPath(); g.arc(px(o.x), pz(o.z), 3.5, 0, Math.PI * 2); g.fill(); }
        // you, with a wedge showing which way the camera looks
        const mx = px(me.current.x);
        const mz = pz(me.current.z);
        const yaw = me.current.camYaw || 0;
        const look = Math.atan2(-Math.cos(yaw), -Math.sin(yaw));
        g.fillStyle = 'rgba(255,204,51,.35)';
        g.beginPath();
        g.moveTo(mx, mz);
        g.arc(mx, mz, 16, look - 0.5, look + 0.5);
        g.closePath();
        g.fill();
        g.fillStyle = '#ffcc33';
        g.strokeStyle = '#1b0b3a';
        g.lineWidth = 2;
        g.beginPath(); g.arc(mx, mz, 5, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [buildings, me, others, kidId, partyAt]);
  return <canvas ref={canvas} className="minimap" aria-label="Map" />;
}
