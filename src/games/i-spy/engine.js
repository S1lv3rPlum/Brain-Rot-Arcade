// I Spy Rot: find the things on your list hidden in a messy pile or a
// picture. Easy levels show a picture and word for each thing; harder
// levels give a riddle ("I spy something yellow that you peel"). Later
// pictures are huge: pinch or use + and - to zoom, drag to look around.
export const BASE_W = 600;
export const BASE_H = 800;

// emoji, name, riddle ("I spy something ..."), where it can show up
const I = (e, name, riddle, tags) => ({ e, name, riddle, tags: tags.split(' ') });
export const ITEMS = [
  I('⚽', 'soccer ball', 'black and white that you kick', 'toys beach park'),
  I('🏀', 'basketball', 'orange that bounces into a hoop', 'toys park'),
  I('🧸', 'teddy bear', 'soft and brown that you hug', 'toys'),
  I('🚗', 'car', 'red with four wheels', 'toys park'),
  I('🚀', 'rocket', 'that blasts off into space', 'toys space'),
  I('🎈', 'balloon', 'that floats on a string', 'toys park'),
  I('🪁', 'kite', 'that flies in the wind', 'toys beach park'),
  I('🎸', 'guitar', 'with strings that you strum', 'toys'),
  I('🥁', 'drum', 'that goes BOOM when you hit it', 'toys'),
  I('🦆', 'duck', 'yellow that says quack', 'toys park'),
  I('🎲', 'dice', 'with dots on every side', 'toys'),
  I('🧩', 'puzzle piece', 'that fits with others to make a picture', 'toys'),
  I('🪀', 'yo-yo', 'that goes up and down on a string', 'toys'),
  I('🎮', 'game controller', 'that you play video games with', 'toys'),
  I('🎁', 'present', 'wrapped up with a bow', 'toys'),
  I('🤖', 'robot', 'made of metal that beeps', 'toys space'),
  I('🦖', 'dinosaur', 'that roared a long, long time ago', 'toys'),
  I('👑', 'crown', 'gold that a king or queen wears', 'toys'),
  I('🔔', 'bell', 'that goes ding dong', 'toys night'),
  I('🍌', 'banana', 'yellow that you peel', 'food kitchen'),
  I('🍎', 'apple', 'red and crunchy that grows on a tree', 'food kitchen'),
  I('🍕', 'pizza', 'cheesy and cut into triangles', 'food kitchen'),
  I('🍩', 'donut', 'round with a hole in the middle', 'food kitchen'),
  I('🍦', 'ice cream', 'cold and sweet on a cone', 'food beach park'),
  I('🧁', 'cupcake', 'with frosting on top', 'food kitchen'),
  I('🍪', 'cookie', 'round with chocolate chips', 'food kitchen'),
  I('🍉', 'watermelon', 'green outside and red inside', 'food beach'),
  I('🥕', 'carrot', 'orange that bunnies love', 'food kitchen'),
  I('🍓', 'strawberry', 'red with tiny seeds on the outside', 'food kitchen'),
  I('🌽', 'corn', 'yellow that grows on a cob', 'food kitchen'),
  I('🥚', 'egg', 'that a chicken lays', 'food kitchen'),
  I('🧀', 'cheese', 'yellow with holes that mice love', 'food kitchen'),
  I('🍞', 'bread', 'that you make a sandwich with', 'food kitchen'),
  I('🥨', 'pretzel', 'twisty and salty', 'food kitchen'),
  I('🍔', 'burger', 'with a bun on the top and bottom', 'food kitchen'),
  I('🌮', 'taco', 'crunchy and folded with yummy stuff inside', 'food kitchen'),
  I('🧃', 'juice box', 'a drink with a little straw', 'food kitchen park'),
  I('🍳', 'frying pan', 'that cooks eggs', 'kitchen'),
  I('🥄', 'spoon', 'that you eat soup with', 'kitchen'),
  I('☕', 'mug', 'that holds a hot drink', 'kitchen'),
  I('⏰', 'alarm clock', 'that rings to wake you up', 'kitchen night'),
  I('🐱', 'cat', 'that says meow', 'park night'),
  I('🐶', 'dog', 'that says woof', 'park'),
  I('🐸', 'frog', 'green that hops and says ribbit', 'park night'),
  I('🐢', 'turtle', 'with a shell on its back', 'beach park'),
  I('🐙', 'octopus', 'with eight arms', 'beach'),
  I('🐠', 'fish', 'that swims and blows bubbles', 'beach'),
  I('🦀', 'crab', 'red that walks sideways', 'beach'),
  I('🐳', 'whale', 'big and blue that sprays water', 'beach'),
  I('🦈', 'shark', 'with lots of sharp teeth in the sea', 'beach'),
  I('🦋', 'butterfly', 'with pretty wings that flutters', 'park'),
  I('🐝', 'bee', 'that buzzes and makes honey', 'park'),
  I('🐌', 'snail', 'slow with a shell', 'park night'),
  I('🦄', 'unicorn', 'with one horn on its head', 'toys'),
  I('🐧', 'penguin', 'black and white that waddles', 'toys'),
  I('🦉', 'owl', 'that says hoo hoo at night', 'night'),
  I('⭐', 'star', 'yellow with five points', 'space night'),
  I('🌙', 'moon', 'that shines at night', 'space night'),
  I('☀️', 'sun', 'hot and bright in the sky', 'beach'),
  I('🌈', 'rainbow', 'with lots of colors in the sky', 'park'),
  I('⛄', 'snowman', 'made of snow with a carrot nose', 'toys'),
  I('🌵', 'cactus', 'green and pointy', 'park'),
  I('🌻', 'sunflower', 'a big yellow flower', 'park'),
  I('🍄', 'mushroom', 'red with white dots', 'park night'),
  I('🐚', 'shell', 'you find on the beach', 'beach'),
  I('⛱️', 'umbrella', 'that keeps you in the shade at the beach', 'beach'),
  I('🌴', 'palm tree', 'a tall tree with coconuts', 'beach'),
  I('🕶️', 'sunglasses', 'cool shades for sunny days', 'beach'),
  I('🪐', 'planet', 'with a ring around it', 'space'),
  I('👽', 'alien', 'green from outer space', 'space'),
  I('🛸', 'flying saucer', 'that aliens fly around in', 'space'),
  I('☄️', 'comet', 'with a fiery tail', 'space'),
  I('🔭', 'telescope', 'that helps you see faraway stars', 'space night'),
  I('🧲', 'magnet', 'that sticks to metal', 'toys'),
  I('🔑', 'key', 'that opens a lock', 'night'),
  I('🔦', 'flashlight', 'that lights up the dark', 'night'),
  I('✏️', 'pencil', 'that you write with', 'toys'),
  I('📚', 'books', 'that you read', 'toys'),
  I('🎩', 'top hat', 'tall and black that magicians wear', 'toys'),
  I('👟', 'sneaker', 'that you wear on your foot', 'toys park'),
  I('🧦', 'sock', 'that keeps your toes warm', 'toys'),
  I('🧠', 'brain', 'pink and squishy that does your thinking', 'toys space'),
  I('🗿', 'stone face', 'a big stone head that looks very serious', 'toys space'),
];

