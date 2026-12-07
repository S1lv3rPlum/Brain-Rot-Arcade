// Brain Rot Sandbox (2020s physics sandbox): spawn floppy buddies and silly
// props, fling things around, and finish challenges for tickets. No weapons,
// no way to lose.
import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { CHALLENGES, newProgress, bump, reach, done, scoreOf } from './challenges.js';
import { SOUNDS } from '../kit.jsx';

const { Engine, Bodies, Body, Composite, Constraint, Events, Query, Vector } = Matter;

const W = 480;
const H = 760;
const SKY = 60; // the "sky line" for the launch challenge

const TOOLS = [
  { id: 'hand', name: 'Hand', icon: '✋' },
  { id: 'nugget', name: 'Nugget', icon: '🍗' },
  { id: 'potato', name: 'Potato', icon: '🥔' },
  { id: 'bean', name: 'Bean', icon: '🫘' },
  { id: 'trampoline', name: 'Trampoline', icon: '🟦' },
  { id: 'ramp', name: 'Ramp', icon: '📐' },
  { id: 'ball', name: 'Bouncy Ball', icon: '🔴' },
  { id: 'balloon', name: 'Balloon', icon: '🎈' },
  { id: 'fan', name: 'Fan', icon: '🌀' },
  { id: 'rocket', name: 'Rocket', icon: '🚀' },
  { id: 'seesaw', name: 'Seesaw', icon: '⚖️' },
  { id: 'slime', name: 'Slime', icon: '🟢' },
  { id: 'cloud', name: 'Cloud', icon: '☁️' },
  { id: 'platform', name: 'Sky Platform', icon: '🟫' },
  { id: 'hotair', name: 'Hot-Air Balloon', icon: '🪂' },
  { id: 'bigseesaw', name: 'Big Seesaw', icon: '📏' },
  { id: 'swing', name: 'Swing', icon: '🪢' },
  { id: 'catapult', name: 'Catapult', icon: '🥄' },
  { id: 'rope', name: 'Rope Buddy', icon: '🧗' },
  { id: 'chain', name: 'Chain Crate', icon: '⛓️' },
  { id: 'conveyor', name: 'Conveyor', icon: '➡️' },
  { id: 'spinner', name: 'Spinner', icon: '🎡' },
  { id: 'elevator', name: 'Elevator', icon: '🛗' },
];

const BUDDY = {
  nugget: { color: '#e0a043', head: 15, body: [26, 30] },
  potato: { color: '#c98d55', head: 17, body: [32, 30] },
  bean: { color: '#3cbf3c', head: 13, body: [20, 34] },
};

// A floppy ragdoll: head, body, two arms, two legs.
function makeBuddy(world, kind, x, y, id) {
  const d = BUDDY[kind];
  const opt = (part) => ({ label: `buddy:${part}`, friction: 0.6, restitution: 0.3, collisionFilter: { group: -id }, render: { kind, color: d.color, part }, buddy: id });
  const [bw, bh] = d.body;
  const body = Bodies.rectangle(x, y, bw, bh, { ...opt('body'), chamfer: { radius: 8 } });
  const head = Bodies.circle(x, y - bh / 2 - d.head, d.head, opt('head'));
  const limbs = [
    Bodies.rectangle(x - bw / 2 - 6, y - 4, 8, 22, { ...opt('arm'), chamfer: { radius: 4 } }),
    Bodies.rectangle(x + bw / 2 + 6, y - 4, 8, 22, { ...opt('arm'), chamfer: { radius: 4 } }),
    Bodies.rectangle(x - bw / 4, y + bh / 2 + 12, 9, 24, { ...opt('leg'), chamfer: { radius: 4 } }),
    Bodies.rectangle(x + bw / 4, y + bh / 2 + 12, 9, 24, { ...opt('leg'), chamfer: { radius: 4 } }),
  ];
  const joint = (a, b, pa, pb) => Constraint.create({ bodyA: a, bodyB: b, pointA: pa, pointB: pb, stiffness: 0.7, length: 0, render: { visible: false } });
  const joints = [
    joint(body, head, { x: 0, y: -bh / 2 }, { x: 0, y: d.head }),
    joint(body, limbs[0], { x: -bw / 2, y: -bh / 2 + 4 }, { x: 0, y: -9 }),
    joint(body, limbs[1], { x: bw / 2, y: -bh / 2 + 4 }, { x: 0, y: -9 }),
    joint(body, limbs[2], { x: -bw / 4, y: bh / 2 }, { x: 0, y: -10 }),
    joint(body, limbs[3], { x: bw / 4, y: bh / 2 }, { x: 0, y: -10 }),
  ];
  Composite.add(world, [body, head, ...limbs, ...joints]);
  return { id, head, parts: [body, head, ...limbs], joints };
}

