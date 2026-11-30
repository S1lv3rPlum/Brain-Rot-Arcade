import { useEffect, useRef } from 'react';
import { WORLD_RADIUS } from './layout.js';

// Corner map: buildings as squares, you as a yellow dot, friends as pink dots.
export default function Minimap({ buildings, me, others }) {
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
        const s = (size / 2 - 8) / WORLD_RADIUS;
        const px = (x) => size / 2 + x * s;
        const pz = (z) => size / 2 + z * s;
        for (const b of buildings) {
          g.fillStyle = b.state === 'construction' ? '#8a7fb0' : b.game.color;
          g.fillRect(px(b.x) - 5, pz(b.z) - 5, 10, 10);
        }
        g.fillStyle = '#ff5c8a';
        for (const o of Object.values(others.current)) {
          g.beginPath(); g.arc(px(o.x), pz(o.z), 4, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#ffcc33';
        g.strokeStyle = '#1b0b3a';
        g.lineWidth = 2;
        g.beginPath(); g.arc(px(me.current.x), pz(me.current.z), 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [buildings, me, others]);
  return <canvas ref={canvas} className="minimap" aria-label="Map" />;
}
