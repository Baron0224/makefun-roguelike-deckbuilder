// random.js — seeded RNG (mulberry32) and small helpers. Deterministic per seed.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const rng = function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.int = (min, max) => min + Math.floor(rng() * (max - min + 1));
  rng.pick = (arr) => arr[Math.floor(rng() * arr.length)];
  rng.shuffle = (arr) => {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  };
  rng.weighted = (items) => {
    let total = 0;
    for (const it of items) total += it.w;
    let roll = rng() * total;
    for (const it of items) { roll -= it.w; if (roll <= 0) return it.v; }
    return items[items.length - 1].v;
  };
  rng.chance = (p) => rng() < p;
  return rng;
}
export function hashSeed(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
