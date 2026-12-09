// The same random numbers on both kids' devices, so a race uses the same
// words, picture, or pieces for both.
export function seeded(seed) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
