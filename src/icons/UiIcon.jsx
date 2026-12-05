// Button icons: chunky rounded strokes in the button's own text color.
const PATHS = {
  menu: <path d="M5 7h14M5 12h14M5 17h14" />,
  emote: (<><circle cx="12" cy="12" r="9" /><path d="M8 14.5c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4" /><path d="M9 9.5v.5M15 9.5v.5" /></>),
  chat: <path d="M4 5h16v11H11l-5 4v-4H4z" />,
  turnLeft: (<><path d="M5 12a7 7 0 1 0 2.1-5" /><path d="M5 3v4h4" /></>),
  turnRight: (<><path d="M19 12a7 7 0 1 1-2.1-5" /><path d="M19 3v4h-4" /></>),
  sound: (<><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /></>),
  mute: (<><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M17 10l4 4M21 10l-4 4" /></>),
  look: (<><circle cx="12" cy="8" r="4" /><path d="M5 20c1-4 4-6 7-6s6 2 7 6" /></>),
  switchPlayer: (<><circle cx="9" cy="8" r="3" /><circle cx="17" cy="10" r="2.5" /><path d="M3 19c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5M15 15c2.5 0 4.5 1.3 5.5 4" /></>),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M15 5l-7 7 7 7" />,
  play: <path d="M8 5v14l11-7z" />,
  enter: (<><path d="M10 4h8v16h-8" /><path d="M4 12h10M10 8l4 4-4 4" /></>),
  readAloud: (<><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M16.5 9a4 4 0 0 1 0 6" /></>),
  hide: (<><path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z" /><path d="M4 4l16 16" /></>),
  quest: (<><path d="M9 4h9a1 1 0 0 1 1 1v15H6V7" /><path d="M3 4l1.5 1.5L7 3M10 10h6M10 14h6M10 18h4" /></>),
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  report: (<><path d="M6 21V4h11l-2 4 2 4H6" /></>),
  // Emotes
  wave: (<><path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6 7s-5-2-6.5-4.5l-1.8-3a1.4 1.4 0 0 1 2.3-1.6L8 14" /><path d="M19 3c1 1 1.5 2 1.5 3M4 4c-.8.8-1.2 1.8-1.2 3" /></>),
  dance: (<><circle cx="12" cy="4.5" r="2" /><path d="M12 7v7M12 9l-5-2M12 9l4 4 3-2M12 14l-4 6M12 14l3 6" /></>),
  'high-five': (<><path d="M7 21v-6l-3-4 1.5-1.5L9 12V4.5a1.5 1.5 0 0 1 3 0V10M12 10V3.5a1.5 1.5 0 0 1 3 0V10M15 10V5a1.5 1.5 0 0 1 3 0v8c0 4-2 8-6 8H7" /><path d="M21 5l1.5-1M21 9h2" /></>),
  griddy: (<><circle cx="12" cy="4.5" r="2" /><path d="M12 7v6M12 9l-4 3M12 9l4 3M12 13l-4 3 2 4M12 13l4 3-2 4" /><path d="M4 20h4M16 20h4" /></>),
  mewing: (<><path d="M6 10a6 6 0 0 1 12 0v3c0 4-3 7-6 7s-6-3-6-7z" /><path d="M9 11h1.5M13.5 11H15M10 16.5c1.3.6 2.7.6 4 0" /><path d="M7 17l2.5 2M17 17l-2.5 2" /></>),
  laugh: (<><circle cx="12" cy="12" r="9" /><path d="M7.5 13h9a4.5 4.5 0 0 1-9 0z" /><path d="M8 9l2 1-2 1M16 9l-2 1 2 1" /></>),
};

export default function UiIcon({ name, size = 26, stroke = 2.6, label }) {
  const p = PATHS[name];
  if (!p) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden={label ? undefined : 'true'} role={label ? 'img' : undefined}
      aria-label={label} style={{ display: 'block', flex: 'none' }}>
      {name === 'play' ? <path d="M8 5v14l11-7z" fill="currentColor" /> : p}
    </svg>
  );
}

export const EMOTE_ICONS = ['wave', 'dance', 'high-five', 'griddy', 'mewing', 'laugh'];