function spawn(s, tool, x, y) {
  const world = s.engine.world;
  if (BUDDY[tool]) { s.buddies.push(makeBuddy(world, tool, x, y, ++s.nextId)); return; }
  if (tool === 'trampoline') Composite.add(world, Bodies.rectangle(x, y, 120, 16, { isStatic: true, label: 'trampoline', restitution: 1.25 }));
  if (tool === 'ramp') Composite.add(world, Bodies.rectangle(x, y, 170, 14, { isStatic: true, label: 'ramp', angle: x < W / 2 ? 0.4 : -0.4, friction: 0.05 }));
  if (tool === 'ball') Composite.add(world, Bodies.circle(x, y, 18, { label: 'ball', restitution: 0.95 }));
  if (tool === 'balloon') Composite.add(world, Bodies.circle(x, y, 20, { label: 'balloon', frictionAir: 0.04, restitution: 0.5, density: 0.0006 }));
  if (tool === 'fan') Composite.add(world, Bodies.rectangle(x, y, 70, 20, { isStatic: true, label: 'fan' }));
  if (tool === 'slime') Composite.add(world, Bodies.rectangle(x, y, 110, 26, { isStatic: true, isSensor: true, label: 'slime' }));
  if (tool === 'rocket') { const r = Bodies.rectangle(x, y, 18, 46, { label: 'rocket', chamfer: { radius: 6 } }); r.fuel = 2.5; Composite.add(world, r); }
  if (tool === 'seesaw' || tool === 'bigseesaw') {
    const len = tool === 'seesaw' ? 200 : 330;
    const plank = Bodies.rectangle(x, y, len, 12, { label: 'plank', density: 0.002 });
    const pivot = Constraint.create({ pointA: { x, y }, bodyB: plank, length: 0, stiffness: 1 });
    Composite.add(world, [plank, pivot, Bodies.polygon(x, y + 18, 3, 22, { isStatic: true, label: 'pivot', angle: Math.PI / 2 })]);
  }
  // floating sky stuff
  if (tool === 'cloud') Composite.add(world, Bodies.rectangle(x, y, 120, 26, { isStatic: true, label: 'cloud', restitution: 0.4, chamfer: { radius: 12 } }));
  if (tool === 'platform') Composite.add(world, Bodies.rectangle(x, y, 140, 14, { isStatic: true, label: 'platform' }));
  if (tool === 'hotair') {
    const basket = Bodies.rectangle(x, y, 56, 30, { label: 'hotair', frictionAir: 0.05, density: 0.002, chamfer: { radius: 4 } });
    basket.hoverY = Math.max(110, y - 40);
    Composite.add(world, basket);
  }
  // swings and catapults
  if (tool === 'swing') {
    const top = Math.max(40, y - 150);
    const seat = Bodies.rectangle(x, top + 150, 80, 10, { label: 'seat', density: 0.003, friction: 0.9 });
    const rope = (dx) => Constraint.create({ pointA: { x: x + dx, y: top }, bodyB: seat, pointB: { x: dx, y: 0 }, length: 150, stiffness: 0.9, render: { kind: 'rope' } });
    Composite.add(world, [seat, rope(-36), rope(36), Bodies.rectangle(x, top, 110, 10, { isStatic: true, label: 'beam' })]);
  }
  if (tool === 'catapult') {
    const arm = Bodies.rectangle(x, y, 190, 12, { label: 'catapult', density: 0.004 });
    arm.pivotX = x - 50; arm.fire = 1.5;
    const pivot = Constraint.create({ pointA: { x: x - 50, y }, bodyB: arm, pointB: { x: -50, y: 0 }, length: 0, stiffness: 1 });
    const cup = Bodies.rectangle(x + 85, y - 12, 12, 22, { label: 'cup', density: 0.001 });
    const glue = Constraint.create({ bodyA: arm, pointA: { x: 85, y: -6 }, bodyB: cup, pointB: { x: 0, y: 6 }, length: 0, stiffness: 1 });
    const glue2 = Constraint.create({ bodyA: arm, pointA: { x: 75, y: 0 }, bodyB: cup, pointB: { x: 0, y: -8 }, length: 15, stiffness: 1 });
    Composite.add(world, [arm, pivot, cup, glue, glue2, Bodies.polygon(x - 50, y + 18, 3, 22, { isStatic: true, label: 'pivot', angle: Math.PI / 2 })]);
  }
  // ropes and chains hanging from the sky
  if (tool === 'rope' || tool === 'chain') {
    const top = Math.max(30, y - 160);
    const links = [];
    const n = 7;
    for (let i = 0; i < n; i++) links.push(Bodies.rectangle(x, top + 12 + i * 20, 6, 18, { label: tool === 'rope' ? 'rope' : 'link', density: 0.002, collisionFilter: { group: -9000 } }));
    const cons = [Constraint.create({ pointA: { x, y: top }, bodyB: links[0], pointB: { x: 0, y: -9 }, length: 2, stiffness: 1 })];
    for (let i = 1; i < n; i++) cons.push(Constraint.create({ bodyA: links[i - 1], pointA: { x: 0, y: 9 }, bodyB: links[i], pointB: { x: 0, y: -9 }, length: 2, stiffness: 1 }));
    Composite.add(world, [...links, ...cons, Bodies.circle(x, top, 6, { isStatic: true, label: 'hook' })]);
    const end = links[n - 1];
    if (tool === 'rope') {
      const bd = makeBuddy(world, 'nugget', x, top + n * 20 + 40, ++s.nextId);
      s.buddies.push(bd);
      const hand = bd.parts[2];
      Composite.add(world, Constraint.create({ bodyA: end, pointA: { x: 0, y: 9 }, bodyB: hand, pointB: { x: 0, y: -10 }, length: 2, stiffness: 0.9 }));
    } else {
      const crate = Bodies.rectangle(x, top + n * 20 + 30, 44, 44, { label: 'crate', density: 0.003 });
      Composite.add(world, [crate, Constraint.create({ bodyA: end, pointA: { x: 0, y: 9 }, bodyB: crate, pointB: { x: 0, y: -22 }, length: 4, stiffness: 1 })]);
    }
  }
  // moving stuff
  if (tool === 'conveyor') { const c = Bodies.rectangle(x, y, 170, 16, { isStatic: true, label: 'conveyor', friction: 1 }); c.dir = x < W / 2 ? 1 : -1; Composite.add(world, c); }
  if (tool === 'spinner') {
    const bar = Bodies.rectangle(x, y, 170, 14, { label: 'spinner', density: 0.01 });
    Composite.add(world, [bar, Constraint.create({ pointA: { x, y }, bodyB: bar, length: 0, stiffness: 1 })]);
  }
  if (tool === 'elevator') { const e = Bodies.rectangle(x, y, 110, 14, { isStatic: true, label: 'elevator' }); e.home = y; e.phase = 0; Composite.add(world, e); }
}

