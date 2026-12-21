import { useRef } from 'react';

// Virtual thumb stick. Writes { x, y } in -1..1 into input.current.
// floating: touch anywhere in the area and the stick appears under your
// finger. A second finger (or a mouse) passes through, so the game can use
// it to turn the camera.
export default function Joystick({ input, floating = false }) {
  const area = useRef();
  const base = useRef();
  const knob = useRef();
  const pointer = useRef(null);
  const center = useRef({ x: 0, y: 0 });

  const move = (e) => {
    if (pointer.current !== e.pointerId) return;
    let max; let cx; let cy;
    if (floating) {
      max = 60; cx = center.current.x; cy = center.current.y;
    } else {
      const r = base.current.getBoundingClientRect();
      max = r.width / 2; cx = r.left + max; cy = r.top + max;
    }
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      if (floating) {
        // drag the stick along with your finger so it never "falls off"
        center.current.x += (dx / len) * (len - max); center.current.y += (dy / len) * (len - max);
        placeBase();
      }
      dx = (dx / len) * max; dy = (dy / len) * max;
    }
    knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
    input.current = { x: dx / max, y: dy / max };
  };
  const placeBase = () => {
    const r = area.current.getBoundingClientRect();
    base.current.style.left = `${center.current.x - r.left}px`;
    base.current.style.top = `${center.current.y - r.top}px`;
  };
  const end = (e) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    knob.current.style.transform = '';
    if (floating) base.current.classList.remove('on');
    input.current = { x: 0, y: 0 };
  };
  const start = (e) => {
    if (floating) {
      // mouse and extra fingers fall through to the camera
      if (pointer.current !== null || e.pointerType === 'mouse') return;
      center.current = { x: e.clientX, y: e.clientY };
      placeBase();
      base.current.classList.add('on');
    }
    if (floating) e.stopPropagation();
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    move(e);
  };

  if (floating) {
    return (
      <div ref={area} className="joy-area" aria-label="Touch anywhere to move" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <div ref={base} className="joy-float"><div ref={knob} className="knob" /></div>
      </div>
    );
  }
  return (
    <div ref={base} className="joystick" aria-label="Move" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <div ref={knob} className="knob" />
    </div>
  );
}
