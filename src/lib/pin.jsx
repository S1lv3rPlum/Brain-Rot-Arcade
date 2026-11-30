// Picture PINs: 3 taps from 6 pictures, stored only as a hash.

export const PIN_PICTURES = [
  { id: 'nugget', name: 'Nugget', draw: <ellipse cx="22" cy="23" rx="16" ry="12" fill="#e0a043" stroke="#8a5a14" strokeWidth="3" /> },
  { id: 'pizza', name: 'Pizza', draw: <path d="M6 8 L38 8 L22 40 Z" fill="#ffcc33" stroke="#c0392b" strokeWidth="3" /> },
  { id: 'star', name: 'Star', draw: <path d="M22 4 27 17 41 17 30 26 34 40 22 31 10 40 14 26 3 17 17 17Z" fill="#ffd93d" /> },
  { id: 'heart', name: 'Heart', draw: <path d="M22 38 C4 26 6 8 18 10 C20 10 22 13 22 13 C22 13 24 10 26 10 C38 8 40 26 22 38Z" fill="#ff5c8a" /> },
  { id: 'rocket', name: 'Rocket', draw: <path d="M22 3 C32 12 30 28 28 33 L16 33 C14 28 12 12 22 3Z M16 33 L10 41 L18 37 M28 33 L34 41 L26 37" fill="#7aa7ff" stroke="#2c1460" strokeWidth="2" /> },
  { id: 'duck', name: 'Duck', draw: <g><circle cx="18" cy="16" r="9" fill="#ffd400" /><ellipse cx="24" cy="30" rx="15" ry="9" fill="#ffd400" /><path d="M26 15 L36 17 L26 20Z" fill="#ff8a00" /></g> },
];

export async function hashPin(kidId, seq) {
  const data = new TextEncoder().encode(`${kidId}:${seq.join('-')}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
