// The size and shape of each body, so faces, hats, and clothes can sit on the
// surface of any body instead of being sized for the nugget.
//   ell: an egg-like blob (center height c, radii rx, ry, rz)
//   cap: a jelly bean (center c, radius r, straight middle half-length h)
//   box: a slice of toast (center c, half width w, half height hh, half depth d)
const BODIES = {
  nugget: { type: 'ell', c: 0.7, rx: 0.75, ry: 0.62, rz: 0.55 },
  potato: { type: 'ell', c: 0.75, rx: 0.6, ry: 0.8, rz: 0.55 },
  egg: { type: 'ell', c: 0.8, rx: 0.6, ry: 0.82, rz: 0.6 },
  bean: { type: 'cap', c: 0.8, r: 0.45, h: 0.3 },
  toast: { type: 'box', c: 0.8, w: 0.525, hh: 0.6, d: 0.175 },
};

const halfHeight = (b) => (b.type === 'ell' ? b.ry : b.type === 'cap' ? b.h + b.r : b.hh);

// Half width (x) and half depth (z) of the body at height y.
export function section(b, y) {
  const dy = y - b.c;
  if (b.type === 'ell') {
    const t = dy / b.ry;
    if (Math.abs(t) >= 1) return { x: 0, z: 0 };
    const f = Math.sqrt(1 - t * t);
    return { x: b.rx * f, z: b.rz * f };
  }
  if (b.type === 'cap') {
    const e = Math.max(0, Math.abs(dy) - b.h);
    if (e >= b.r) return { x: 0, z: 0 };
    const f = Math.sqrt(b.r * b.r - e * e);
    return { x: f, z: f };
  }
  return Math.abs(dy) <= b.hh ? { x: b.w, z: b.d } : { x: 0, z: 0 };
}

// Where things go on this body. All heights are from the ground.
export function bodyFit(bodyId) {
  const b = BODIES[bodyId] || BODIES.nugget;
  const H = halfHeight(b);
  const top = b.c + H;
  const eyeY = b.c + 0.4 * H;
  const neckY = b.c - 0.13 * H;
  const chestY = b.c - 0.3 * H;
  const shoulderY = b.c + 0.1 * H;
  const hatY = top - 0.1 * H;
  const hatWidth = section(b, hatY - 0.06 * H).x;
  return {
    shape: b,
    top,
    eyeY,
    neckY,
    chestY,
    chestHeight: 0.55 * H,
    shoulderY,
    hatY,
    // Hats were drawn for a head about 0.32 wide; scale them to this head.
    hatScale: Math.min(1.35, Math.max(0.8, hatWidth / 0.32)),
    eye: section(b, eyeY),
    neck: section(b, neckY),
    chest: section(b, chestY),
    // Widest part of the shirt band, so clothes sit on top of the body.
    chestMax: section(b, Math.min(b.c, chestY + 0.275 * H)),
    shoulder: section(b, shoulderY),
    middle: section(b, b.c),
  };
}