export const LEVELS = [
  { name: 'Toy Pile', theme: 'pile', pool: 'toys', count: 34, finds: 4, size: [80, 120], zoom: 1, clue: 'picture' },
  { name: 'Beach Day', theme: 'beach', pool: 'beach', count: 30, finds: 5, size: [70, 100], zoom: 1, clue: 'picture' },
  { name: 'Snack Pile', theme: 'pile', pool: 'food', count: 60, finds: 5, size: [62, 96], zoom: 1, clue: 'picture' },
  { name: 'Space Trip', theme: 'space', pool: 'space', count: 44, finds: 5, size: [56, 86], zoom: 1.4, clue: 'riddle' },
  { name: 'Kitchen Chaos', theme: 'kitchen', pool: 'kitchen', count: 70, finds: 6, size: [52, 80], zoom: 1.7, clue: 'riddle' },
  { name: 'Brain Rot Pile', theme: 'pile', pool: 'all', count: 150, finds: 6, size: [52, 80], zoom: 2, clue: 'riddle' },
  { name: 'Arcade Park', theme: 'park', pool: 'park', count: 120, finds: 7, size: [46, 76], zoom: 2.4, clue: 'riddle' },
  { name: 'Mega Pile', theme: 'pile', pool: 'all', count: 280, finds: 7, size: [46, 72], zoom: 2.8, clue: 'riddle' },
  { name: 'Night Park', theme: 'night', pool: 'night park', count: 210, finds: 8, size: [42, 70], zoom: 3.2, clue: 'riddle' },
];

export const FIND_PTS = 30;
export const PEEK_COST = 5;
export const SPARKLE_COST = 10;

