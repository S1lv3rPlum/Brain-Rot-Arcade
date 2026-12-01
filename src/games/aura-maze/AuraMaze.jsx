import { useEffect, useRef } from 'react';
import { MAZE, COLS, ROWS, DIRS, newGame, step, steer } from './engine.js';
import { sfx, beep } from '../../lib/sound.js';

// 1980 arcade style: black screen, glowing blue walls, chunky score text.
const T = 18; // tile size
const TOP = 46;
const W = COLS * T;
const H = TOP + ROWS * T + 8;

const center = (a) => ({
  x: (a.x + DIRS[a.dir][0] * a.p) * T + T / 2,
  y: TOP + (a.y + DIRS[a.dir][1] * a.p) * T + T / 2,
});

function drawWalls(x) {
  x.strokeStyle = '#c04dff';
  x.lineWidth = 2;
  x.shadowColor = '#c04dff';
  x.shadowBlur = 6;
  MAZE.forEach((row, ty) => [...row].forEach((ch, tx) => {
    if (ch !== '#') return;
    const wall = (dx, dy) => MAZE[ty + dy]?.[tx + dx] === '#';
    const px = tx * T;
    const py = TOP + ty * T;
    x.beginPath();
    if (!wall(0, -1)) { x.moveTo(px, py + 3); x.lineTo(px + T, py + 3); }
    if (!wall(0, 1)) { x.moveTo(px, py + T - 3); x.lineTo(px + T, py + T - 3); }
    if (!wall(-1, 0)) { x.moveTo(px + 3, py); x.lineTo(px + 3, py + T); }
    if (!wall(1, 0)) { x.moveTo(px + T - 3, py); x.lineTo(px + T - 3, py + T); }
    x.stroke();
  }));
  x.shadowBlur = 0;
}

// Each goofball has its own look (no classic arcade ghosts).
function eyes(x, cx, cy, dir, gap = 3.5) {
  const [dx, dy] = DIRS[dir];
  for (const s of [-1, 1]) {
    x.fillStyle = '#ffffff';
    x.beginPath(); x.arc(cx + s * gap, cy, 2.6, 0, 7); x.fill();
    x.fillStyle = '#111';
    x.beginPath(); x.arc(cx + s * gap + dx * 1.1, cy + dy * 1.1, 1.3, 0, 7); x.fill();
  }
}

function drawEnemy(x, e, g) {
  const { x: cx, y: cy } = center(e);
  if (e.mode === 'eyes') { eyes(x, cx, cy, e.dir); return; }
  if (e.mode === 'scared') {
    // A crying "L" blob.
    const flashing = g.sigma < 2 && Math.floor(g.t * 6) % 2;
    x.fillStyle = flashing ? '#ffffff' : '#6a5cff';
    x.beginPath();
    x.moveTo(cx, cy - 8);
    x.quadraticCurveTo(cx + 9, cy + 2, cx, cy + 8);
    x.quadraticCurveTo(cx - 9, cy + 2, cx, cy - 8);
    x.fill();
    x.fillStyle = flashing ? '#6a5cff' : '#ffffff';
    x.font = 'bold 8px "Press Start 2P", monospace';
    x.textAlign = 'center';
    x.fillText('L', cx, cy + 5);
    x.fillStyle = '#7fd6ff';
    x.fillRect(cx - 6, cy + 1, 2, 4 + (Math.floor(g.t * 8) % 3));
    return;
  }
  const wob = Math.sin(g.t * 10) * 0.8;
  switch (e.id) {
    case 'homework': { // a sheet of ruled paper with a red F
      x.fillStyle = e.color;
      x.fillRect(cx - 7, cy - 8 + wob, 14, 16);
      x.fillStyle = '#7fb0ff';
      for (let i = 0; i < 3; i++) x.fillRect(cx - 6, cy - 1 + i * 3 + wob, 12, 1);
      x.fillStyle = '#ff3b3b';
      x.font = 'bold 7px "Press Start 2P", monospace';
      x.textAlign = 'center';
      x.fillText('F', cx + 4, cy + 7 + wob);
      eyes(x, cx - 1, cy - 4 + wob, e.dir, 3);
      break;
    }
    case 'npc': { // a blank-stare gray block
      x.fillStyle = e.color;
      x.fillRect(cx - 7, cy - 7 + wob, 14, 14);
      x.fillStyle = '#111';
      x.fillRect(cx - 4, cy - 3 + wob, 2, 2);
      x.fillRect(cx + 2, cy - 3 + wob, 2, 2);
      x.fillRect(cx - 3, cy + 3 + wob, 6, 1);
      break;
    }
    case 'ohio': { // a corn cob with husk leaves
      x.fillStyle = '#3cbf5a';
      x.beginPath(); x.ellipse(cx - 5, cy + 3, 3, 7, -0.5, 0, 7); x.fill();
      x.beginPath(); x.ellipse(cx + 5, cy + 3, 3, 7, 0.5, 0, 7); x.fill();
      x.fillStyle = e.color;
      x.beginPath(); x.ellipse(cx, cy - 1 + wob, 5, 8, 0, 0, 7); x.fill();
      x.fillStyle = '#d9a400';
      for (let i = -1; i <= 1; i++) x.fillRect(cx - 4, cy + i * 4 - 1 + wob, 8, 1);
      eyes(x, cx, cy - 3 + wob, e.dir, 2.5);
      break;
    }
    default: { // The Mid: a "meh" blob
      x.fillStyle = e.color;
      x.beginPath(); x.ellipse(cx, cy + 1, 8, 7 + wob * 0.5, 0, 0, 7); x.fill();
      x.fillStyle = '#2a3a1a';
      x.fillRect(cx - 4, cy + 3, 8, 1.5);
      eyes(x, cx, cy - 2, e.dir, 3);
    }
  }
}

