// Slang and nickname filtering, driven by the admin-editable list.

export const isOn = (list, phrase) => {
  const item = list.find((s) => s.phrase.toLowerCase() === phrase.toLowerCase());
  return item ? item.on : true;
};

// Remove quick-chat phrases that contain a switched-off slang term.
export function allowedPhrases(phrases, slang) {
  const off = slang.filter((s) => !s.on).map((s) => s.phrase.toLowerCase());
  return phrases.filter((p) => p && !off.some((o) => p.toLowerCase().includes(o)));
}

// Nicknames: 2-12 letters, numbers, or spaces, and no switched-off or blocked words.
export function checkNickname(name, slang = [], blocked = []) {
  const n = (name || '').trim();
  if (n.length < 2 || n.length > 12) return 'Use 2 to 12 characters';
  if (!/^[A-Za-z0-9 ]+$/.test(n)) return 'Letters and numbers only';
  const lower = n.toLowerCase().replace(/\s+/g, '');
  const bad = [...blocked, ...slang.filter((s) => !s.on).map((s) => s.phrase)]
    .map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, ''))
    .filter(Boolean);
  if (bad.some((w) => lower.includes(w))) return 'Pick a different nickname';
  return null;
}
