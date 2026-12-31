// Local named streams. Keep offer randomness independent from terrain and threats.
export function rng(seed, name) {
  let x = seed >>> 0;
  for (const letter of name) x = Math.imul(x ^ letter.charCodeAt(0), 16777619) >>> 0;
  return function roll(n) {
    if (!Number.isSafeInteger(n) || n < 1) throw Error('Invalid range');
    x = (x + 0x9e3779b9) >>> 0;
    let v = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
    v = Math.imul(v ^ (v >>> 15), 0x735a2d97);
    return Math.floor((((v ^ (v >>> 15)) >>> 0) / 4294967296) * n);
  };
}
