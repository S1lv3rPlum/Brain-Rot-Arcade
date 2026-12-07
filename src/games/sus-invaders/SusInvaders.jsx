// 1978 arcade style: green phosphor on black, chunky pixel sprites.
import { CanvasGame, text, sprite, SOUNDS } from '../kit.jsx';
import { W, H, PLAYER_Y, newGame, step, fire } from './engine.js';

const F = '"Press Start 2P", monospace';
const G = '#3cff6a';
const pal = { a: G, b: '#000', c: '#b8ffc8' };

// Two kinds of sus aliens, two walking frames each: side-eye blobs.
const ALIENS = [
  [
    ['..aaaaaa..', '.aaaaaaaa.', 'aabbaaabba', 'aacbaaacba', 'aaaaaaaaaa', 'aaabbbbaaa', '.a.a..a.a.', 'a........a'],
    ['..aaaaaa..', '.aaaaaaaa.', 'aabbaaabba', 'aabcaaabca', 'aaaaaaaaaa', 'aaabbbbaaa', '.a.a..a.a.', '.a......a.'],
  ],
  [
    ['...aaaa...', '.aaaaaaaa.', 'aaacbbcaaa', 'aaaaaaaaaa', '.aaabbaaa.', '..a....a..', '.a..aa..a.', 'a........a'],
    ['...aaaa...', '.aaaaaaaa.', 'aaabccbaaa', 'aaaaaaaaaa', '.aaabbaaa.', '..a....a..', '..a.aa.a..', '.a......a.'],
  ],
];
const SHIP = ['....aa....', '...aaaa...', '.aaaaaaaa.', 'aaaaaaaaaa', 'aaaaaaaaaa'];
const UFO = ['...aaaaaa...', '.aaaaaaaaaa.', 'aabaabbaabaa', '.aaaaaaaaaa.', '..a..a.a..a.'];

function draw(x, g) {
  x.fillStyle = '#000';
  x.fillRect(0, 0, W, H);
  text(x, `SCORE ${g.score}`, 16, 40, { size: 14, color: G, align: 'left', font: F });
  text(x, `WAVE ${g.wave}`, W - 16, 40, { size: 14, color: G, align: 'right', font: F });
  for (const a of g.aliens) if (a.alive) sprite(x, ALIENS[a.r < 2 ? 1 : 0][g.frame], a.x - 20, a.y - 16, pal, 4);
  if (g.ufo) sprite(x, UFO, g.ufo.x - 24, g.ufo.y - 10, { a: '#ff4fd8', b: '#000' }, 4);
  for (const b of g.booms) {
    if (b.text) text(x, b.text, b.x, b.y, { size: 12, color: '#ff4fd8', font: F });
    else { x.fillStyle = G; for (let i = 0; i < 6; i++) x.fillRect(b.x + Math.cos(i) * 14 - 2, b.y + Math.sin(i * 2) * 10 - 2, 4, 4); }
  }
  x.fillStyle = '#fff';
  for (const s of g.shots) x.fillRect(s.x - 2, s.y - 10, 4, 14);
  x.fillStyle = '#ff4fd8';
  for (const b of g.bombs) { x.fillRect(b.x - 2, b.y - 8, 4, 6); x.fillRect(b.x, b.y - 2, 4, 6); }
  if (!(g.hurt > 0 && Math.floor(g.t * 10) % 2)) sprite(x, SHIP, g.x - 20, PLAYER_Y - 10, pal, 4);
  x.fillStyle = G;
  x.fillRect(0, PLAYER_Y + 30, W, 3);
  for (let i = 0; i < g.lives; i++) sprite(x, SHIP, 16 + i * 50, PLAYER_Y + 46, pal, 3);
  if (g.t < 2.5) text(x, 'HOLD TO MOVE + FIRE', W / 2, 560, { size: 12, color: '#fff', font: F });
  if (g.over) {
    x.fillStyle = 'rgba(0,0,0,.8)';
    x.fillRect(0, H / 2 - 50, W, 90);
    text(x, 'TOO SUS', W / 2, H / 2 + 6, { size: 28, color: G, font: F });
  }
}

export default function SusInvaders({ onEnd }) {
  return (
    <CanvasGame W={W} H={H} init={() => newGame()} step={step} draw={draw} onEnd={onEnd} bg="#000" pixel label="Sus Invaders"
      input={{
        down: (g, px) => { g.target = px; g.firing = true; },
        move: (g, px) => { g.target = px; },
        up: (g) => { g.firing = false; },
        key: (g, code) => {
          if (code === 'ArrowLeft') g.keys = -1;
          if (code === 'ArrowRight') g.keys = 1;
          if (code === 'Space' && fire(g)) SOUNDS.shoot();
        },
        keyUp: (g, code) => { if (code === 'ArrowLeft' || code === 'ArrowRight') g.keys = 0; },
      }} />
  );
}
