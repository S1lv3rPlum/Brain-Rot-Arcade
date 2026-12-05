// Patterns for outer walls, wallpapers, and floors, drawn on small canvases.
import * as THREE from 'three';
import { WALLPAPERS, FLOORS } from '../config/home.js';

const cache = new Map();

function make(key, draw, size = 128) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, t);
  return t;
}

// Returns a texture that repeats `rx` x `ry` times. Clones share the image.
function repeated(base, rx, ry) {
  const k = `${base.uuid}:${rx}:${ry}`;
  if (cache.has(k)) return cache.get(k);
  const t = base.clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  cache.set(k, t);
  return t;
}

// Light patterns (siding, stucco) are mostly white so the paint color shows.
const WALL_DRAW = {
  siding: (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    g.fillStyle = 'rgba(0,0,0,.14)';
    for (let y = 0; y < s; y += s / 8) g.fillRect(0, y + s / 8 - 4, s, 4);
  },
  stucco: (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
      g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
    }
  },
  brick: (g, s) => {
    g.fillStyle = '#e8dccb'; g.fillRect(0, 0, s, s);
    const h = s / 8;
    for (let r = 0; r < 8; r++) {
      const off = r % 2 ? s / 8 : 0;
      for (let x = -s / 4; x < s; x += s / 4) {
        g.fillStyle = ['#b84a32', '#c2553b', '#a8432e'][(r + Math.round(x)) % 3];
        g.fillRect(x + off + 2, r * h + 2, s / 4 - 4, h - 4);
      }
    }
  },
  stone: (g, s) => {
    g.fillStyle = '#6f6a73'; g.fillRect(0, 0, s, s);
    const h = s / 5;
    for (let r = 0; r < 5; r++) {
      let x = r % 2 ? -s / 6 : 0;
      while (x < s) {
        const w = s / 5 + ((r * 7 + Math.round(x)) % 3) * 8;
        g.fillStyle = ['#a7a1ab', '#9a95a0', '#b5b0b8'][(r + Math.round(x / 10)) % 3];
        g.beginPath();
        if (g.roundRect) g.roundRect(x + 3, r * h + 3, w - 6, h - 6, 8); else g.rect(x + 3, r * h + 3, w - 6, h - 6);
        g.fill();
        x += w;
      }
    }
  },
  logs: (g, s) => {
    const h = s / 6;
    for (let r = 0; r < 6; r++) {
      const grd = g.createLinearGradient(0, r * h, 0, r * h + h);
      grd.addColorStop(0, '#6b3f1f'); grd.addColorStop(0.5, '#a5683a'); grd.addColorStop(1, '#5a3418');
      g.fillStyle = grd; g.fillRect(0, r * h, s, h);
    }
  },
  candy: (g, s) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
    g.fillStyle = '#ff5c8a';
    for (let i = -s; i < s * 2; i += s / 4) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s / 8, 0); g.lineTo(i + s / 8 - s, s); g.lineTo(i - s, s); g.fill();
    }
  },
  ice: (g, s) => {
    g.fillStyle = '#dff6ff'; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(120,190,230,.8)'; g.lineWidth = 3;
    const h = s / 4;
    for (let r = 0; r < 4; r++) {
      g.strokeRect((r % 2 ? s / 4 : 0) + 1, r * h + 1, s / 2 - 2, h - 2);
      g.strokeRect((r % 2 ? -s / 4 : s / 2) + 1, r * h + 1, s / 2 - 2, h - 2);
      g.strokeRect((r % 2 ? s * 0.75 : 0) + 1, r * h + 1, s / 2 - 2, h - 2);
    }
  },
  haunted: (g, s) => {
    g.fillStyle = '#2e2838'; g.fillRect(0, 0, s, s);
    const w = s / 6;
    for (let i = 0; i < 6; i++) {
      g.fillStyle = ['#4a4058', '#3d3549', '#554a63'][i % 3];
      g.fillRect(i * w + 2, 0, w - 4, s);
      g.fillStyle = '#1b1622';
      g.fillRect(i * w + w / 2 - 2, ((i * 37) % s), 4, 4);
    }
    g.strokeStyle = 'rgba(120,255,160,.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(10, 20); g.lineTo(30, 40); g.lineTo(18, 60); g.stroke();
  },
};

export function wallTexture(id, rx = 1, ry = 1) {
  const draw = WALL_DRAW[id] || WALL_DRAW.siding;
  return repeated(make(`wall-${id}`, draw), rx, ry);
}

