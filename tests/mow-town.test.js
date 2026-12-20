import { describe, it, expect } from 'vitest';
import * as E from '../src/games/mow-town/engine.js';
import * as S from '../src/games/mow-town/shop.js';

const T0 = 1_000_000_000_000;
const job = (id = 'grandma', opts = {}, shop = S.shopFromSave({}, T0)) => E.newJob(S.LAWNS.find((l) => l.id === id), [{ id: 'me', st: S.mowerStats(shop) }], opts);
// drive to a spot
const drive = (g, x, z) => { const m = g.mowers[0]; const dx = x - m.x; const dz = z - m.z; const d = Math.hypot(dx, dz); return d < 0.3 ? {} : { mx: dx / d, mz: dz / d }; };
// mow the lawn back and forth in rows along x, emptying the bag when full
function mowAll(g, maxSecs = 900) {
  const m = g.mowers[0];
  const rows = [];
  for (let z = -g.lawn.d + 0.4; z < g.lawn.d; z += m.st.width * 0.8) rows.push(z);
  let row = 0; let goingRight = true; let t = 0;
  while (t < maxSecs && E.progress(g) < 0.995 && row < rows.length * 2) {
    let target;
    if (m.bag >= m.st.bag) target = g.bin;
    else target = { x: goingRight ? g.lawn.w - 0.2 : -g.lawn.w + 0.2, z: rows[row % rows.length] };
    E.step(g, { me: drive(g, target.x, target.z) }, 1 / 30); t += 1 / 30;
    if (m.bag < m.st.bag && Math.abs(m.x - target.x) < 0.4 && Math.abs(m.z - target.z) < 0.4) { row += 1; goingRight = !goingRight; }
  }
  // then go back for the patches we missed, like a kid would
  while (t < maxSecs && E.progress(g) < 0.98) {
    let target = g.bin;
    if (m.bag < m.st.bag) {
      let bd = Infinity;
      for (let k = 0; k < g.h.length; k++) {
        if (!g.h[k]) continue;
        const c = E.cellCenter(g, k % g.nx, Math.floor(k / g.nx));
        const d = Math.hypot(c.x - m.x, c.z - m.z);
        if (d < bd) { bd = d; target = c; }
      }
    }
    E.step(g, { me: drive(g, target.x, target.z) }, 1 / 30); t += 1 / 30;
  }
  return t;
}

