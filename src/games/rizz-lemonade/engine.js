// Rizz Lemonade: a 7-day lemonade stand. Mornings: check the weather, buy
// supplies, set the recipe and price. Days: Brain Rot customers walk by; tap
// SERVE before they get tired of waiting. Evenings: spend profit on upgrades.
// Money is in cents.
export const DAYS = 7;
export const DAY_SECONDS = 40;
export const START_MONEY = 2000;
export const CUPS_PER_PITCHER = 8;
export const MAX_QUEUE = 5;
export const PATIENCE = 4.5; // seconds a customer waits in line

export const WEATHER = {
  sunny: { name: 'Sunny', emoji: '☀️', temp: 80, demand: 1, iceWant: 3 },
  hot: { name: 'Heat wave', emoji: '🥵', temp: 95, demand: 1.45, iceWant: 5 },
  cloudy: { name: 'Cloudy', emoji: '☁️', temp: 66, demand: 0.75, iceWant: 2 },
  rainy: { name: 'Rainy', emoji: '🌧️', temp: 58, demand: 0.4, iceWant: 1 },
};

// Supplies come in packs.
export const SUPPLIES = {
  lemons: { name: 'Lemons', emoji: '🍋', pack: 12, cost: 180 },
  sugar: { name: 'Sugar', emoji: '🍬', pack: 10, cost: 100 },
  ice: { name: 'Ice', emoji: '🧊', pack: 50, cost: 100 },
  cups: { name: 'Cups', emoji: '🥤', pack: 25, cost: 100 },
};

export const UPGRADES = [
  { id: 'sign', name: 'Big Sign', emoji: '🪧', cost: 1500, about: '25% more customers stop by' },
  { id: 'cooler', name: 'Cooler', emoji: '🧊', cost: 1000, about: 'Half your ice survives the night' },
  { id: 'juicer', name: 'Juicer', emoji: '⚙️', cost: 2500, about: 'Serves a customer by itself every 1.5 s' },
  { id: 'mascot', name: 'Nugget Mascot', emoji: '🐥', cost: 3500, about: '20% more customers, and they wait longer' },
  { id: 'pink', name: 'Pink Rizz recipe', emoji: '🩷', cost: 1500, about: 'New drink: people pay 25¢ more' },
  { id: 'galaxy', name: 'Galaxy Slushie', emoji: '🌌', cost: 3000, about: 'New drink: 50¢ more, uses double ice' },
];
export const DRINKS = [
  { id: 'classic', name: 'Classic', needs: null, bonus: 0, iceX: 1 },
  { id: 'pink', name: 'Pink Rizz', needs: 'pink', bonus: 25, iceX: 1 },
  { id: 'galaxy', name: 'Galaxy Slushie', needs: 'galaxy', bonus: 50, iceX: 2 },
];

export const CUSTOMERS = ['Skibidi Snail', 'Ohio Gnome', 'Gyatt Goat', 'Sigma Seal', 'Rizz Raccoon', 'Mewing Owl', 'Fry Frog', 'Nugget Pup'];

const WEATHER_ORDER = ['sunny', 'hot', 'cloudy', 'rainy'];

export function newGame(rnd = Math.random) {
  const forecast = Array.from({ length: DAYS }, (_, i) => {
    const r = rnd();
    // day 1 is always nice
    if (i === 0) return 'sunny';
    return r < 0.4 ? 'sunny' : r < 0.6 ? 'hot' : r < 0.85 ? 'cloudy' : 'rainy';
  });
  return {
    rnd, dayNum: 0, forecast, money: START_MONEY, rep: 0.5,
    stock: { lemons: 0, sugar: 0, ice: 0, cups: 0 },
    recipe: { lemons: 4, sugar: 3, ice: 3 }, price: 50, drink: 'classic', upgrades: [],
    history: [], phase: 'morning', day: null, over: false, score: 0,
  };
}

// After the last day there's no "tomorrow", so stay on the last day's weather.
export const weatherToday = (g) => WEATHER[g.forecast[Math.min(g.dayNum, g.forecast.length - 1)]];
export const has = (g, id) => g.upgrades.includes(id);
export const drinkNow = (g) => DRINKS.find((d) => d.id === g.drink) || DRINKS[0];

export function buy(g, item, packs = 1) {
  const s = SUPPLIES[item];
  if (!s || g.money < s.cost * packs) return false;
  g.money -= s.cost * packs;
  g.stock[item] += s.pack * packs;
  return true;
}

export function buyUpgrade(g, id) {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || has(g, id) || g.money < u.cost) return false;
  g.money -= u.cost;
  g.upgrades.push(id);
  return true;
}

// How good the drink tastes today, 0..1.
export function quality(g) {
  const w = weatherToday(g);
  const { lemons, sugar, ice } = g.recipe;
  let q = 1 - Math.abs(lemons - 4) * 0.13 - Math.abs(sugar - 3) * 0.13 - Math.abs(ice - w.iceWant) * 0.08;
  // sour + not sweet, or sugar bomb
  if (lemons >= sugar + 3) q -= 0.15;
  if (sugar >= lemons + 3) q -= 0.15;
  return Math.max(0, Math.min(1, q));
}

// Most this customer will pay, in cents.
function willPay(g, rnd) {
  const w = weatherToday(g);
  return Math.round(35 + (w.temp - 60) * 1.6 + quality(g) * 45 + drinkNow(g).bonus + g.rep * 30 + (rnd() - 0.5) * 30);
}