function setup() {
  const engine = Engine.create({ gravity: { y: 1 } });
  const walls = [
    Bodies.rectangle(W / 2, H + 25, W + 100, 50, { isStatic: true, label: 'floor' }),
    Bodies.rectangle(-25, H / 2, 50, H * 3, { isStatic: true, label: 'wall' }),
    Bodies.rectangle(W + 25, H / 2, 50, H * 3, { isStatic: true, label: 'wall' }),
  ];
  Composite.add(engine.world, walls);
  const s = { engine, buddies: [], nextId: 0, progress: newProgress(), popped: 0, bounceAt: {}, toast: null, toastT: 0, t: 0 };
  // starter scene
  spawn(s, 'trampoline', 120, 640);
  spawn(s, 'nugget', 120, 400);
  spawn(s, 'seesaw', 340, 650);
  Events.on(engine, 'collisionStart', (e) => {
    for (const { bodyA, bodyB } of e.pairs) {
      const tramp = bodyA.label === 'trampoline' ? bodyA : bodyB.label === 'trampoline' ? bodyB : null;
      const other = tramp === bodyA ? bodyB : bodyA;
      if (!tramp || !other.buddy) continue;
      if (s.t - (s.bounceAt[other.buddy] || 0) < 0.4) continue;
      s.bounceAt[other.buddy] = s.t;
      Body.setVelocity(other, { x: other.velocity.x, y: Math.min(other.velocity.y, -9) });
      SOUNDS.hop();
      if (bump(s.progress, 'bounce')) celebrate(s, 'bounce');
    }
  });
  return s;
}

