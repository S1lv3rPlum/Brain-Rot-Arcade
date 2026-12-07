// 1980s home computer style: the classic blue screen with a light-blue
// border, chunky sprites, and a bold blocky font.
import { CanvasGame, text, sprite, SOUNDS } from '../kit.jsx';
import { W, H, TIER_Y, GOAL_Y, LADDERS, LEFT, RIGHT, newGame, step, jump, playerPos } from './engine.js';

const F = '"Press Start 2P", monospace';
const C64 = { bg: '#40318d', border: '#7869c4', girder: '#9f4e44', rivet: '#e0a090', ladder: '#6abfc6', ball: '#a1683c', sauce: '#d7261e', white: '#ffffff', yellow: '#edf171', skin: '#e0a043' };

const NUGGET = ['..aaaa..', '.aaaaaa.', 'aabaabaa', 'aaaaaaaa', 'aaabbaaa', '.aaaaaa.', '.a....a.', 'aa....aa'];
const CHEF = ['..wwww..', '.wwwwww.', '..wwww..', '.ssssss.', 'ssbssbss', 'ssssssss', 'ss.rr.ss', '.ssssss.', 'wwwwwwww', 'wwwwwwww', '.ww..ww.'];

function girder(x, y, x0, x1) {
  x.fillStyle = C64.girder;
  x.fillRect(x0, y, x1 - x0, 14);
  x.fillStyle = C64.rivet;
  for (let i = x0 + 6; i < x1; i += 24) { x.fillRect(i, y + 2, 4, 4); x.fillRect(i + 10, y + 8, 4, 4); }
}

function draw(x, g) {
  x.fillStyle = C64.border;
  x.fillRect(0, 0, W, H);
  x.fillStyle = C64.bg;
  x.fillRect(10, 10, W - 20, H - 80);
  text(x, `SCORE ${g.score}`, 22, 44, { size: 13, color: C64.white, align: 'left', font: F });
  text(x, `LV${g.level} ${'♥'.repeat(Math.max(0, g.lives))}`, W - 22, 44, { size: 13, color: C64.yellow, align: 'right', font: F });
  // ladders
  x.fillStyle = C64.ladder;
  LADDERS.forEach((list, t) => {
    const yTop = t + 1 >= TIER_Y.length ? GOAL_Y : TIER_Y[t + 1];
    for (const lx of list) {
      x.fillRect(lx - 14, yTop, 4, TIER_Y[t] - yTop);
      x.fillRect(lx + 10, yTop, 4, TIER_Y[t] - yTop);
      for (let y = yTop + 8; y < TIER_Y[t]; y += 16) x.fillRect(lx - 14, y, 28, 3);
    }
  });
  // walkways and the goal
  for (const y of TIER_Y) girder(x, y, LEFT - 16, RIGHT + 16);
  girder(x, GOAL_Y, 170, 310);
  // the golden nugget waits at the top
  sprite(x, NUGGET, 290, GOAL_Y - 36, { a: '#ffcc33', b: '#1b1622' }, 4);
  text(x, 'HELP!', 306, GOAL_Y - 46, { size: 9, color: C64.yellow, font: F });
  // the Big Chef
  sprite(x, CHEF, LEFT - 6, TIER_Y[TIER_Y.length - 1] - 46, { w: C64.white, s: C64.skin, b: '#1b1622', r: C64.sauce }, 4);
  // meatballs
  for (const b of g.balls) {
    const y = b.fall > 0 ? TIER_Y[b.tier] + (1 - b.fall / 0.4) * (TIER_Y[0] - TIER_Y[1]) : TIER_Y[b.tier];
    x.fillStyle = C64.ball;
    x.beginPath(); x.arc(b.x, y - 12, 12, 0, Math.PI * 2); x.fill();
    x.fillStyle = C64.sauce;
    x.fillRect(b.x - 6 + Math.cos(b.spin) * 3, y - 18, 6, 6);
  }
  // you
  const p = playerPos(g);
  if (!(g.hurt > 0 && Math.floor(g.t * 10) % 2)) sprite(x, NUGGET, p.x - 16, p.y - 32, { a: C64.skin, b: '#1b1622' }, 4);
  for (const pop of g.pops) text(x, '+100', pop.x, pop.y - (g.t - pop.t) * 40, { size: 11, color: C64.yellow, font: F });
  if (g.t < 3) text(x, 'CLIMB TO THE TOP!', W / 2, 770 - 120, { size: 11, color: C64.white, font: F });
  if (g.won > 0) text(x, 'SAVED! NEXT LEVEL', W / 2, 400, { size: 16, color: C64.yellow, font: F });
  if (g.over) {
    x.fillStyle = C64.bg;
    x.fillRect(10, 360, W - 20, 80);
    text(x, 'MEATBALLED!', W / 2, 410, { size: 20, color: C64.yellow, font: F });
  }
}

export default function BarrelBrainrot({ onEnd }) {
  const j = (g) => { const s = jump(g); if (s) SOUNDS[s]?.(); };
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg={C64.border} pixel label="Barrel Brainrot"
      input={{
        swipe: (g, dir) => { if (dir === 'up') { g.wantUp = 1; setTimeout(() => { g.wantUp = 0; }, 900); } else if (dir === 'down') { g.wantUp = -1; setTimeout(() => { g.wantUp = 0; }, 900); } },
        key: (g, code) => {
          if (code === 'ArrowLeft') g.hold = -1;
          if (code === 'ArrowRight') g.hold = 1;
          if (code === 'ArrowUp') g.wantUp = 1;
          if (code === 'ArrowDown') g.wantUp = -1;
          if (code === 'Space') j(g);
        },
        keyUp: (g, code) => {
          if (code === 'ArrowLeft' || code === 'ArrowRight') g.hold = 0;
          if (code === 'ArrowUp' || code === 'ArrowDown') g.wantUp = 0;
        },
      }}
      buttons={[
        { label: '◀', aria: 'Left', down: (g) => { g.hold = -1; }, up: (g) => { g.hold = 0; } },
        { label: '▶', aria: 'Right', down: (g) => { g.hold = 1; }, up: (g) => { g.hold = 0; } },
        { label: '▲', aria: 'Climb up', down: (g) => { g.wantUp = 1; }, up: (g) => { g.wantUp = 0; } },
        { label: '▼', aria: 'Climb down', down: (g) => { g.wantUp = -1; }, up: (g) => { g.wantUp = 0; } },
        { label: 'JUMP', aria: 'Jump', down: j },
      ]} />
  );
}