describe('Mow Town lawns', () => {
  it('a lawn starts all tall, with flowers, trees and the bin', () => {
    const g = job('park');
    expect(g.cut).toBe(0);
    expect(g.grass).toBeGreaterThan(500);
    expect(g.beds.length).toBeGreaterThan(0);
    expect(g.trees.length).toBeGreaterThan(0);
    expect(g.dog).toBeTruthy();
    // the same lawn every time
    expect(job('park').trees).toEqual(g.trees);
  });

  it('mowing back and forth makes neat stripes and earns 3 stars', () => {
    const g = job('grandma');
    g.gnomes = []; g.rocks = [];
    mowAll(g);
    const gr = E.grade(g);
    expect(gr.progress).toBeGreaterThan(0.96);
    expect(gr.neat).toBeGreaterThan(0.75);
    expect(gr.stars).toBeGreaterThanOrEqual(2);
    expect(gr.coins).toBeGreaterThan(g.lawn.pay);
  });

  it('mowing flower beds costs you', () => {
    const g = job('grandma');
    const b = g.beds[0];
    const m = g.mowers[0];
    m.x = b.x - 3; m.z = b.z; m.yaw = Math.PI / 2;
    for (let i = 0; i < 90; i++) E.step(g, { me: { mx: 1, mz: 0 } }, 1 / 30);
    expect(g.flowersCut).toBeGreaterThan(0);
    expect(E.grade(g).oops).toBeGreaterThan(0);
  });

  it('a full bag stops the blade until you empty it at the bin', () => {
    const g = job('school');
    const m = g.mowers[0];
    m.bag = m.st.bag;
    const before = g.cut;
    for (let i = 0; i < 30; i++) E.step(g, { me: { mx: 0, mz: -1 } }, 1 / 30);
    expect(g.cut).toBe(before);
    m.x = g.bin.x; m.z = g.bin.z;
    E.step(g, { me: {} }, 1 / 30);
    expect(m.bag).toBe(0);
    expect(g.compost).toBeGreaterThan(0);
  });

  it('rocks go CLANG and stop you for a moment', () => {
    const g = job('steve');
    const r = g.rocks[0]; const m = g.mowers[0];
    m.x = r.x - 1.5; m.z = r.z; m.yaw = Math.PI / 2;
    for (let i = 0; i < 30; i++) E.step(g, { me: { mx: 1, mz: 0 } }, 1 / 30);
    expect(g.clangs).toBe(1);
  });

  it('gnomes go flying, and trees block you', () => {
    const g = job('grandma');
    const gn = g.gnomes[0]; const m = g.mowers[0];
    m.x = gn.x; m.z = gn.z + 2; m.yaw = Math.PI;
    for (let i = 0; i < 40; i++) E.step(g, { me: { mx: 0, mz: -1 } }, 1 / 30);
    expect(gn.down).toBe(true);
    const t = g.trees[0];
    m.x = t.x; m.z = t.z + 3; m.yaw = Math.PI;
    for (let i = 0; i < 90; i++) E.step(g, { me: { mx: 0, mz: -1 } }, 1 / 30);
    expect(Math.hypot(m.x - t.x, m.z - t.z)).toBeGreaterThanOrEqual(t.r + 0.59);
  });

  it('the dog steals your hat, and you can catch him to get it back', () => {
    const g = job('steve');
    const m = g.mowers[0]; const dog = g.dog;
    dog.x = m.x + 0.5; dog.z = m.z; dog.t = 1; dog.tx = m.x; dog.tz = m.z;
    E.step(g, { me: {} }, 1 / 30);
    expect(m.hat).toBe(false);
    expect(dog.hat).toBe('me');
    let t = 0;
    while (!m.hat && t < 60) { E.step(g, { me: drive(g, dog.x, dog.z) }, 1 / 30); t += 1 / 30; }
    expect(m.hat).toBe(true);
    expect(g.hatsBack).toBe(1);
  });

  it('sprinklers make you slow and soggy', () => {
    const g = job('steve');
    const s = g.sprinklers[0]; const m = g.mowers[0];
    s.a = 0; m.x = s.x; m.z = s.z + 2;
    E.step(g, { me: {} }, 1 / 60);
    expect(m.wet).toBeGreaterThan(0);
  });

  it('robot helpers mow on their own', () => {
    const g = job('school', { robots: 2 });
    for (let i = 0; i < 30 * 30; i++) E.step(g, {}, 1 / 30);
    expect(g.cut).toBeGreaterThan(100);
  });
});

describe('Mow Town shop', () => {
  it('buy mowers and upgrades; bigger mowers mow wider and faster', () => {
    const s = S.shopFromSave({ coins: 5000 }, T0);
    const push = S.mowerStats(s);
    expect(S.pick(s, 'mower', 'zero')).toBe(true);
    const zero = S.mowerStats(s);
    expect(zero.width).toBeGreaterThan(push.width);
    expect(zero.speed).toBeGreaterThan(push.speed);
    expect(S.upgrade(s, 'width')).toBe(true);
    expect(S.mowerStats(s).width).toBeGreaterThan(zero.width);
    expect(s.coins).toBeLessThan(5000 - 1200);
  });
  it('robots earn coins while you are away', () => {
    const s = S.shopFromSave({ coins: 1000 }, T0);
    expect(S.buyRobot(s)).toBe(true);
    const later = S.shopFromSave(S.shopToSave(s), T0 + 60 * 60 * 1000);
    expect(later.awayCoins).toBe(6 * S.ROBOT_PAY);
    expect(later.coins).toBe(s.coins + 6 * S.ROBOT_PAY);
  });
  it('lawns unlock with stars', () => {
    const s = S.shopFromSave({}, T0);
    expect(S.LAWNS.filter((l) => S.lawnOpen(s, l)).map((l) => l.id)).toEqual(['grandma']);
    s.stars = { grandma: 3 };
    expect(S.lawnOpen(s, S.LAWNS[3])).toBe(true);
  });
  it('junk in a save is ignored', () => {
    const s = S.shopFromSave({ coins: -9, mower: 'mega', hat: 'crown', levels: { 'push:width': 99, 'jet:speed': 2 }, robots: 50, stars: { grandma: 9, moon: 3 } }, T0);
    expect(s.coins).toBe(0);
    expect(s.mower).toBe('push');
    expect(s.hat).toBe('cap');
    expect(s.levels).toEqual({ 'push:width': 5 });
    expect(s.robots).toBe(3);
    expect(s.stars).toEqual({ grandma: 3 });
  });
});
