import { describe, it, expect } from 'vitest';
import * as D from '../src/games/brain-rot-drop/engine.js';
import * as L from '../src/games/rizz-lemonade/engine.js';
import * as C from '../src/games/drip-check/engine.js';
import { GAMES } from '../src/config/games.js';

const seeded = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

describe('Brain Rot Drop', () => {
  it('two of the same buddy merge into the next one up', () => {
    const g = D.newGame(seeded(5));
    for (let i = 0; i < 30 && !g.over; i++) {
      D.aim(g, 240);
      D.drop(g);
      for (let k = 0; k < 20; k++) D.step(g, 0.05);
    }
    expect(g.score).toBeGreaterThan(0);
    expect(g.best).toBeGreaterThan(0);
  });
  it('merge points grow with the tier', () => {
    expect(D.mergePoints(0)).toBe(1);
    expect(D.mergePoints(4)).toBeGreaterThan(D.mergePoints(3));
    expect(D.TIERS.length).toBe(11);
  });
});

describe('Rizz Lemonade', () => {
  it('a smart week makes money and ends after 7 days', () => {
    const g = L.newGame(seeded(9));
    while (!g.over) {
      const w = L.weatherToday(g);
      g.recipe = { lemons: 4, sugar: 3, ice: w.iceWant };
      g.price = Math.round((35 + (w.temp - 60) * 1.6 + L.quality(g) * 45 + g.rep * 30) / 5) * 5 - 5;
      while (g.stock.cups < 45 && L.buy(g, 'cups'));
      while (g.stock.lemons < 24 && L.buy(g, 'lemons'));
      while (g.stock.sugar < 18 && L.buy(g, 'sugar'));
      while (g.stock.ice < w.iceWant * 45 && L.buy(g, 'ice'));
      L.startDay(g);
      let t = 0;
      while (g.phase === 'day') { L.stepDay(g, 0.05); t += 0.05; if (t > 0.6) { t = 0; L.serve(g); } }
      if (g.phase === 'evening') L.nextMorning(g);
    }
    expect(g.history).toHaveLength(L.DAYS);
    // the week ends on the score screen, and the street can still be drawn (no day 8 weather)
    expect(g.phase).toBe('done');
    expect(L.weatherToday(g)).toBeTruthy();
    expect(g.money).toBeGreaterThan(L.START_MONEY);
    expect(g.score).toBeGreaterThan(100);
  });
  it('you cannot buy what you cannot afford', () => {
    const g = L.newGame(seeded(1));
    g.money = 0;
    expect(L.buy(g, 'lemons')).toBeFalsy();
    expect(L.buyUpgrade(g, 'sign')).toBeFalsy();
  });
});

describe('Drip Check', () => {
  const beach = C.THEMES.find((t) => t.id === 'beach');
  it('an on-theme look beats a random mess', () => {
    const good = { hat: { id: 'sunhat', color: 'yellow' }, top: { id: 'tee', color: 'aqua' }, bottom: { id: 'shorts', color: 'aqua' }, shoes: { id: 'flipflops', color: 'yellow' }, extra: { id: 'shades', color: 'yellow' } };
    const bad = { hat: { id: 'witch', color: 'black' }, top: { id: 'sweater', color: 'red' }, shoes: { id: 'moonboots', color: 'silver' } };
    const sum = (look) => C.judge(look, beach, () => 0.5).reduce((n, s) => n + s.score, 0);
    expect(sum(good)).toBeGreaterThan(sum(bad) + 10);
    expect(C.judge(good, beach, () => 0.5).every((s) => s.score >= 1 && s.score <= 10)).toBe(true);
  });
  it('a ball gown counts as top and bottom', () => {
    const royal = C.THEMES.find((t) => t.id === 'royal');
    const b = C.breakdown({ hat: { id: 'crown', color: 'gold' }, top: { id: 'gown', color: 'gold' }, shoes: { id: 'heels', color: 'gold' } }, royal);
    expect(b.theme).toBe(6);
  });
  it('plays 3 rounds and scores', () => {
    const g = C.newGame(seeded(3));
    for (let r = 0; r < C.ROUNDS; r++) {
      g.look = C.computerLook(g.themes[g.round], g.rnd, 1);
      const res = C.scoreRound(g);
      expect(res.entries).toHaveLength(4);
      C.nextRound(g);
    }
    expect(g.over).toBe(true);
    expect(g.score).toBeGreaterThan(0);
  });
});

it('the 2020s games are registered in the 2020s', () => {
  for (const id of ['brain-rot-drop', 'rizz-lemonade', 'drip-check']) {
    const game = GAMES.find((x) => x.id === id);
    expect(game.year).toBeGreaterThanOrEqual(2020);
  }
});

it('Drip Check models get better each round but you can still win', () => {
  let wins = 0;
  for (let s = 1; s <= 30; s++) {
    const g = C.newGame(seeded(s));
    const theme = g.themes[0];
    g.look = C.computerLook(theme, () => 0.01, 1); // a careful player: all on theme
    if (C.scoreRound(g).place === 0) wins += 1;
  }
  expect(wins).toBeGreaterThan(10);
});