function celebrate(s, id) {
  s.toast = `Challenge done: ${CHALLENGES.find((c) => c.id === id).name}!`;
  s.toastT = 3;
  SOUNDS.win();
}

function tick(s, dt) {
  s.t += dt;
  s.toastT = Math.max(0, s.toastT - dt);
  const bodies = Composite.allBodies(s.engine.world);
  const fans = bodies.filter((b) => b.label === 'fan');
  const slimes = bodies.filter((b) => b.label === 'slime');
  const belts = bodies.filter((b) => b.label === 'conveyor');
  for (const b of bodies) {
    if (b.label === 'elevator') {
      // up and down 180px, carrying whatever stands on it
      b.phase += dt;
      const ny = b.home - (1 - Math.cos(b.phase * 1.2)) * 90;
      Body.setVelocity(b, { x: 0, y: ny - b.position.y });
      Body.setPosition(b, { x: b.position.x, y: ny });
    }
    if (b.isStatic) continue;
    if (b.label === 'spinner') Body.setAngularVelocity(b, 0.06);
    if (b.label === 'hotair') {
      // floats up to its hover height and bobs there; riders make it sink a little
      const lift = b.position.y > b.hoverY ? 1.35 : 0.85;
      Body.applyForce(b, b.position, { x: Math.sin(s.t * 0.7) * b.mass * 0.00005, y: -b.mass * 0.001 * lift });
      Body.setAngularVelocity(b, b.angularVelocity * 0.8 - b.angle * 0.05);
      if (b.position.y < SKY) for (const bd of s.buddies) if (bd.head.position.y < SKY + 40 && Math.abs(bd.head.position.x - b.position.x) < 50 && bump(s.progress, 'sky')) celebrate(s, 'sky');
    }
    if (b.label === 'catapult') {
      // flings every few seconds: snap the long end up
      b.fire -= dt;
      if (b.fire <= 0) { b.fire = 3; Body.setAngularVelocity(b, -0.45); SOUNDS.hop(); }
      else if (b.fire > 2.4) Body.setAngularVelocity(b, Math.min(b.angularVelocity, -0.2));
    }
    for (const c of belts) {
      if (Math.abs(b.position.x - c.position.x) < 92 && c.position.y - b.position.y > 0 && c.position.y - b.position.y < 46) Body.setVelocity(b, { x: c.dir * 3.2, y: b.velocity.y });
    }
    if (b.label === 'balloon') Body.applyForce(b, b.position, { x: 0, y: -b.mass * 0.0016 });
    if (b.label === 'rocket' && b.fuel > 0) {
      b.fuel -= dt;
      const dir = { x: Math.sin(b.angle), y: -Math.cos(b.angle) };
      Body.applyForce(b, b.position, Vector.mult(dir, b.mass * 0.0028));
      if (b.position.y < 80 && bump(s.progress, 'rocket')) celebrate(s, 'rocket');
    }
    for (const f of fans) {
      const dx = Math.abs(b.position.x - f.position.x);
      const dy = f.position.y - b.position.y;
      if (dx < 50 && dy > 0 && dy < 320) Body.applyForce(b, b.position, { x: 0, y: -b.mass * 0.0022 * (1 - dy / 320) });
    }
    for (const sl of slimes) {
      if (Math.abs(b.position.x - sl.position.x) < 60 && Math.abs(b.position.y - sl.position.y) < 22) Body.setVelocity(b, Vector.mult(b.velocity, 0.6));
    }
  }
  Engine.update(s.engine, dt * 1000);
  // remove things that flew far away
  for (const b of Composite.allBodies(s.engine.world)) if (!b.isStatic && (b.position.y < -1500 || b.position.y > H + 300)) Composite.remove(s.engine.world, b);
  s.buddies = s.buddies.filter((bd) => Composite.get(s.engine.world, bd.head.id, 'body'));
  for (const bd of s.buddies) if (bd.head.position.y < SKY && bump(s.progress, 'sky')) celebrate(s, 'sky');
  if (reach(s.progress, 'crowd', s.buddies.length)) celebrate(s, 'crowd');
}

