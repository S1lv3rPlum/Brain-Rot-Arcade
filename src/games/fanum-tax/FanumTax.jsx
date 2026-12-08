import { useEffect, useRef } from 'react';
import { W, H, HOLES, STAGES, holePos, newGame, step, tap } from './engine.js';
import { drawStageBanner } from '../kit.jsx';
import { sfx, beep } from '../../lib/sound.js';

// 1980s 8-bit style: chunky pixels, a small fixed palette, blocky text.
const P = 4; // pixel size
const NES = { bg: '#1b1b3a', table: '#a0522d', tableDark: '#6b3410', box: '#e8402f', fry: '#ffd34d', fryDark: '#d9a400', skin: '#fcbc94', skinDark: '#c8865a', gold: '#ffe14d', white: '#fcfcfc', black: '#000000', hole: '#0a0a1a' };

function px(x, cx, cy, rows, palette) {
  rows.forEach((row, ry) => {
    [...row].forEach((ch, rx) => {
      if (ch === '.') return;
      x.fillStyle = palette[ch];
      x.fillRect(cx + rx * P, cy + ry * P, P, P);
    });
  });
}

// A grabby hand, 9x10 pixels.
const HAND = [
  '.a.a.a.a.',
  '.a.a.a.a.',
  '.aaaaaaa.',
  'aaaaaaaaa',
  'aaaaaaaab',
  'aaaaaaabb',
  '.aaaaabb.',
  '..abbbb..',
  '..ab.bb..',
  '..ab.bb..',
];

function draw(c, g) {
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  const st = STAGES[g.stage || 0];
  x.fillStyle = st.bg;
  x.fillRect(0, 0, W, H);
  // score bar
  x.fillStyle = NES.white;
  x.font = '16px "Press Start 2P", monospace';
  x.textAlign = 'left';
  x.fillText(`SCORE ${g.score}`, 92, 40);
  x.textAlign = 'right';
  x.fillText(`FRIES ${g.fries}`, W - 16, 40);
  x.textAlign = 'center';
  x.fillStyle = NES.gold;
  x.fillText('FANUM TAX', W / 2, 80);
  // table
  x.fillStyle = st.table;
  x.fillRect(10, 140, W - 20, 400);
  x.fillStyle = st.tableDark;
  for (let yy = 150; yy < 540; yy += 24) x.fillRect(10, yy, W - 20, 4);
  // holes
  for (let i = 0; i < HOLES; i++) {
    const p = holePos(i);
    x.fillStyle = NES.hole;
    x.fillRect(p.x - 40, p.y + 10, 80, 20);
  }
  // hands rise out of holes
  for (const h of g.hands) {
    const p = holePos(h.hole);
    const rise = Math.min(1, h.age / 0.15);
    const danger = h.age / h.reach;
    const pal = h.kind === 'gift' ? { a: '#7ad8ff', b: '#3a8ac0' }
      : h.kind === 'tough' || h.kind === 'big' ? { a: h.hp > 1 ? '#5a5a6a' : NES.skin, b: '#2a2a3a' }
      : { a: h.golden ? NES.gold : NES.skin, b: h.golden ? '#b89a00' : NES.skinDark };
    const shake = danger > 0.7 ? Math.round(Math.sin(g.t * 60) * 2) : 0;
    x.save();
    x.beginPath();
    x.rect(p.x - 50, p.y - 70, 100, 82);
    x.clip();
    if (h.kind === 'big') { x.translate(p.x, p.y + 12 - rise * 52); x.scale(1.4, 1.4); px(x, -18 + shake, 0, HAND, pal); }
    else px(x, p.x - 18 + shake, p.y + 12 - rise * 52, HAND, pal);
    x.restore();
    // a gift hand holds up a fry
    if (h.kind === 'gift') { x.fillStyle = NES.fry; x.fillRect(p.x - 4, p.y - 46 - rise * 6, 8, 26); }
    // timer bar over the hole
    x.fillStyle = danger > 0.7 ? '#e8402f' : NES.white;
    x.fillRect(p.x - 30, p.y + 34, 60 * (1 - danger), 4);
  }
  // pops
  x.font = '14px "Press Start 2P", monospace';
  for (const pop of g.pops) {
    x.fillStyle = pop.text ? '#7ad8ff' : pop.pts > 1 ? NES.gold : NES.white;
    x.fillText(pop.text || (pop.pts > 1 ? `+${pop.pts} W` : '+1'), pop.x, pop.y - 60 - (g.t - pop.t) * 60);
  }
  // fries box at the bottom
  x.fillStyle = NES.box;
  x.fillRect(W / 2 - 60, 560, 120, 60);
  for (let i = 0; i < g.fries; i++) {
    const fx = W / 2 - 54 + i * 12;
    x.fillStyle = i % 2 ? NES.fry : NES.fryDark;
    x.fillRect(fx, 520 + (i % 3) * 6, 8, 44);
  }
  x.fillStyle = NES.white;
  x.fillRect(W / 2 - 20, 580, 40, 12);
  // Midnight Snack: only the holes are lit
  if (st.dark) {
    x.fillStyle = 'rgba(0,0,10,.55)'; x.fillRect(0, 100, W, 440);
    for (const h of g.hands) { const p = holePos(h.hole); x.fillStyle = 'rgba(255,240,180,.12)'; x.fillRect(p.x - 46, p.y - 64, 92, 100); }
  }
  drawStageBanner(x, g, STAGES, W, 120, '"Press Start 2P", monospace', true);
  if (g.t < 1.2 && !g.over) {
    x.font = '14px "Press Start 2P", monospace';
    x.fillStyle = NES.white;
    x.fillText('TAP THE HANDS!', W / 2, 120);
  }
  if (g.over) {
    x.fillStyle = 'rgba(0,0,0,.6)';
    x.fillRect(0, 260, W, 100);
    x.fillStyle = NES.white;
    x.font = '20px "Press Start 2P", monospace';
    x.fillText('FRIES TAXED!', W / 2, 320);
  }
}

export default function FanumTax({ onEnd }) {
  const canvas = useRef();
  const game = useRef(newGame());

  useEffect(() => {
    const c = canvas.current;
    let raf;
    let last = performance.now();
    let ended = false;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const e of step(game.current, dt)) {
        if (e === 'steal') beep({ freq: 180, to: 90, dur: 0.2, type: 'square' });
        if (e === 'over') sfx.bonk();
        if (e === 'gift') sfx.point();
      }
      draw(c, game.current);
      if (game.current.over && !ended) { ended = true; setTimeout(() => onEnd(game.current.score), 1200); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onEnd]);

  const onTap = (e) => {
    const r = canvas.current.getBoundingClientRect();
    // The canvas keeps its shape, so map the tap into game coordinates.
    const scale = Math.min(r.width / W, r.height / H);
    const ox = r.left + (r.width - W * scale) / 2;
    const oy = r.top + (r.height - H * scale) / 2;
    const pts = tap(game.current, (e.clientX - ox) / scale, (e.clientY - oy) / scale);
    if (pts > 1) sfx.win();
    else if (pts) sfx.point();
  };

  return (
    <div className="screen" style={{ padding: 0, background: '#1b1b3a' }} onPointerDown={onTap}>
      <canvas ref={canvas} width={W} height={H} style={{ height: '100%', maxWidth: '100%', objectFit: 'contain', touchAction: 'none', imageRendering: 'pixelated' }} aria-label="Fanum Tax" />
    </div>
  );
}
