// 1990s 16-bit style: rich gradients, chunky borders, a hall of mirrors.
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import { W, H, LEVELS, newGame, step, tap, layout } from './engine.js';

const F = '"Press Start 2P", monospace';

function draw(x, g) {
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#3a1066');
  bg.addColorStop(1, '#ff6fb5');
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  // mirror frames shimmer in the background
  x.strokeStyle = 'rgba(255,255,255,.12)';
  x.lineWidth = 6;
  for (let i = 0; i < 5; i++) x.strokeRect(10 + i * 96, 20 + ((i * 37) % 60), 80, 120);
  text(x, 'MEWING MEMORY', W / 2, 46, { size: 18, color: '#fff', font: F });
  text(x, `LV ${g.level + 1}/${LEVELS.length}`, 20, 84, { size: 12, color: '#ffe680', align: 'left', font: F });
  text(x, `SCORE ${g.score}`, W - 20, 84, { size: 12, color: '#ffe680', align: 'right', font: F });

  layout(g).forEach((r, i) => {
    const c = g.cards[i];
    const s = Math.abs(Math.cos(c.flip * Math.PI)); // squash for the flip
    const showFace = c.flip > 0.5;
    const cx = r.x + r.w / 2;
    const w = r.w * Math.max(0.05, s);
    x.fillStyle = '#1b0b3a';
    x.fillRect(cx - w / 2 - 3, r.y - 3, w + 6, r.h + 6);
    if (showFace) {
      x.fillStyle = c.matched ? '#c9ffe5' : '#fff6e0';
      x.fillRect(cx - w / 2, r.y, w, r.h);
      if (s > 0.3) {
        x.save();
        x.translate(cx, r.y + r.h / 2);
        x.scale(s, 1);
        text(x, c.face, 0, Math.min(r.w, r.h) * 0.2, { size: Math.min(r.w, r.h) * 0.6, font: 'sans-serif' });
        x.restore();
      }
    } else {
      const grd = x.createLinearGradient(0, r.y, 0, r.y + r.h);
      grd.addColorStop(0, '#7a5cff');
      grd.addColorStop(1, '#3d1a9e');
      x.fillStyle = grd;
      x.fillRect(cx - w / 2, r.y, w, r.h);
      x.fillStyle = 'rgba(255,255,255,.35)';
      x.fillRect(cx - w / 2 + 4, r.y + 4, Math.max(0, w - 8), 6);
      if (s > 0.5) text(x, '?', cx, r.y + r.h / 2 + 12, { size: 26, color: '#ffe680', font: F });
    }
  });

  if (g.banner > 0) {
    x.fillStyle = 'rgba(27,11,58,.85)';
    x.fillRect(0, H / 2 - 60, W, 110);
    text(x, `LEVEL ${g.level + 1}`, W / 2, H / 2 - 6, { size: 24, color: '#fff', font: F });
    text(x, `${LEVELS[g.level]} PAIRS`, W / 2, H / 2 + 30, { size: 14, color: '#ffe680', font: F });
  }
  if (g.over) {
    x.fillStyle = 'rgba(27,11,58,.9)';
    x.fillRect(0, H / 2 - 60, W, 110);
    text(x, 'BIG BRAIN!', W / 2, H / 2, { size: 24, color: '#fff', font: F });
    text(x, `${g.score} POINTS`, W / 2, H / 2 + 34, { size: 14, color: '#ffe680', font: F });
  }
}

export default function MewingMemory({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg="#3a1066" label="Mewing Memory" endDelay={1500}
      input={{ tap: (g, px, py) => { const s = tap(g, px, py); if (s) SOUNDS[s]?.(); } }} />
  );
}
