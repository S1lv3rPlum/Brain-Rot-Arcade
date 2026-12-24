// A house as seen from outside: layout (shape), roof, outer wall, paint,
// door, yard extras, and 1-3 floors. The door faces +z.
import { useMemo } from 'react';
import * as THREE from 'three';
import { PAINTS, WALLS, fullHouse, lawnCenter, statueLevel } from '../config/home.js';
import { wallTexture } from './textures.js';
import { LawnPiece, YardStatue } from './Lawn.jsx';

export const STORY = 1.9;
const GLASS = '#9fd8ff';

function M({ color, map, ...rest }) {
  return <meshStandardMaterial color={color} map={map || null} flatShading {...rest} />;
}

// Layout sizes: body width/depth (or radius), and how high the house sits.
function shapeOf(layout) {
  switch (layout) {
    case 'treehouse': return { kind: 'box', w: 2.6, d: 2.2, base: 1.8 };
    case 'beach-hut': return { kind: 'box', w: 2.6, d: 2.2, base: 0.7 };
    case 'fantasy': return { kind: 'round', r: 1.45, w: 2.9, d: 2.9, base: 0 };
    case 'igloo': return { kind: 'igloo', r: 1.6, w: 3.2, d: 3.2, base: 0 };
    default: return { kind: 'box', w: 3, d: 2.6, base: 0 };
  }
}

function Gable({ w, d, color, children }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 - 0.25, 0);
    s.lineTo(w / 2 + 0.25, 0);
    s.lineTo(0, 1.15);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d + 0.4, bevelEnabled: false });
    g.translate(0, 0, -(d + 0.4) / 2);
    return g;
  }, [w, d]);
  return (
    <group>
      <mesh geometry={geo} castShadow><M color={color} /></mesh>
      {children}
    </group>
  );
}

