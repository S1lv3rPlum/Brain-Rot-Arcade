// Nokia phone style: two-tone green LCD, chunky pixels.
import { CanvasGame, text, drawStageBanner } from '../kit.jsx';
import { W, H, CELL, COLS, ROWS, STAGES, newGame, step, turn } from './engine.js';

const LCD = '#9bbc0f';

function draw(x, g) {
  const st = STAGES[g.stage || 0];
  const LCD = st.lcd;
  const INK = st.ink;
  const MID = st.mid;
  x.fillStyle = LCD;
  x.fillRect(0, 0, W, H);
  text(x, `${String(g.score).padStart(4, '0')}`, 96, 44, { size: 22, color: INK, align: 'left' });
  text(x, 'SIGMA SNAKE', W - 12, 44, { size: 12, color: INK, align: 'right' });
  const top = 70;
  x.fillStyle = INK;
  x.fillRect(0, top - 6, W, 4);
  // faint grid dots, like an LCD
  x.fillStyle = MID;
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j += 2) x.fillRect(i * CELL + CELL / 2, top + j * CELL + CELL / 2, 2, 2);
  // food: a nugget (golden ones blink)
  const [fx, fy] = g.food;
  if (!g.golden || Math.floor(g.t * 6) % 2) {
    x.fillStyle = INK;
    x.fillRect(fx * CELL + 5, top + fy * CELL + 3, CELL - 10, CELL - 6);
    x.fillRect(fx * CELL + 3, top + fy * CELL + 6, CELL - 6, CELL - 12);
    if (g.golden) { x.fillStyle = LCD; x.fillRect(fx * CELL + 9, top + fy * CELL + 9, 6, 6); }
  }
  // snake
  g.snake.forEach(([sx, sy], i) => {
    x.fillStyle = INK;
    x.fillRect(sx * CELL + 2, top + sy * CELL + 2, CELL - 4, CELL - 4);
    if (i === 0) {
      // sunglasses on the head: it's a sigma snake
      x.fillStyle = LCD;
      x.fillRect(sx * CELL + 5, top + sy * CELL + 8, 6, 4);
      x.fillRect(sx * CELL + 13, top + sy * CELL + 8, 6, 4);
    }
  });
  // rocks and bugs
  for (const [rx, ry] of g.rocks || []) {
    x.fillStyle = INK;
    x.fillRect(rx * CELL + 2, top + ry * CELL + 6, CELL - 4, CELL - 8);
    x.fillRect(rx * CELL + 6, top + ry * CELL + 2, CELL - 12, CELL - 4);
    x.fillStyle = MID; x.fillRect(rx * CELL + 7, top + ry * CELL + 8, 4, 4);
  }
  for (const b of g.bugs || []) {
    const [bx, by] = b.c;
    x.fillStyle = INK;
    x.fillRect(bx * CELL + 7, top + by * CELL + 6, 10, 12);
    if (Math.floor(g.t * 8) % 2) { x.fillRect(bx * CELL + 3, top + by * CELL + 8, 4, 2); x.fillRect(bx * CELL + 17, top + by * CELL + 8, 4, 2); }
    else { x.fillRect(bx * CELL + 3, top + by * CELL + 14, 4, 2); x.fillRect(bx * CELL + 17, top + by * CELL + 14, 4, 2); }
  }
  if (g.t < 2) text(x, 'SWIPE TO STEER', W / 2, top + 60, { size: 14, color: INK });
  drawStageBanner(x, g, STAGES, W, H / 2 - 120, '"Press Start 2P", monospace', true);
  if (g.over) {
    x.fillStyle = INK;
    x.fillRect(30, H / 2 - 50, W - 60, 90);
    text(x, 'GAME OVER', W / 2, H / 2, { size: 22, color: LCD });
  }
}

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };

export default function SigmaSnake({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg={LCD} pixel label="Sigma Snake"
      input={{ swipe: turn, key: (g, code) => KEYS[code] && turn(g, KEYS[code]) }} />
  );
}