const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function poolFor(level) {
  const L = LEVELS[level];
  if (L.pool === 'all') return ITEMS;
  const tags = L.pool.split(' ');
  const p = ITEMS.filter((it) => it.tags.some((t) => tags.includes(t)));
  // scenes also get a sprinkle of random toys so it isn't too obvious
  return p;
}

// Build a picture: the things to find appear exactly once; everything else
// is a decoy. Things to find never get buried under a later decoy.
export function makeScene(level, rnd = Math.random) {
  const L = LEVELS[level];
  const W = Math.round(BASE_W * L.zoom);
  const H = Math.round(BASE_H * L.zoom);
  const pool = poolFor(level);
  const targets = shuffle([...pool], rnd).slice(0, L.finds);
  const tset = new Set(targets.map((t) => t.e));
  const decoyPool = (L.theme === 'pile' ? pool : [...pool, ...ITEMS.filter((it) => it.tags.includes('toys'))]).filter((it) => !tset.has(it.e));
  const size = () => L.size[0] + rnd() * (L.size[1] - L.size[0]);
  const place = (s) => ({ x: s / 2 + rnd() * (W - s), y: s / 2 + rnd() * (H - s) });
  const things = [];
  const nDecoys = L.count - L.finds;
  // targets go somewhere in the back 40% .. front of the pile
  const slots = targets.map(() => Math.floor(nDecoys * (0.4 + rnd() * 0.6)));
  for (let k = 0; k <= nDecoys; k++) {
    slots.forEach((slot, ti) => {
      if (slot === k) {
        const s = size() * 0.95;
        let p = place(s);
        for (let tries = 0; tries < 30 && things.some((t) => t.target && Math.hypot(t.x - p.x, t.y - p.y) < (t.s + s) * 0.5); tries++) p = place(s);
        things.push({ ...targets[ti], ...p, s, rot: (rnd() - 0.5) * 0.9, target: true });
      }
    });
    if (k === nDecoys) break;
    const it = decoyPool[Math.floor(rnd() * decoyPool.length)];
    const s = size();
    let p = place(s);
    // don't cover a target that's already down
    let hits = true;
    for (let tries = 0; tries < 12 && hits; tries++) {
      hits = things.some((t) => t.target && Math.hypot(t.x - p.x, t.y - p.y) < (t.s + s) * 0.42);
      if (hits) p = place(s);
    }
    const thing = { ...it, ...p, s, rot: (rnd() - 0.5) * 1.1, target: false };
    // no room? slide it underneath everything instead
    if (hits) things.unshift(thing); else things.push(thing);
  }
  return { W, H, things, targets: targets.map((t) => ({ ...t, found: false, peeked: false })), theme: L.theme };
}

export function newGame(level = 0, rnd = Math.random) {
  const scene = makeScene(level, rnd);
  return { level, scene, score: 0, found: 0, misses: 0, over: false, won: false, sparkle: null };
}

// What's under a tap (in picture coordinates): the thing drawn on top.
export function thingAt(g, x, y) {
  const list = g.scene.things;
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i];
    if (Math.hypot(t.x - x, t.y - y) < t.s * 0.48) return t;
  }
  return null;
}

export function tap(g, x, y) {
  if (g.over) return null;
  // a target counts if it's anywhere under your finger, even partly hidden
  const hit = g.scene.things.find((t) => t.target && Math.hypot(t.x - x, t.y - y) < t.s * 0.5 && !g.scene.targets.find((q) => q.e === t.e).found);
  if (hit) {
    const tg = g.scene.targets.find((q) => q.e === hit.e);
    tg.found = true;
    g.found += 1;
    g.score += FIND_PTS;
    if (g.sparkle === hit.e) g.sparkle = null;
    if (g.found >= g.scene.targets.length) { g.over = true; g.won = true; }
    return { found: tg, thing: hit };
  }
  g.misses += 1;
  return { miss: thingAt(g, x, y) };
}

export function peek(g, e) {
  const t = g.scene.targets.find((q) => q.e === e);
  if (!t || t.peeked || t.found) return false;
  t.peeked = true;
  g.score = Math.max(0, g.score - PEEK_COST);
  return true;
}

export function sparkle(g, e) {
  const t = g.scene.targets.find((q) => q.e === e);
  if (!t || t.found) return null;
  g.sparkle = e;
  g.score = Math.max(0, g.score - SPARKLE_COST);
  return g.scene.things.find((x) => x.target && x.e === e);
}

export function stop(g) { g.over = true; }