function Roof({ kind, shape, color, trim }) {
  const { w, d } = shape;
  const round = shape.kind === 'round';
  const r = (shape.r || 1.4) + 0.25;
  switch (kind) {
    case 'flat':
      return (
        <group>
          {round
            ? <mesh position={[0, 0.08, 0]} castShadow><cylinderGeometry args={[r, r, 0.16, 20]} /><M color="#5a5370" /></mesh>
            : <mesh position={[0, 0.08, 0]} castShadow><boxGeometry args={[w + 0.3, 0.16, d + 0.3]} /><M color="#5a5370" /></mesh>}
          {!round && <mesh position={[0, 0.22, 0]}><boxGeometry args={[w + 0.3, 0.12, 0.12]} /><M color={trim} /></mesh>}
        </group>
      );
    case 'dome':
      return (
        <mesh scale={[round ? 1 : (w + 0.3) / 2.4, 0.75, round ? 1 : (d + 0.3) / 2.4]} castShadow>
          <sphereGeometry args={[round ? r : 1.2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color={color} />
        </mesh>
      );
    case 'mushroom': {
      const R = round ? r + 0.3 : Math.max(w, d) / 2 + 0.5;
      return (
        <group>
          <mesh scale={[1, 0.6, 1]} castShadow><sphereGeometry args={[R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><M color="#e8453c" /></mesh>
          {[[0, 0.62, 0], [0.7, 0.45, 0.5], [-0.8, 0.42, 0.3], [0.2, 0.4, -0.8], [-0.4, 0.5, 0.75], [0.9, 0.35, -0.5]].map((p, i) => (
            <mesh key={i} position={[p[0] * R / 1.5, p[1] * R * 0.6 / 0.8, p[2] * R / 1.5]}><sphereGeometry args={[0.18, 8, 6]} /><M color="#ffffff" /></mesh>
          ))}
        </group>
      );
    }
    case 'battlements': {
      const merlons = [];
      if (round) {
        for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; merlons.push([Math.sin(a) * (r - 0.15), Math.cos(a) * (r - 0.15)]); }
      } else {
        for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 4) { merlons.push([x, d / 2 + 0.05], [x, -d / 2 - 0.05]); }
        for (let z = -d / 2 + d / 3; z < d / 2 - 0.1; z += d / 3) { merlons.push([w / 2 + 0.05, z], [-w / 2 - 0.05, z]); }
      }
      return (
        <group>
          {round
            ? <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[r, r, 0.2, 20]} /><M color="#8d8794" /></mesh>
            : <mesh position={[0, 0.1, 0]}><boxGeometry args={[w + 0.2, 0.2, d + 0.2]} /><M color="#8d8794" /></mesh>}
          {merlons.map(([x, z], i) => <mesh key={i} position={[x, 0.42, z]} castShadow><boxGeometry args={[0.32, 0.45, 0.32]} /><M color="#a39dab" /></mesh>)}
        </group>
      );
    }
    case 'pizza':
      if (round) return <mesh position={[0, 0.7, 0]} castShadow><coneGeometry args={[r, 1.4, 16]} /><M color="#ffcf4a" /></mesh>;
      return (
        <Gable w={w} d={d} color="#ffcf4a">
          {/* crust along the front and back edges, pepperoni on both slopes */}
          {[1, -1].map((s) => (
            <mesh key={s} position={[0, 0.06, s * (d / 2 + 0.2)]}><boxGeometry args={[w + 0.6, 0.18, 0.18]} /><M color="#c8893c" /></mesh>
          ))}
          {[[-0.7, 0.45], [0.6, 0.5], [-0.2, 0.75], [0.9, 0.25]].map(([x, y], i) => (
            [1, -1].map((s) => (
              <mesh key={`${i}${s}`} position={[x, y, s * (d / 4)]} rotation={[0, 0, x > 0 ? -0.75 : 0.75]}>
                <cylinderGeometry args={[0.2, 0.2, 0.06, 12]} /><M color="#c0392b" />
              </mesh>
            ))
          ))}
        </Gable>
      );
    default: // gable
      if (round) return <mesh position={[0, 0.75, 0]} castShadow><coneGeometry args={[r, 1.5, 16]} /><M color={color} /></mesh>;
      return <Gable w={w} d={d} color={color} />;
  }
}

function Windows({ shape, base, floors, trim, skipDoor }) {
  const out = [];
  for (let i = 0; i < floors; i++) {
    const y = base + i * STORY + STORY * 0.6;
    if (shape.kind === 'round') {
      for (const a of [-0.75, 0.75, Math.PI]) {
        out.push({ key: `r${i}${a}`, pos: [Math.sin(a) * (shape.r + 0.02), y, Math.cos(a) * (shape.r + 0.02)], rot: a });
      }
    } else {
      for (const x of [-shape.w * 0.3, shape.w * 0.3]) out.push({ key: `f${i}${x}`, pos: [x, y, shape.d / 2 + 0.02], rot: 0 });
      if (i > 0 || !skipDoor) out.push({ key: `c${i}`, pos: [0, y, shape.d / 2 + 0.02], rot: 0, hide: i === 0 });
      for (const s of [-1, 1]) out.push({ key: `s${i}${s}`, pos: [s * (shape.w / 2 + 0.02), y, 0], rot: s * Math.PI / 2 });
    }
  }
  return out.filter((w) => !w.hide).map((w) => (
    <group key={w.key} position={w.pos} rotation={[0, w.rot, 0]}>
      <mesh><boxGeometry args={[0.66, 0.66, 0.04]} /><M color={trim} /></mesh>
      <mesh position={[0, 0, 0.03]}><boxGeometry args={[0.52, 0.52, 0.03]} /><M color={GLASS} emissive="#2a5a80" emissiveIntensity={0.25} /></mesh>
    </group>
  ));
}

function Door({ kind, z, y, locked, scale = 1 }) {
  const wood = '#5a3a1a';
  let body;
  switch (kind) {
    case 'round':
      body = <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.6, 0]}><cylinderGeometry args={[0.55, 0.55, 0.08, 20]} /><M color="#3f8a3a" /></mesh>;
      break;
    case 'double':
      body = [-0.28, 0.28].map((x) => <mesh key={x} position={[x, 0.65, 0]}><boxGeometry args={[0.52, 1.3, 0.08]} /><M color="#7a4a24" /></mesh>);
      break;
    case 'barn':
      body = (
        <group position={[0, 0.65, 0]}>
          <mesh><boxGeometry args={[0.95, 1.3, 0.08]} /><M color="#b0392b" /></mesh>
          <mesh position={[0, 0, 0.05]} rotation={[0, 0, 0.94]}><boxGeometry args={[1.5, 0.1, 0.03]} /><M color="#ffffff" /></mesh>
          <mesh position={[0, 0, 0.05]} rotation={[0, 0, -0.94]}><boxGeometry args={[1.5, 0.1, 0.03]} /><M color="#ffffff" /></mesh>
        </group>
      );
      break;
    case 'gate':
      body = (
        <group>
          <mesh position={[0, 0.55, 0]}><boxGeometry args={[0.95, 1.1, 0.08]} /><M color="#4a3020" /></mesh>
          <mesh position={[0, 1.1, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.475, 0.475, 0.08, 16, 1, false, Math.PI / 2, Math.PI]} /><M color="#4a3020" /></mesh>
          {[-0.3, -0.1, 0.1, 0.3].map((x) => <mesh key={x} position={[x, 0.75, 0.05]}><boxGeometry args={[0.05, 1.4, 0.03]} /><M color="#777" metalness={0.6} /></mesh>)}
        </group>
      );
      break;
    case 'nugget':
      body = <mesh position={[0, 0.7, 0]} scale={[0.6, 0.75, 0.08]}><dodecahedronGeometry args={[1, 0]} /><M color="#e0a043" /></mesh>;
      break;
    default:
      body = (
        <group position={[0, 0.65, 0]}>
          <mesh><boxGeometry args={[0.8, 1.3, 0.08]} /><M color={wood} /></mesh>
          <mesh position={[0.28, 0, 0.06]}><sphereGeometry args={[0.06, 8, 6]} /><M color="#ffcc33" metalness={0.6} /></mesh>
        </group>
      );
  }
  return (
    <group position={[0, y, z]} scale={scale}>
      {body}
      {locked && <mesh position={[0, 0.7, 0.1]}><boxGeometry args={[0.2, 0.22, 0.06]} /><M color="#ffcc33" metalness={0.5} /></mesh>}
    </group>
  );
}

