import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GAMES } from '../src/config/games.js';

// Every game in the arcade has to be wired to a screen, or tapping Enter
// just bounces kids back to the world. This reads GameHost's list of
// screens and the multiplayer list, and checks every game is on one.
const host = readFileSync(new URL('../src/games/GameHost.jsx', import.meta.url), 'utf8');
const listed = new Set([...host.matchAll(/^\s+'([a-z0-9-]+)': [A-Z][A-Za-z0-9]*,$/gm)].map((m) => m[1]));
const lazyNames = new Set([...host.matchAll(/^const ([A-Z][A-Za-z0-9]*) = lazy\(/gm)].map((m) => m[1]));
const mp = readFileSync(new URL('../src/games/multiplayer/registry.js', import.meta.url), 'utf8');

describe('every game opens', () => {
  // games with a link open their own website instead
  it('each solo game has a screen in GameHost', () => {
    const missing = GAMES.filter((g) => !g.multiplayer && !g.link && !listed.has(g.id)).map((g) => g.id);
    expect(missing).toEqual([]);
  });
  it('each multiplayer game is in the multiplayer list', () => {
    const missing = GAMES.filter((g) => g.multiplayer && !mp.includes(`'${g.id}'`)).map((g) => g.id);
    expect(missing).toEqual([]);
  });
  it('every screen GameHost lists is actually loaded', () => {
    const used = [...host.matchAll(/^\s+'[a-z0-9-]+': ([A-Z][A-Za-z0-9]*),$/gm)].map((m) => m[1]);
    for (const name of used) expect(lazyNames.has(name) || host.includes(`import ${name} `)).toBe(true);
  });
  it('every game has an icon', () => {
    const icons = readFileSync(new URL('../src/icons/places.js', import.meta.url), 'utf8');
    const missing = GAMES.filter((g) => g.onRing !== false && !icons.includes(`'${g.id}': \``)).map((g) => g.id);
    expect(missing).toEqual([]);
  });
});
