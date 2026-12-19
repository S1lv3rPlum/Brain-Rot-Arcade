import { describe, it, expect } from 'vitest';
import * as E from '../src/games/mech-mayhem/engine.js';
import * as P from '../src/games/mech-mayhem/parts.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const battle = (build = P.DEFAULT_BUILD, levels = {}, seed = 1) => E.newBattle([{ id: 'me', build, levels }], seeded(seed));
const run = (g, inp, secs) => { for (let i = 0; i < secs * 30; i++) E.step(g, { me: typeof inp === 'function' ? inp(i, g) : inp }, 1 / 30); };

describe('Mech Mayhem parts', () => {
  it('starts with a free walker, brawler, blaster, rockets and shield', () => {
    const gs = P.garageFromSave({});
    expect(gs.build).toMatchObject({ legs: 'walker', body: 'brawler', left: 'blaster', right: 'rockets', gadget: 'shield' });
    expect(gs.coins).toBe(0);
  });
  it('buy, equip and upgrade parts with coins', () => {
    const gs = P.garageFromSave({ coins: 1000 });
    expect(P.equip(gs, 'left', 'laser')).toBe(false);
    expect(P.buyPart(gs, 'weapon', 'laser')).toBe(true);
    expect(P.equip(gs, 'left', 'laser')).toBe(true);
    expect(P.equip(gs, 'right', 'laser')).toBe(true); // both arms can use it
    const before = P.statsOf(gs.build, gs.levels).left.dmg;
    expect(P.upgradePart(gs, 'weapon', 'laser')).toBe(true);
    expect(P.statsOf(gs.build, gs.levels).left.dmg).toBeGreaterThan(before);
    expect(gs.coins).toBeLessThan(1000 - 350);
  });
  it('treads are tougher and slower; hover is fast and fragile', () => {
    const s = (legs) => P.statsOf({ ...P.DEFAULT_BUILD, legs });
    expect(s('treads').hp).toBeGreaterThan(s('walker').hp);
    expect(s('treads').speed).toBeLessThan(s('walker').speed);
    expect(s('hover').speed).toBeGreaterThan(s('walker').speed);
  });
  it('paint, patterns and names, saved; junk ignored', () => {
    const gs = P.garageFromSave({ coins: 500 });
    expect(P.paint(gs, 'main', P.COLORS[1])).toBe(true);
    expect(P.paint(gs, 'name', 'Mr. Hacker')).toBe(false);
    expect(P.buyPattern(gs, 'flames')).toBe(true);
    const again = P.garageFromSave(JSON.parse(JSON.stringify(P.garageToSave(gs))));
    expect(again.build.paint.pattern).toBe('flames');
    expect(again.build.paint.main).toBe(P.COLORS[1]);
    const junk = P.garageFromSave({ coins: -5, owned: ['weapon:nuke'], build: { left: 'homing', paint: { pattern: 'camo' } }, levels: { 'weapon:blaster': 99 } });
    expect(junk.coins).toBe(0);
    expect(junk.build.left).toBe('blaster'); // not owned
    expect(junk.build.paint.pattern).toBe('plain');
    expect(junk.levels['weapon:blaster']).toBe(P.MAX_LV);
  });
});