function Porch({ w, z, y, trim, height = 1.45 }) {
  return (
    <group>
      <mesh position={[0, y + height, z + 0.4]} castShadow><boxGeometry args={[w, 0.12, 0.85]} /><M color={trim} /></mesh>
      {[-w / 2 + 0.15, w / 2 - 0.15].map((x) => (
        <mesh key={x} position={[x, y + height / 2, z + 0.75]}><cylinderGeometry args={[0.07, 0.07, height, 8]} /><M color={trim} /></mesh>
      ))}
    </group>
  );
}

function Tower({ x, z, r, h, wallMat, top, cap, capColor }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, top + h / 2, 0]} castShadow><cylinderGeometry args={[r, r, h, 14]} />{wallMat}</mesh>
      {cap === 'cone' && <mesh position={[0, top + h + 0.6, 0]} castShadow><coneGeometry args={[r + 0.15, 1.2, 14]} /><M color={capColor} /></mesh>}
      {cap === 'merlons' && [0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return <mesh key={i} position={[Math.sin(a) * r * 0.8, top + h + 0.18, Math.cos(a) * r * 0.8]}><boxGeometry args={[0.22, 0.36, 0.22]} /><M color="#a39dab" /></mesh>;
      })}
    </group>
  );
}

function Yard({ yard, shape, paint, color, mailFlag }) {
  const has = (id) => yard.includes(id);
  const front = shape.d / 2;
  return (
    <group>
      {has('mailbox') && (
        <group position={[1.35, 0, 2.3]}>
          <mesh position={[0, 0.45, 0]}><boxGeometry args={[0.1, 0.9, 0.1]} /><M color="#555" /></mesh>
          <mesh position={[0, 1, 0]}><boxGeometry args={[0.5, 0.35, 0.3]} /><M color={paint} /></mesh>
          {/* the flag pops up when there's new mail */}
          {mailFlag
            ? <mesh position={[0.27, 1.38, 0.05]}><boxGeometry args={[0.05, 0.5, 0.22]} /><meshStandardMaterial color="#ff2a2a" emissive="#aa0000" emissiveIntensity={0.6} /></mesh>
            : <mesh position={[0.27, 1.12, 0.05]}><boxGeometry args={[0.04, 0.25, 0.08]} /><M color="#e8453c" /></mesh>}
        </group>
      )}
      {has('flowers') && [-1, 1].map((s) => (
        <group key={s} position={[s * 1.0, 0, front + 0.35]}>
          <mesh position={[0, 0.08, 0]}><boxGeometry args={[0.9, 0.16, 0.38]} /><M color="#6b4423" /></mesh>
          {[-0.3, 0, 0.3].map((x, i) => (
            <mesh key={x} position={[x, 0.27, 0]}><sphereGeometry args={[0.12, 8, 6]} /><M color={['#ff5c8a', '#ffcc33', '#b07cff'][i]} /></mesh>
          ))}
        </group>
      ))}
      {has('fence') && [-1, 1].map((s) => (
        <group key={s} position={[s * 1.25, 0, 3.05]}>
          <mesh position={[0, 0.3, 0]}><boxGeometry args={[1.3, 0.07, 0.05]} /><M color="#ffffff" /></mesh>
          <mesh position={[0, 0.55, 0]}><boxGeometry args={[1.3, 0.07, 0.05]} /><M color="#ffffff" /></mesh>
          {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (
            <mesh key={x} position={[x, 0.38, 0]}><boxGeometry args={[0.1, 0.76, 0.06]} /><M color="#ffffff" /></mesh>
          ))}
        </group>
      ))}
      {has('flag') && (
        <group position={[-1.65, 0, 1.6]}>
          <mesh position={[0, 1.15, 0]}><cylinderGeometry args={[0.04, 0.04, 2.3, 6]} /><M color="#cccccc" metalness={0.5} /></mesh>
          <mesh position={[0.35, 2.0, 0]}><boxGeometry args={[0.65, 0.42, 0.02]} /><M color={color} /></mesh>
        </group>
      )}
      {has('yard-lamp') && (
        <group position={[1.7, 0, 1.3]}>
          <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.05, 0.07, 1.6, 6]} /><M color="#333" /></mesh>
          <mesh position={[0, 1.7, 0]}><sphereGeometry args={[0.18, 10, 8]} /><meshStandardMaterial color="#fff6b0" emissive="#ffdd66" emissiveIntensity={0.9} /></mesh>
        </group>
      )}
      {has('gnome') && (
        <group position={[-0.95, 0, 2.4]}>
          <mesh position={[0, 0.22, 0]} scale={[1, 1.1, 1]}><dodecahedronGeometry args={[0.2, 0]} /><M color="#e0a043" /></mesh>
          <mesh position={[0, 0.55, 0]}><coneGeometry args={[0.15, 0.35, 8]} /><M color="#e8453c" /></mesh>
        </group>
      )}
    </group>
  );
}

