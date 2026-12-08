import { useEffect, useRef } from 'react';
import { W, H, GROUND, STAGES, newGame, flap, step } from './engine.js';
import { drawStageBanner } from '../kit.jsx';
import { sfx } from '../../lib/sound.js';

// 2013 mobile style: flat bright colors, chunky outlines, big score numbers.
function draw(c, g, look) {
  const x = c.getContext('2d');
  const st = STAGES[g.stage || 0];
  // sky
  x.fillStyle = st.sky;
  x.fillRect(0, 0, W, H);
  if (st.stars) {
    x.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) x.fillRect((i * 97 - g.dist * 0.05) % W < 0 ? ((i * 97 - g.dist * 0.05) % W) + W : (i * 97 - g.dist * 0.05) % W, (i * 53) % (GROUND - 100), 2, 2);
  }
  // clouds and a city of nugget boxes, scrolling slowly
  x.fillStyle = st.stars ? 'rgba(255,255,255,.15)' : '#ffffff';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 120 - g.dist * 0.15) % (W + 120) + W + 120) % (W + 120) - 60;
    x.beginPath(); x.arc(cx, 140 + (i % 2) * 50, 26, 0, 7); x.arc(cx + 28, 140 + (i % 2) * 50, 20, 0, 7); x.fill();
  }
  x.fillStyle = st.city;
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 60 - g.dist * 0.4) % (W + 60) + W + 60) % (W + 60) - 30;
    const h = 60 + ((i * 37) % 70);
    x.fillRect(bx, GROUND - h, 46, h);
  }
  // fry pipes: red carton at the opening, fries stacked behind
  for (const p of g.pipes) {
    const left = p.x - 35;
    const fry = (y0, y1) => {
      x.fillStyle = '#ffd34d';
      x.fillRect(left, y0, 70, y1 - y0);
      x.fillStyle = '#f2b51f';
      for (let s = 8; s < 70; s += 16) x.fillRect(left + s, y0, 5, y1 - y0);
      x.strokeStyle = '#5a3a00'; x.lineWidth = 3; x.strokeRect(left, y0, 70, y1 - y0);
    };
    fry(0, p.top - 24);
    fry(p.top + p.gap + 24, GROUND);
    x.fillStyle = '#e8402f';
    x.fillRect(left - 8, p.top - 28, 86, 28);
    x.fillRect(left - 8, p.top + p.gap, 86, 28);
    x.strokeStyle = '#5a0f08';
    x.strokeRect(left - 8, p.top - 28, 86, 28);
    x.strokeRect(left - 8, p.top + p.gap, 86, 28);
  }
  // ground
  x.fillStyle = st.ground; x.fillRect(0, GROUND, W, H - GROUND);
  x.fillStyle = st.grass; x.fillRect(0, GROUND, W, 14);
  if (st.rain) {
    x.strokeStyle = 'rgba(200,220,255,.5)'; x.lineWidth = 2;
    for (let i = 0; i < 30; i++) { const rx = (i * 61 + g.t * 80) % W; const ry = (i * 89 + g.t * 600) % GROUND; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx - 6, ry + 16); x.stroke(); }
  }
  // nugget
  const bx = W * 0.3;
  x.save();
  x.translate(bx, g.y);
  x.rotate(Math.max(-0.5, Math.min(1.2, g.vy / 600)));
  x.fillStyle = look?.color || '#e0a043';
  x.strokeStyle = '#3a2000'; x.lineWidth = 3;
  x.beginPath();
  x.moveTo(-22, -4); x.quadraticCurveTo(-20, -20, -2, -18); x.quadraticCurveTo(18, -22, 22, -4);
  x.quadraticCurveTo(26, 14, 6, 17); x.quadraticCurveTo(-16, 22, -22, -4); x.fill(); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(9, -6, 7, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#111'; x.beginPath(); x.arc(11, -5, 3, 0, 7); x.fill();
  x.restore();
  // score
  x.font = '64px "Lilita One", sans-serif';
  x.textAlign = 'center';
  x.lineWidth = 8; x.strokeStyle = '#1b0b3a'; x.fillStyle = '#fff';
  x.strokeText(String(g.score), W / 2, 100); x.fillText(String(g.score), W / 2, 100);
  drawStageBanner(x, g, STAGES, W, 220);
  if (!g.started) {
    x.font = '34px "Lilita One", sans-serif';
    x.strokeText('Tap to flap!', W / 2, H / 2 + 60); x.fillText('Tap to flap!', W / 2, H / 2 + 60);
  }
}

export default function FlappyNugget({ look, onEnd }) {
  const canvas = useRef();
  const game = useRef(newGame());

  useEffect(() => {
    const c = canvas.current;
    let raf;
    let last = performance.now();
    let ended = false;
    const loop = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      for (const e of step(game.current, dt)) {
        if (e === 'point') sfx.point();
        if (e === 'stage') sfx.win();
        if (e === 'bonk') sfx.bonk();
      }
      draw(c, game.current, look);
      if (game.current.over && !ended) { ended = true; setTimeout(() => onEnd(game.current.score), 700); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const key = (e) => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); flap(game.current); sfx.flap(); } };
    window.addEventListener('keydown', key);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, [look, onEnd]);

  return (
    <div className="screen" style={{ padding: 0, background: '#1b0b3a' }}
      onPointerDown={() => { flap(game.current); sfx.flap(); }}>
      <canvas ref={canvas} width={W} height={H} style={{ height: '100%', maxWidth: '100%', objectFit: 'contain', touchAction: 'none' }} aria-label="Flappy Nugget" />
    </div>
  );
}
