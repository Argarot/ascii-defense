// Named streams insulate drawings, field generation and experimental pilots.
export function rng(seed, stream) {
  let n = seed >>> 0;
  for (const ch of stream) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(items, seed, stream) {
  const pick = rng(seed, stream);
  const result = [...items];
  for (let i = result.length - 1; i > 0; --i) {
    const j = Math.floor(pick() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
