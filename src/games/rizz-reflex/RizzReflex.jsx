// 1970s Pong style: black and white, blocky numbers, a single spotlight.
import { CanvasGame, text, SOUNDS } from '../kit.jsx';
import { W, H, ROUNDS, newGame, step, tap, rating } from './engine.js';

const F = '"Press Start 2P", monospace';

function draw(x, g) {
  const go = g.phase === 'go';
  x.fillStyle = go ? '#ffffff' : '#000000';
  x.fillRect(0, 0, W, H);
  const ink = go ? '#000' : '#fff';
  // dashed center line, like Pong
  x.fillStyle = go ? '#000' : '#333';
  for (let y = 0; y < H; y += 40) x.fillRect(W / 2 - 3, y, 6, 22);
  text(x, `ROUND ${Math.min(g.round + (g.phase === 'result' ? 0 : 1), ROUNDS)}/${ROUNDS}`, W / 2, 50, { size: 16, color: ink, font: F });
  // past times
  g.times.forEach((ms, i) => text(x, `${ms}`, 60 + i * 90, H - 40, { size: 14, color: ms >= 1000 ? '#ff5c5c' : ink, font: F }));
  if (g.phase === 'ready') {
    // spotlight
    const grd = x.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 200);
    grd.addColorStop(0, 'rgba(255,255,255,.25)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = grd;
    x.fillRect(0, 0, W, H);
    text(x, 'RIZZ REFLEX', W / 2, H / 2 - 80, { size: 24, color: '#fff', font: F });
    text(x, 'WAIT FOR THE FLASH', W / 2, H / 2 - 10, { size: 14, color: '#fff', font: F });
    text(x, 'THEN TAP FAST!', W / 2, H / 2 + 20, { size: 14, color: '#fff', font: F });
    text(x, 'TAP TO START', W / 2, H / 2 + 110, { size: 16, color: Math.floor(g.t * 2) % 2 ? '#fff' : '#666', font: F });
  } else if (g.phase === 'wait') {
    text(x, 'WAIT...', W / 2, H / 2, { size: 28, color: '#fff', font: F });
  } else if (go) {
    text(x, 'TAP!', W / 2, H / 2 + 20, { size: 64, color: '#000', font: F });
  } else if (g.phase === 'result' && g.last) {
    if (g.last.kind === 'early') {
      text(x, 'SKILL ISSUE', W / 2, H / 2 - 10, { size: 24, color: '#ff5c5c', font: F });
      text(x, 'TOO EARLY!', W / 2, H / 2 + 30, { size: 14, color: '#fff', font: F });
    } else {
      text(x, `${g.last.ms} MS`, W / 2, H / 2 - 10, { size: 32, color: '#fff', font: F });
      text(x, rating(g.last.ms), W / 2, H / 2 + 34, { size: 14, color: '#ffcc33', font: F });
    }
  }
  if (g.over) {
    x.fillStyle = 'rgba(0,0,0,.85)';
    x.fillRect(0, H / 2 - 90, W, 160);
    text(x, `AVERAGE ${g.score} MS`, W / 2, H / 2 - 20, { size: 18, color: '#fff', font: F });
    text(x, rating(g.score), W / 2, H / 2 + 30, { size: 18, color: '#ffcc33', font: F });
  }
}

export default function RizzReflex({ onEnd }) {
  // Taps count on finger-down, not finger-up, so the time is fair.
  const hit = (g) => { const s = tap(g); if (s) SOUNDS[s]?.(); };
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg="#000" pixel label="Rizz Reflex" endDelay={1800}
      input={{ down: hit, key: (g, code) => { if (code === 'Space' || code === 'Enter') hit(g); } }} />
  );
}
