// Splat Art pictures: outlined shapes, each with the color it should be.
// Coordinates are in a 400 x 400 box. A shape is a circle, ellipse, rect, or polygon.
export const PAINTS = {
  red: '#ff4f4f', yellow: '#ffd23d', blue: '#3d9bff', green: '#3cbf3c', pink: '#ff7ad8', brown: '#a5683a',
};
export const PAINT_IDS = Object.keys(PAINTS);

export const PICTURES = [
  {
    name: 'Pizza Slice',
    shapes: [
      { type: 'poly', pts: [[60, 70], [340, 70], [200, 370]], color: 'yellow' },
      { type: 'rect', x: 50, y: 40, w: 300, h: 40, color: 'brown' },
      { type: 'circle', x: 150, y: 140, r: 26, color: 'red' },
      { type: 'circle', x: 250, y: 140, r: 26, color: 'red' },
      { type: 'circle', x: 200, y: 240, r: 24, color: 'red' },
    ],
  },
  {
    name: 'Chicken Nugget',
    shapes: [
      { type: 'ellipse', x: 200, y: 210, rx: 160, ry: 130, color: 'brown' },
      { type: 'circle', x: 145, y: 180, r: 28, color: 'yellow' },
      { type: 'circle', x: 255, y: 180, r: 28, color: 'yellow' },
      { type: 'rect', x: 150, y: 260, w: 100, h: 26, color: 'pink' },
    ],
  },
  {
    name: 'Rocket',
    shapes: [
      { type: 'rect', x: 150, y: 110, w: 100, h: 200, color: 'blue' },
      { type: 'poly', pts: [[150, 112], [250, 112], [200, 20]], color: 'red' },
      { type: 'poly', pts: [[150, 230], [90, 320], [150, 310]], color: 'red' },
      { type: 'poly', pts: [[250, 230], [310, 320], [250, 310]], color: 'red' },
      { type: 'circle', x: 200, y: 180, r: 28, color: 'yellow' },
      { type: 'poly', pts: [[165, 312], [235, 312], [200, 385]], color: 'yellow' },
    ],
  },
  {
    name: 'Ice Cream',
    shapes: [
      { type: 'poly', pts: [[120, 200], [280, 200], [200, 385]], color: 'brown' },
      { type: 'circle', x: 200, y: 160, r: 80, color: 'pink' },
      { type: 'circle', x: 200, y: 70, r: 50, color: 'green' },
      { type: 'circle', x: 200, y: 22, r: 16, color: 'red' },
    ],
  },
  {
    name: 'Frog',
    shapes: [
      { type: 'ellipse', x: 200, y: 240, rx: 160, ry: 120, color: 'green' },
      { type: 'circle', x: 120, y: 120, r: 50, color: 'green' },
      { type: 'circle', x: 280, y: 120, r: 50, color: 'green' },
      { type: 'circle', x: 120, y: 120, r: 22, color: 'yellow' },
      { type: 'circle', x: 280, y: 120, r: 22, color: 'yellow' },
      { type: 'rect', x: 120, y: 270, w: 160, h: 26, color: 'red' },
    ],
  },
];

// Trace a shape on a 2D context (at an offset and scale).
export function tracePath(ctx, s, ox, oy, k) {
  ctx.beginPath();
  if (s.type === 'circle') ctx.arc(ox + s.x * k, oy + s.y * k, s.r * k, 0, Math.PI * 2);
  else if (s.type === 'ellipse') ctx.ellipse(ox + s.x * k, oy + s.y * k, s.rx * k, s.ry * k, 0, 0, Math.PI * 2);
  else if (s.type === 'rect') ctx.rect(ox + s.x * k, oy + s.y * k, s.w * k, s.h * k);
  else s.pts.forEach(([px, py], i) => (i ? ctx.lineTo(ox + px * k, oy + py * k) : ctx.moveTo(ox + px * k, oy + py * k)));
  ctx.closePath();
}

// Where to put the little color hint dot for a shape.
export function hintSpot(s) {
  if (s.type === 'poly') return [s.pts.reduce((n, p) => n + p[0], 0) / s.pts.length, s.pts.reduce((n, p) => n + p[1], 0) / s.pts.length];
  if (s.type === 'rect') return [s.x + s.w / 2, s.y + s.h / 2];
  return [s.x, s.y];
}

// Score: percent of the picture painted the right color.
// target and paint are arrays of color ids (or null) sampled on the same grid.
export function accuracy(target, paint) {
  let total = 0;
  let right = 0;
  for (let i = 0; i < target.length; i++) {
    if (!target[i]) continue;
    total += 1;
    if (paint[i] === target[i]) right += 1;
  }
  return total ? Math.round((right / total) * 100) : 0;
}