describe('Mech Mayhem battle', () => {
  it('waves of robots arrive, with a boss on wave 5', () => {
    expect(E.waveList(5, seeded(1))[0]).toBe('megabot');
    expect(E.waveList(10, seeded(1))[0]).toBe('duck');
    expect(E.waveList(15, seeded(1))[0]).toBe('toast');
    expect(E.waveList(2, seeded(1)).length).toBeGreaterThan(E.waveList(1, seeded(1)).length - 1);
    const g = battle();
    run(g, {}, 5);
    expect(g.wave).toBe(1);
    expect(g.bots.length).toBeGreaterThan(0);
  });

  it('holding fire auto-aims and wins the first waves', () => {
    const g = battle();
    // kite in a circle and fire both arms
    run(g, (i) => ({ mx: Math.cos(i / 40), mz: Math.sin(i / 40), fireL: true, fireR: true }), 60);
    expect(g.kills).toBeGreaterThan(5);
    expect(g.wave).toBeGreaterThan(1);
    expect(g.coins).toBeGreaterThan(0);
    expect(E.points(g)).toBeGreaterThan(0);
  });

  it('a mech that just stands there eventually goes down', () => {
    const g = battle();
    run(g, {}, 200);
    expect(g.over).toBe(true);
  });

  it('the shield blocks damage', () => {
    const g = battle();
    const m = g.mechs[0];
    E.step(g, { me: { gadget: true } }, 1 / 30);
    expect(m.shieldT).toBeGreaterThan(0);
    E.hurt(g, m, 50, null);
    expect(m.hp).toBe(m.max);
    expect(m.cdG).toBeGreaterThan(0);
  });

  it('jump jets leap up and slam down', () => {
    const build = { ...P.DEFAULT_BUILD, gadget: 'jets' };
    const g = battle(build);
    const m = g.mechs[0];
    E.step(g, { me: { gadget: true } }, 1 / 30);
    let top = 0;
    for (let i = 0; i < 60; i++) { E.step(g, { me: {} }, 1 / 30); top = Math.max(top, m.y); }
    expect(top).toBeGreaterThan(2);
    expect(m.y).toBe(0);
  });

  it('the repair drone heals', () => {
    const g = battle({ ...P.DEFAULT_BUILD, gadget: 'repair' });
    const m = g.mechs[0];
    m.hp = 20;
    E.step(g, { me: { gadget: true } }, 1 / 30);
    run(g, {}, 3.5);
    expect(m.hp).toBeGreaterThan(60);
  });

  it('the laser melts a robot in range; homing missiles chase', () => {
    for (const w of ['laser', 'homing', 'plasma']) {
      const g = E.newBattle([{ id: 'me', build: { ...P.DEFAULT_BUILD, left: w } }], seeded(3), { waves: false });
      g.bots.push({ id: 7, kind: 'walker', team: 1, x: 6, z: 6, y: 0, r: 1, hp: 55, max: 55, cd: 99, stompCd: 9, yaw: 0, hurt: 0, wob: 0 });
      run(g, { fireL: true }, 4);
      expect(g.kills, w).toBe(1);
    }
  });

  it("the rubber duck's stomp ring can be jumped over", () => {
    const g = E.newBattle([{ id: 'me', build: { ...P.DEFAULT_BUILD, gadget: 'jets' } }], seeded(1), { waves: false });
    const m = g.mechs[0];
    m.x = 0; m.z = 6;
    g.rings.push({ x: 0, z: 0, r: 2, speed: 14, dmg: 16, team: 1, hit: [] });
    E.step(g, { me: { gadget: true } }, 1 / 30);
    run(g, {}, 1);
    expect(m.hp).toBe(m.max);
    const g2 = E.newBattle([{ id: 'me', build: P.DEFAULT_BUILD }], seeded(1), { waves: false });
    g2.mechs[0].x = 0; g2.mechs[0].z = 6;
    g2.rings.push({ x: 0, z: 0, r: 2, speed: 14, dmg: 16, team: 1, hit: [] });
    run(g2, {}, 1);
    expect(g2.mechs[0].hp).toBe(g2.mechs[0].max - 16);
  });

  it('mechs stay in the arena and out of the walls', () => {
    const g = battle();
    const r = seeded(5);
    run(g, () => ({ mx: r() * 2 - 1, mz: r() * 2 - 1, fireL: r() < 0.5, fireR: r() < 0.5, gadget: r() < 0.05 }), 60);
    const m = g.mechs[0];
    expect(Math.abs(m.x)).toBeLessThanOrEqual(E.HALF);
    expect(Number.isFinite(m.x + m.z + m.hp)).toBe(true);
    for (const b of E.COVER) expect(Math.abs(m.x - b.x) < b.w && Math.abs(m.z - b.z) < b.d && m.y < b.h).toBe(false);
  });
});