function draw(x, s, tool) {
  x.fillStyle = '#bfe9ff';
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#9ee27a';
  x.fillRect(0, H - 6, W, 6);
  x.setLineDash([8, 8]);
  x.strokeStyle = 'rgba(255,255,255,.9)';
  x.lineWidth = 2;
  x.beginPath(); x.moveTo(0, SKY); x.lineTo(W, SKY); x.stroke();
  x.setLineDash([]);
  x.fillStyle = '#5a8ab0';
  x.font = '700 12px Nunito, sans-serif';
  x.fillText('SKY LINE', 8, SKY - 6);
  // swing ropes
  x.strokeStyle = '#7a5a3a'; x.lineWidth = 2.5;
  for (const c of Composite.allConstraints(s.engine.world)) {
    if (c.render?.kind !== 'rope') continue;
    const b = c.bodyB; const ca = Math.cos(b.angle); const sa = Math.sin(b.angle);
    x.beginPath(); x.moveTo(c.pointA.x, c.pointA.y); x.lineTo(b.position.x + c.pointB.x * ca - c.pointB.y * sa, b.position.y + c.pointB.x * sa + c.pointB.y * ca); x.stroke();
  }
  for (const b of Composite.allBodies(s.engine.world)) {
    if (b.label === 'wall' || b.label === 'floor') continue;
    x.save();
    x.translate(b.position.x, b.position.y);
    x.rotate(b.angle);
    const v = b.vertices;
    const local = () => { x.beginPath(); v.forEach((p, i) => { const px = (p.x - b.position.x) * Math.cos(-b.angle) - (p.y - b.position.y) * Math.sin(-b.angle); const py = (p.x - b.position.x) * Math.sin(-b.angle) + (p.y - b.position.y) * Math.cos(-b.angle); if (i) x.lineTo(px, py); else x.moveTo(px, py); }); x.closePath(); };
    x.strokeStyle = '#1b1622';
    x.lineWidth = 2.5;
    if (b.render?.part) {
      x.fillStyle = b.render.color;
      if (b.circleRadius) { x.beginPath(); x.arc(0, 0, b.circleRadius, 0, Math.PI * 2); } else local();
      x.fill(); x.stroke();
      if (b.render.part === 'head') {
        x.fillStyle = '#fff';
        x.beginPath(); x.arc(-5, -2, 4.5, 0, Math.PI * 2); x.arc(5, -2, 4.5, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#1b1622';
        x.beginPath(); x.arc(-4, -1, 2, 0, Math.PI * 2); x.arc(6, -1, 2, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.arc(0, 5, 4, 0, Math.PI); x.stroke();
      }
    } else if (b.label === 'balloon') {
      x.fillStyle = '#ff5c8a'; x.beginPath(); x.ellipse(0, 0, 18, 22, 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(0, 22); x.quadraticCurveTo(6, 34, 0, 46); x.stroke();
    } else if (b.label === 'ball') {
      x.fillStyle = '#ff4f4f'; x.beginPath(); x.arc(0, 0, 18, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(-6, -6, 5, 0, Math.PI * 2); x.fill();
    } else if (b.label === 'rocket') {
      local(); x.fillStyle = '#e8f4ff'; x.fill(); x.stroke();
      x.fillStyle = '#ff5c5c'; x.beginPath(); x.moveTo(-9, -16); x.lineTo(0, -32); x.lineTo(9, -16); x.fill(); x.stroke();
      if (b.fuel > 0) { x.fillStyle = '#ffb020'; x.beginPath(); x.moveTo(-6, 23); x.lineTo(0, 23 + 14 + Math.random() * 10); x.lineTo(6, 23); x.fill(); }
    } else if (b.label === 'cloud') {
      x.fillStyle = '#fff';
      for (const [cx, cy, r] of [[-40, 4, 16], [-18, -6, 20], [8, -10, 22], [32, -2, 18], [48, 6, 12], [0, 6, 18]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
    } else if (b.label === 'hotair') {
      // envelope, ropes, basket
      x.strokeStyle = '#5a3a1a'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(-24, -14); x.lineTo(-30, -60); x.moveTo(24, -14); x.lineTo(30, -60); x.stroke();
      x.fillStyle = '#ff5c8a'; x.beginPath(); x.ellipse(0, -100, 50, 56, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#ffcc33'; x.beginPath(); x.ellipse(0, -100, 18, 56, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#1b1622'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(0, -100, 50, 56, 0, 0, Math.PI * 2); x.stroke();
      local(); x.fillStyle = '#a5683a'; x.fill(); x.stroke();
    } else if (b.label === 'rope' || b.label === 'link') {
      local(); x.fillStyle = b.label === 'rope' ? '#c9a46a' : '#8a8598'; x.fill();
    } else if (b.label === 'conveyor') {
      local(); x.fillStyle = '#3a3450'; x.fill(); x.stroke();
      x.fillStyle = '#ffcc33';
      for (let i = -3; i <= 3; i++) { const ox = ((i * 24 + s.t * 60 * b.dir) % 168 + 252) % 168 - 84; x.beginPath(); x.moveTo(ox - 4 * b.dir, -4); x.lineTo(ox + 4 * b.dir, 0); x.lineTo(ox - 4 * b.dir, 4); x.fill(); }
    } else {
      local();
      x.fillStyle = { trampoline: '#3d9bff', ramp: '#a5683a', fan: '#7a7590', slime: 'rgba(60,220,90,.65)', plank: '#ffcc33', pivot: '#5a3a1a', platform: '#8a6a4a', seat: '#ff5c8a', beam: '#5a3a1a', catapult: '#c98d55', cup: '#c98d55', crate: '#d8a050', spinner: '#b07cff', elevator: '#3cbf8a', hook: '#3a3450' }[b.label] || '#ccc';
      x.fill();
      if (b.label !== 'slime') x.stroke();
      if (b.label === 'fan') { x.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 3; i++) x.fillRect(-20 + i * 16, -40 - ((s.t * 120 + i * 20) % 40), 4, 14); }
    }
    x.restore();
  }
  // tiny hint
  x.fillStyle = '#1b1622';
  x.font = '800 14px Nunito, sans-serif';
  x.textAlign = 'center';
  x.fillText(tool === 'hand' ? 'Drag things to fling them. Tap a balloon to pop it!' : `Tap to drop a ${TOOLS.find((t) => t.id === tool).name}`, W / 2, H - 18);
  x.textAlign = 'left';
}

export default function BrainRotSandbox({ onEnd }) {
  const canvas = useRef();
  const sim = useRef(null);
  if (!sim.current) sim.current = setup();
  const [tool, setTool] = useState('nugget');
  const toolRef = useRef(tool);
  toolRef.current = tool;
  const [hud, setHud] = useState({ progress: sim.current.progress, toast: null });
  const [showList, setShowList] = useState(false);
  const grab = useRef(null);

  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    let raf;
    let last = performance.now();
    let n = 0;
    const loop = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      tick(sim.current, dt);
      draw(ctx, sim.current, toolRef.current);
      if (++n % 6 === 0) setHud({ progress: { ...sim.current.progress }, toast: sim.current.toastT > 0 ? sim.current.toast : null });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const toWorld = (e) => {
    const r = canvas.current.getBoundingClientRect();
    const k = Math.min(r.width / W, r.height / H);
    return { x: (e.clientX - r.left - (r.width - W * k) / 2) / k, y: (e.clientY - r.top - (r.height - H * k) / 2) / k };
  };
  const onDown = (e) => {
    const p = toWorld(e);
    const s = sim.current;
    if (toolRef.current !== 'hand') { spawn(s, toolRef.current, p.x, Math.min(p.y, H - 40)); SOUNDS.pop(); return; }
    const hit = Query.point(Composite.allBodies(s.engine.world).filter((b) => !b.isStatic), p)[0];
    if (!hit) return;
    if (hit.label === 'balloon') {
      Composite.remove(s.engine.world, hit);
      SOUNDS.pop();
      if (bump(s.progress, 'pop')) celebrate(s, 'pop');
      return;
    }
    const c = Constraint.create({ pointA: p, bodyB: hit, pointB: { x: 0, y: 0 }, stiffness: 0.08, damping: 0.05, length: 0 });
    Composite.add(s.engine.world, c);
    grab.current = c;
  };
  const onMove = (e) => { if (grab.current) grab.current.pointA = toWorld(e); };
  const onUp = () => { if (grab.current) { Composite.remove(sim.current.engine.world, grab.current); grab.current = null; } };

  const clear = () => { const old = sim.current; sim.current = setup(); sim.current.progress = old.progress; };
  const count = done(hud.progress);

  return (
    <div className="sandbox">
      <div className="sandbox-top">
        <button className="chip small" onClick={() => setShowList(!showList)}>⭐ {count}/{CHALLENGES.length} challenges</button>
        <button className="chip small" onClick={clear}>🧹 Clear</button>
        <button className="chip small on" onClick={() => onEnd(scoreOf(sim.current.progress))}>Done ✅</button>
      </div>
      {showList && (
        <div className="sandbox-list">
          {CHALLENGES.map((c) => (
            <div key={c.id} className={hud.progress[c.id] >= c.goal ? 'done' : ''}>
              {hud.progress[c.id] >= c.goal ? '✅' : '⬜'} {c.name} {c.goal > 1 && hud.progress[c.id] < c.goal ? `(${hud.progress[c.id]}/${c.goal})` : ''}
            </div>
          ))}
        </div>
      )}
      <canvas ref={canvas} width={W} height={H} className="sandbox-canvas" aria-label="Brain Rot Sandbox"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} />
      {hud.toast && <div className="toast" style={{ top: 70 }}>{hud.toast}</div>}
      <div className="sandbox-tools">
        {TOOLS.map((t) => (
          <button key={t.id} className={`chip small${tool === t.id ? ' on' : ''}`} onClick={() => setTool(t.id)}>
            <span style={{ fontSize: 20 }}>{t.icon}</span> {t.name}
          </button>
        ))}
      </div>
    </div>
  );
}