export function startDay(g) {
  const w = weatherToday(g);
  const crowd = 26 * w.demand * (0.7 + g.rep * 0.6) * (has(g, 'sign') ? 1.25 : 1) * (has(g, 'mascot') ? 1.2 : 1);
  const count = Math.max(4, Math.round(crowd));
  const spawns = Array.from({ length: count }, () => g.rnd() * (DAY_SECONDS - 6)).sort((a, b) => a - b);
  g.phase = 'day';
  g.day = {
    t: 0, spawns, walkers: [], queue: [], sold: 0, pricey: 0, waited: 0, soldOut: 0, earned: 0,
    pitcher: 0, juice: 0, startMoney: g.money, startStock: { ...g.stock }, msg: '', msgT: 0,
  };
}

// Make a new pitcher if the old one is empty. Returns false if out of stuff.
function fillPitcher(g) {
  const d = g.day;
  if (d.pitcher > 0) return true;
  if (g.stock.lemons < g.recipe.lemons || g.stock.sugar < g.recipe.sugar) return false;
  g.stock.lemons -= g.recipe.lemons;
  g.stock.sugar -= g.recipe.sugar;
  d.pitcher = CUPS_PER_PITCHER;
  return true;
}

// Serve the first customer in line.
export function serve(g) {
  const d = g.day;
  if (g.phase !== 'day' || !d.queue.length) return null;
  const iceNeed = g.recipe.ice * drinkNow(g).iceX;
  if (g.stock.cups < 1 || g.stock.ice < iceNeed || !fillPitcher(g)) {
    d.msg = g.stock.cups < 1 ? 'Out of cups!' : g.stock.ice < iceNeed ? 'Out of ice!' : 'Out of lemons or sugar!';
    d.msgT = 1.5;
    return 'bonk';
  }
  const c = d.queue.shift();
  g.stock.cups -= 1;
  g.stock.ice -= iceNeed;
  d.pitcher -= 1;
  g.money += g.price;
  d.earned += g.price;
  d.sold += 1;
  // good drinks make people tell their friends
  g.rep = Math.max(0, Math.min(1, g.rep + (quality(g) - 0.55) * 0.02));
  c.state = 'happy';
  c.x = 240;
  d.walkers.push(c);
  return 'coin';
}

export function stepDay(g, dt) {
  const ev = [];
  const d = g.day;
  if (g.phase !== 'day') return ev;
  d.t += dt;
  d.msgT = Math.max(0, d.msgT - dt);
  // new customers walk in from the left
  while (d.spawns.length && d.spawns[0] <= d.t) {
    d.spawns.shift();
    d.walkers.push({ who: CUSTOMERS[Math.floor(g.rnd() * CUSTOMERS.length)], x: -30, want: willPay(g, g.rnd), state: 'walking', wait: 0, hue: g.rnd() });
  }
  const patience = PATIENCE * (has(g, 'mascot') ? 1.3 : 1);
  for (const c of d.walkers) {
    if (c.state === 'walking') {
      c.x += 70 * dt;
      if (c.x >= 200) {
        if (c.want < g.price) { c.state = 'pricey'; d.pricey += 1; g.rep = Math.max(0, g.rep - 0.004); }
        else if (d.queue.length >= MAX_QUEUE) { c.state = 'pricey'; }
        else { c.state = 'queue'; d.queue.push(c); }
      }
    } else if (c.state !== 'queue') {
      c.x += 90 * dt;
    }
  }
  for (const c of d.queue) {
    c.wait += dt;
    if (c.wait > patience) { c.state = 'tired'; d.waited += 1; g.rep = Math.max(0, g.rep - 0.012); }
  }
  const left = d.queue.filter((c) => c.state === 'tired');
  if (left.length) { d.queue = d.queue.filter((c) => c.state === 'queue'); for (const c of left) { c.x = 240; } ev.push('bonk'); }
  d.walkers = d.walkers.filter((c) => c.state === 'queue' || c.x < 520);
  // the Juicer serves by itself
  if (has(g, 'juicer')) {
    d.juice += dt;
    if (d.juice >= 1.5) { d.juice = 0; const r = serve(g); if (r === 'coin') ev.push('coin'); }
  }
  if (d.t >= DAY_SECONDS && !d.spawns.length) endDay(g);
  return ev;
}

export function endDay(g) {
  const d = g.day;
  // whoever is still in line gets served or leaves
  d.queue = [];
  // ice melts overnight (the Cooler keeps half)
  const melted = has(g, 'cooler') ? Math.floor(g.stock.ice / 2) : g.stock.ice;
  g.stock.ice -= melted;
  const spent = Object.keys(SUPPLIES).reduce((n, k) => n + Math.max(0, d.startStock[k] - g.stock[k] - (k === 'ice' ? melted : 0)) * (SUPPLIES[k].cost / SUPPLIES[k].pack), 0);
  g.history.push({
    day: g.dayNum + 1, weather: g.forecast[g.dayNum], sold: d.sold, pricey: d.pricey, waited: d.waited,
    earned: d.earned, used: Math.round(spent), melted, rep: g.rep,
  });
  g.dayNum += 1;
  g.phase = g.dayNum >= DAYS ? 'done' : 'evening';
  if (g.phase === 'done') finish(g);
}

export function finish(g) {
  g.over = true;
  // score: profit in dimes (so $50 profit = 500 points), never below 10
  g.score = Math.max(10, Math.round((g.money - START_MONEY) / 10));
}

export const nextMorning = (g) => { g.phase = 'morning'; g.day = null; };
export const money = (cents) => `$${(cents / 100).toFixed(2)}`;
export const WEATHER_IDS = WEATHER_ORDER;
