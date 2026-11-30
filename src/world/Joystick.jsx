import { useRef } from 'react';

// Virtual thumb stick. Writes { x, y } in -1..1 into input.current.
export default function Joystick({ input }) {
  const base = useRef();
  const knob = useRef();
  const pointer = useRef(null);

  const move = (e) => {
    if (pointer.current !== e.pointerId) return;
    const r = base.current.getBoundingClientRect();
    const max = r.width / 2;
    let dx = e.clientX - (r.left + max);
    let dy = e.clientY - (r.top + max);
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
    input.current = { x: dx / max, y: dy / max };
  };
  const end = (e) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    knob.current.style.transform = '';
    input.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={base}
      className="joystick"
      aria-label="Move"
      onPointerDown={(e) => { pointer.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div ref={knob} className="knob" />
    </div>
  );
}