function drawPlayer(x, g, color) {
  const pl = g.player;
  const { x: cx, y: cy } = center(pl);
  const open = pl.moving ? Math.abs(Math.sin(g.t * 14)) * 0.7 : 0.25;
  const ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[pl.dir];
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(cx, cy);
  x.arc(cx, cy, T * 0.46, ang + open, ang + Math.PI * 2 - open);
  x.closePath();
  x.fill();
  x.strokeStyle = '#000';
  x.lineWidth = 1;
  x.stroke();
  const ey = { up: 0, down: 0, left: -1, right: 1 }[pl.dir];
  x.fillStyle = '#fff';
  x.beginPath(); x.arc(cx + ey * 1 - 1, cy - 4, 2.5, 0, 7); x.fill();
  x.fillStyle = '#000';
  x.beginPath(); x.arc(cx + ey * 1.5 - 1, cy - 4, 1.2, 0, 7); x.fill();
}

function draw(c, g, color) {
  const x = c.getContext('2d');
  x.fillStyle = '#000';
  x.fillRect(0, 0, W, H);
  x.font = '12px "Press Start 2P", monospace';
  x.fillStyle = '#fff';
  x.textAlign = 'left';
  x.fillText(`SCORE ${g.score}`, 8, 20);
  x.textAlign = 'right';
  x.fillText(`LV ${g.level}`, W - 8, 20);
  for (let i = 0; i < g.lives; i++) {
    x.fillStyle = color;
    x.beginPath(); x.moveTo(14 + i * 18, 36); x.arc(14 + i * 18, 36, 6, 0.5, Math.PI * 2 - 0.5); x.closePath(); x.fill();
  }
  if (g.sigma > 0) {
    x.textAlign = 'right';
    x.fillStyle = '#ffcc33';
    x.fillText('SIGMA MODE', W - 8, 40);
  }
  drawWalls(x);
  for (const [key, kind] of g.orbs) {
    const [tx, ty] = key.split(',').map(Number);
    const cx = tx * T + T / 2;
    const cy = TOP + ty * T + T / 2;
    if (kind === 'nugget') {
      const pulse = 4 + Math.sin(g.t * 6) * 1.2;
      x.fillStyle = '#ffcc33';
      x.beginPath(); x.ellipse(cx, cy, pulse + 1, pulse, 0.3, 0, 7); x.fill();
    } else {
      x.fillStyle = '#ffd9f0';
      x.fillRect(cx - 1.5, cy - 1.5, 3, 3);
    }
  }
  for (const e of g.enemies) drawEnemy(x, e, g);
  drawPlayer(x, g, color);
  if (g.ready > 0) {
    x.fillStyle = '#ffcc33';
    x.font = '14px "Press Start 2P", monospace';
    x.textAlign = 'center';
    x.fillText(g.level > 1 && g.t < 0.1 ? 'LEVEL UP!' : 'READY!', W / 2, TOP + 11 * T + 12);
  }
  if (g.over) {
    x.fillStyle = 'rgba(0,0,0,.7)';
    x.fillRect(0, TOP + 8 * T, W, 3 * T);
    x.fillStyle = '#ff4d4d';
    x.font = '16px "Press Start 2P", monospace';
    x.textAlign = 'center';
    x.fillText('GAME OVER', W / 2, TOP + 10 * T);
  }
}

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };

export default function AuraMaze({ look, onEnd }) {
  const canvas = useRef();
  const game = useRef(newGame());
  const swipe = useRef(null);
  const color = look?.color || '#ffcc33';

  useEffect(() => {
    const c = canvas.current;
    let raf;
    let last = performance.now();
    let ended = false;
    let orbTick = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      for (const e of step(game.current, dt)) {
        if (e === 'orb' && orbTick++ % 2 === 0) beep({ freq: 520 + (orbTick % 4) * 60, dur: 0.04, type: 'triangle', vol: 0.06 });
        if (e === 'nugget') beep({ freq: 300, to: 900, dur: 0.3, type: 'square' });
        if (e === 'chomp') sfx.win();
        if (e === 'caught' || e === 'over') sfx.bonk();
        if (e === 'clear') sfx.win();
      }
      draw(c, game.current, color);
      if (game.current.over && !ended) { ended = true; setTimeout(() => onEnd(game.current.score), 1500); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const key = (e) => { const d = KEYS[e.key]; if (d) { e.preventDefault(); steer(game.current, d); } };
    window.addEventListener('keydown', key);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, [color, onEnd]);

  const go = (d) => (e) => { e.preventDefault(); e.stopPropagation(); steer(game.current, d); };

  return (
    <div className="screen" style={{ padding: 8, gap: 8, background: '#000', justifyContent: 'center' }}
      onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY }; }}
      onPointerMove={(e) => {
        const s = swipe.current;
        if (!s) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.hypot(dx, dy) < 24) return;
        steer(game.current, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
        swipe.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={() => { swipe.current = null; }}>
      <div className="maze-wrap">
        <canvas ref={canvas} width={W} height={H} style={{ touchAction: 'none' }} aria-label="Aura Maze" />
        <div className="dpad" aria-label="Arrows">
          <button className="round secondary" style={{ gridArea: 'u' }} aria-label="Up" onPointerDown={go('up')}>▲</button>
          <button className="round secondary" style={{ gridArea: 'l' }} aria-label="Left" onPointerDown={go('left')}>◀</button>
          <button className="round secondary" style={{ gridArea: 'r' }} aria-label="Right" onPointerDown={go('right')}>▶</button>
          <button className="round secondary" style={{ gridArea: 'd' }} aria-label="Down" onPointerDown={go('down')}>▼</button>
        </div>
      </div>
    </div>
  );
}