const PAPER_DRAW = {
  plain: (g, s, [a, b]) => { g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b; g.fillRect(0, s - 10, s, 10); },
  stripes: (g, s, [a, b]) => { g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b; for (let x = 0; x < s; x += s / 4) g.fillRect(x, 0, s / 8, s); },
  polka: (g, s, [a, b]) => {
    g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b;
    for (const [x, y] of [[s / 4, s / 4], [s * 0.75, s * 0.75], [s * 0.75, s / 4], [s / 4, s * 0.75]]) { g.beginPath(); g.arc(x, y, s / 12, 0, 7); g.fill(); }
  },
  stars: (g, s, [a, b]) => {
    g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b;
    const star = (x, y, r) => {
      g.beginPath();
      for (let i = 0; i < 10; i++) { const rr = i % 2 ? r / 2.4 : r; const t = (i / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); }
      g.fill();
    };
    star(s / 4, s / 4, s / 10); star(s * 0.72, s * 0.6, s / 14); star(s * 0.3, s * 0.82, s / 18);
  },
  bricks: (g, s, [a, b]) => {
    g.fillStyle = b; g.fillRect(0, 0, s, s); g.fillStyle = a;
    for (let r = 0; r < 6; r++) for (let x = -s / 3; x < s; x += s / 3) g.fillRect(x + (r % 2 ? s / 6 : 0) + 3, r * (s / 6) + 3, s / 3 - 6, s / 6 - 6);
  },
  candy: (g, s, [a, b]) => { g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b; for (let x = 0; x < s; x += s / 3) g.fillRect(x, 0, s / 10, s); g.fillRect(0, 0, s, 4); },
  space: (g, s, [a, b]) => {
    g.fillStyle = a; g.fillRect(0, 0, s, s);
    g.fillStyle = b; g.beginPath(); g.arc(s * 0.7, s * 0.3, s / 7, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 30; i++) g.fillRect((i * 53) % s, (i * 97) % s, 2, 2);
  },
};

export function wallpaperTexture(id, rx = 1, ry = 1) {
  const p = WALLPAPERS.find((w) => w.id === id) || WALLPAPERS[0];
  return repeated(make(`paper-${p.id}`, (g, s) => (PAPER_DRAW[p.id] || PAPER_DRAW.plain)(g, s, p.colors)), rx, ry);
}

const FLOOR_DRAW = {
  wood: (g, s, [a, b]) => { for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, (i * s) / 4, s, s / 4); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(((i * 41) % s), (i * s) / 4, 3, s / 4); } },
  carpet: (g, s, [a, b]) => { g.fillStyle = a; g.fillRect(0, 0, s, s); for (let i = 0; i < 300; i++) { g.fillStyle = b; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); } },
  tiles: (g, s, [a, b]) => { g.fillStyle = b; g.fillRect(0, 0, s, s); g.fillStyle = a; g.fillRect(3, 3, s / 2 - 6, s / 2 - 6); g.fillRect(s / 2 + 3, 3, s / 2 - 6, s / 2 - 6); g.fillRect(3, s / 2 + 3, s / 2 - 6, s / 2 - 6); g.fillRect(s / 2 + 3, s / 2 + 3, s / 2 - 6, s / 2 - 6); },
  checker: (g, s, [a, b]) => { g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b; g.fillRect(0, 0, s / 2, s / 2); g.fillRect(s / 2, s / 2, s / 2, s / 2); },
  grass: (g, s, [a, b]) => { g.fillStyle = a; g.fillRect(0, 0, s, s); g.strokeStyle = b; g.lineWidth = 2; for (let i = 0; i < 80; i++) { const x = (i * 37) % s; const y = (i * 61) % s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2, y - 7); g.stroke(); } },
  clouds: (g, s, [a, b]) => { g.fillStyle = a; g.fillRect(0, 0, s, s); g.fillStyle = b; for (const [x, y] of [[s * 0.3, s * 0.35], [s * 0.45, s * 0.3], [s * 0.6, s * 0.37], [s * 0.75, s * 0.8], [s * 0.88, s * 0.78]]) { g.beginPath(); g.arc(x, y, s / 9, 0, 7); g.fill(); } },
};

export function floorTexture(id, rx = 1, ry = 1) {
  const f = FLOORS.find((w) => w.id === id) || FLOORS[0];
  return repeated(make(`floor-${f.id}`, (g, s) => (FLOOR_DRAW[f.id] || FLOOR_DRAW.wood)(g, s, f.colors)), rx, ry);
}
