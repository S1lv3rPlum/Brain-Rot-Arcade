// 1989 Game Boy style: four shades of green, pixel font.
import { CanvasGame, text, drawStageBanner } from '../kit.jsx';
import { COLS, ROWS, SHAPES, STAGES, newGame, step, move, rotate, hardDrop, ghostY } from './engine.js';
import { SOUNDS } from '../kit.jsx';

let GB = STAGES[0].pal; // swapped per stage
const C = 30;
const BX = 12;
const BY = 70;
export const W = BX + COLS * C + 130;
export const H = BY + ROWS * C + 110;

// Each shape gets a different little meme face pattern.
const FACES = ['😎', '💀', '🤪', '🗿', '😭', '🔥', '🥶'];

function block(x, px, py, shape, ghost = false) {
  if (ghost) {
    x.strokeStyle = GB[2];
    x.lineWidth = 2;
    x.strokeRect(px + 3, py + 3, C - 6, C - 6);
    return;
  }
  x.fillStyle = GB[3];
  x.fillRect(px, py, C, C);
  x.fillStyle = shape % 2 ? GB[1] : GB[2];
  x.fillRect(px + 2, py + 2, C - 4, C - 4);
  x.fillStyle = GB[0];
  x.fillRect(px + 4, py + 4, 6, 4);
  // tiny face
  x.fillStyle = GB[3];
  x.fillRect(px + 9, py + 12, 4, 4);
  x.fillRect(px + 17, py + 12, 4, 4);
  if (shape % 3 === 0) x.fillRect(px + 10, py + 20, 10, 3);
  else { x.fillRect(px + 10, py + 21, 3, 3); x.fillRect(px + 17, py + 21, 3, 3); x.fillRect(px + 13, py + 23, 4, 2); }
}

function draw(x, g) {
  GB = STAGES[g.stage || 0].pal;
  x.fillStyle = GB[0];
  x.fillRect(0, 0, W, H);
  text(x, 'BLOCK ROT', BX + 96, 40, { size: 18, color: GB[3], align: 'left' });
  // well
  x.fillStyle = GB[3];
  x.fillRect(BX - 4, BY - 4, COLS * C + 8, ROWS * C + 8);
  x.fillStyle = GB[0];
  x.fillRect(BX, BY, COLS * C, ROWS * C);
  g.board.forEach((row, y) => row.forEach((v, xx) => { if (v) block(x, BX + xx * C, BY + y * C, v - 1); }));
  if (!g.over) {
    const gy = ghostY(g);
    for (const [cx, cy] of g.piece.cells) if (gy + cy >= 0) block(x, BX + (g.piece.x + cx) * C, BY + (gy + cy) * C, g.piece.shape, true);
    for (const [cx, cy] of g.piece.cells) if (g.piece.y + cy >= 0) block(x, BX + (g.piece.x + cx) * C, BY + (g.piece.y + cy) * C, g.piece.shape);
  }
  // side panel
  const sx = BX + COLS * C + 20;
  text(x, 'SCORE', sx, BY + 14, { size: 12, color: GB[3], align: 'left' });
  text(x, String(g.score), sx, BY + 38, { size: 14, color: GB[3], align: 'left' });
  text(x, 'LINES', sx, BY + 80, { size: 12, color: GB[3], align: 'left' });
  text(x, String(g.lines), sx, BY + 104, { size: 14, color: GB[3], align: 'left' });
  text(x, 'LEVEL', sx, BY + 146, { size: 12, color: GB[3], align: 'left' });
  text(x, String(g.level), sx, BY + 170, { size: 14, color: GB[3], align: 'left' });
  text(x, 'NEXT', sx, BY + 214, { size: 12, color: GB[3], align: 'left' });
  for (const [cx, cy] of SHAPES[g.next].cells) block(x, sx + cx * 22, BY + 230 + cy * 22, g.next);
  text(x, FACES[g.next], sx + 40, BY + 330, { size: 30, font: 'sans-serif' });
  // W pop on a line clear
  if (g.wPop > 0) {
    text(x, 'W', BX + (COLS * C) / 2, BY + ROWS * C * 0.45, { size: 40 + (1 - g.wPop) * 80, color: GB[3] });
  }
  drawStageBanner(x, g, STAGES, W, BY + ROWS * C * 0.35, '"Press Start 2P", monospace', true);
  if (g.t < 3) text(x, 'TAP=SPIN SWIPE DOWN=DROP', BX + (COLS * C) / 2, BY + 30, { size: 9, color: GB[2] });
  if (g.over) {
    x.fillStyle = GB[3];
    x.fillRect(BX, BY + ROWS * C * 0.4, COLS * C, 70);
    text(x, 'TOPPED OUT', BX + (COLS * C) / 2, BY + ROWS * C * 0.4 + 44, { size: 18, color: GB[0] });
  }
}

// Hold left/right to keep sliding (like a real D-pad).
function holdMove(g, dir) {
  g.hold = dir;
  if (move(g, dir)) SOUNDS.tap();
  clearInterval(g.holdTimer);
  g.holdTimer = setInterval(() => { if (g.hold) move(g, g.hold); }, 110);
}
function release(g) { g.hold = 0; clearInterval(g.holdTimer); }
const drop = (g) => { for (const e of hardDrop(g)) SOUNDS[e]?.(); };

export default function BlockRot({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg={GB[0]} pixel label="Block Rot"
      input={{
        tap: (g) => rotate(g),
        swipe: (g, dir) => { if (dir === 'left') move(g, -1); if (dir === 'right') move(g, 1); if (dir === 'down') drop(g); if (dir === 'up') rotate(g); },
        key: (g, code) => {
          if (code === 'ArrowLeft') move(g, -1);
          if (code === 'ArrowRight') move(g, 1);
          if (code === 'ArrowUp' || code === 'KeyX') rotate(g);
          if (code === 'Space') drop(g);
          if (code === 'ArrowDown') g.soft = true;
        },
        keyUp: (g, code) => { if (code === 'ArrowDown') g.soft = false; },
      }}
      buttons={[
        { label: '◀', aria: 'Left', down: (g) => holdMove(g, -1), up: release },
        { label: '⟳', aria: 'Spin', down: (g) => rotate(g) },
        { label: '▼', aria: 'Drop', down: (g) => { g.soft = true; }, up: (g) => { g.soft = false; } },
        { label: '▶', aria: 'Right', down: (g) => holdMove(g, 1), up: release },
      ]} />
  );
}