// Lawn ornaments on the yard grid, and the statue beside the house.
export function LawnLayer({ lawn = [], statue }) {
  return (
    <group>
      {lawn.map((p, i) => {
        const [x, z] = lawnCenter(p);
        return <group key={i} position={[x, 0, z]} rotation={[0, (p.r || 0) * (Math.PI / 2), 0]}><LawnPiece id={p.id} /></group>;
      })}
      {statue !== undefined && <group position={[-3.3, 0, 0.2]}><YardStatue kind={statue?.kind} level={statueLevel(statue?.tickets)} /></group>}
    </group>
  );
}

export default function HouseExterior({ house: raw, color = '#e0a043', locked = false, mailFlag = false, statue }) {
  const house = fullHouse(raw);
  const floors = Math.max(1, Math.min(3, house.floors || 1));
  const shape = shapeOf(house.layout);
  const wallDef = WALLS.find((w) => w.id === house.wall) || WALLS[0];
  const paint = (PAINTS.find((p) => p.id === house.paint) || PAINTS[0]).color;
  const wallColor = wallDef.paint ? paint : '#ffffff';
  const trim = wallDef.paint ? '#ffffff' : paint;
  const bodyH = floors * STORY;
  const { base } = shape;
  const map = wallTexture(wallDef.id, Math.max(1, Math.round((shape.w || 3) / 1.5)), floors * 1.5);
  const wallMat = <M color={wallColor} map={map} />;
  const front = shape.kind === 'box' ? shape.d / 2 : shape.r;
  const layout = house.layout;

  let body;
  if (shape.kind === 'igloo') {
    const sy = (0.75 + 0.55 * (floors - 1)) * 1.6;
    body = (
      <group>
        <mesh scale={[1, sy / 1.6, 1]} castShadow receiveShadow>
          <sphereGeometry args={[1.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />{wallMat}
        </mesh>
        <mesh position={[0, 0, 1.45]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.7, 0.7, 0.9, 14, 1, false, Math.PI / 2, Math.PI]} />{wallMat}
        </mesh>
      </group>
    );
  } else if (shape.kind === 'round') {
    body = <mesh position={[0, base + bodyH / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[shape.r, shape.r, bodyH, 18]} />{wallMat}</mesh>;
  } else {
    body = <mesh position={[0, base + bodyH / 2, 0]} castShadow receiveShadow><boxGeometry args={[shape.w, bodyH, shape.d]} />{wallMat}</mesh>;
  }

  const doorZ = shape.kind === 'igloo' ? 1.92 : front + 0.03;
  const doorY = base;

  return (
    <group>
      {body}
      {shape.kind !== 'igloo' && <Windows shape={shape} base={base} floors={floors} trim={trim} skipDoor />}
      {/* trim bands between floors */}
      {shape.kind === 'box' && Array.from({ length: floors - 1 }, (_, i) => (
        <mesh key={i} position={[0, base + (i + 1) * STORY, 0]}><boxGeometry args={[shape.w + 0.06, 0.1, shape.d + 0.06]} /><M color={trim} /></mesh>
      ))}
      {shape.kind !== 'igloo' && (
        <group position={[0, base + bodyH, 0]}>
          <Roof kind={house.roof} shape={shape} color={color} trim={trim} />
        </group>
      )}
      <Door kind={house.door} z={doorZ} y={doorY} locked={locked} scale={shape.kind === 'igloo' ? 0.52 : 1} />

      {layout === 'craftsman' && <Porch w={1.7} z={front} y={0} trim={trim} />}
      {layout === 'victorian' && (
        <>
          <Tower x={-shape.w / 2} z={shape.d / 2} r={0.55} h={bodyH + 0.5} top={0} wallMat={wallMat} cap="cone" capColor={color} />
          <Porch w={2.2} z={front} y={0} trim={trim} height={1.4} />
          <mesh position={[0, 0.08, front + 0.45]}><boxGeometry args={[2.4, 0.16, 0.95]} /><M color={trim} /></mesh>
        </>
      )}
      {layout === 'contemporary' && (
        <group position={[shape.w / 2 + 0.55, 0, 0.2]}>
          <mesh position={[0, STORY * 0.45, 0]} castShadow><boxGeometry args={[1.1, STORY * 0.9, shape.d * 0.8]} />{wallMat}</mesh>
          <mesh position={[0, STORY * 0.45, shape.d * 0.4 + 0.02]}><boxGeometry args={[0.9, STORY * 0.7, 0.03]} /><M color={GLASS} emissive="#2a5a80" emissiveIntensity={0.3} /></mesh>
          <mesh position={[0, STORY * 0.9 + 0.06, 0]}><boxGeometry args={[1.3, 0.12, shape.d * 0.9]} /><M color="#3a3450" /></mesh>
        </group>
      )}
      {layout === 'fantasy' && (
        <>
          <Tower x={1.2} z={-0.6} r={0.42} h={bodyH + 0.9} top={0} wallMat={wallMat} cap="cone" capColor="#7a5cff" />
          <mesh position={[0, bodyH + 1.75, 0]}><octahedronGeometry args={[0.18]} /><meshStandardMaterial color="#fff6b0" emissive="#ffdd66" emissiveIntensity={1} /></mesh>
        </>
      )}
      {layout === 'log-cabin' && (
        <>
          <mesh position={[shape.w / 2 - 0.45, (bodyH + 1.5) / 2, -0.35]} castShadow><boxGeometry args={[0.5, bodyH + 1.5, 0.5]} /><M color="#8d8794" /></mesh>
          {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => (
            <mesh key={`${sx}${sz}`} position={[sx * shape.w / 2, bodyH / 2, sz * shape.d / 2]}><cylinderGeometry args={[0.13, 0.13, bodyH, 8]} /><M color="#7a4a24" /></mesh>
          ))}
          <Porch w={1.6} z={front} y={0} trim="#7a4a24" />
        </>
      )}
      {layout === 'castle' && [-1, 1].map((s) => (
        <group key={s}>
          <Tower x={s * shape.w / 2} z={shape.d / 2} r={0.5} h={bodyH + 0.7} top={0} wallMat={wallMat} cap="merlons" />
          <mesh position={[s * shape.w / 2 + s * 0.02, bodyH * 0.55, shape.d / 2 + 0.52]}><boxGeometry args={[0.35, 0.7, 0.02]} /><M color={color} /></mesh>
        </group>
      ))}
      {layout === 'treehouse' && (
        <>
          <mesh position={[0, base / 2, 0]} castShadow><cylinderGeometry args={[0.45, 0.6, base, 10]} /><M color="#7a4a24" /></mesh>
          <mesh position={[0, base - 0.08, 0.2]} castShadow><boxGeometry args={[shape.w + 0.8, 0.16, shape.d + 1.1]} /><M color="#a5683a" /></mesh>
          {[[-1.3, base + bodyH + 0.6, -0.8], [1.2, base + bodyH + 0.4, -0.6], [0, base + bodyH + 1.1, -1], [-1.5, base + 0.9, -1.3], [1.5, base + 1.2, -1.2]].map((p, i) => (
            <mesh key={i} position={p} castShadow><icosahedronGeometry args={[0.9, 0]} /><M color={['#4caf50', '#5cc25a', '#43a047'][i % 3]} /></mesh>
          ))}
          {/* ladder */}
          {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, base / 2, front + 0.65]}><boxGeometry args={[0.07, base, 0.07]} /><M color="#a5683a" /></mesh>)}
          {[0.3, 0.7, 1.1, 1.5].map((y) => <mesh key={y} position={[0, y, front + 0.65]}><boxGeometry args={[0.6, 0.06, 0.06]} /><M color="#a5683a" /></mesh>)}
        </>
      )}
      {layout === 'beach-hut' && (
        <>
          {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => (
            <mesh key={`${sx}${sz}`} position={[sx * (shape.w / 2 - 0.1), base / 2, sz * (shape.d / 2 - 0.1) + (sz > 0 ? 0.5 : 0)]}><cylinderGeometry args={[0.08, 0.08, base, 6]} /><M color="#c8a26a" /></mesh>
          ))}
          <mesh position={[0, base - 0.06, 0.25]}><boxGeometry args={[shape.w + 0.2, 0.12, shape.d + 0.7]} /><M color="#d8b98a" /></mesh>
          {[0, 1].map((i) => <mesh key={i} position={[0, 0.12 + i * 0.25, front + 0.85 + (1 - i) * 0.3]}><boxGeometry args={[0.9, 0.12, 0.3]} /><M color="#d8b98a" /></mesh>)}
          <mesh position={[-shape.w / 2 - 0.25, 0.75, 0.5]} rotation={[0, 0, 0.15]}><boxGeometry args={[0.32, 1.5, 0.06]} /><M color="#ff5c8a" /></mesh>
        </>
      )}

      <Yard yard={mailFlag ? [...new Set([...house.yard, 'mailbox'])] : house.yard} shape={shape} paint={paint} color={color} mailFlag={mailFlag} />
      <LawnLayer lawn={house.lawn} statue={statue} />
      {/* path to the door */}
      <mesh position={[0, 0.02, 2.3]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 1.6]} /><meshStandardMaterial color="#d6c7a1" /></mesh>
    </group>
  );
}
