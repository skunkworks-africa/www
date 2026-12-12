// Scoped to this bundle by esbuild injection; does not modify the global Math.
// Three.js uses random values for object identifiers and rendering samples.
const pool = new Uint32Array(128);
let next = pool.length;
export function cryptoRandom() {
  if (next === pool.length) {
    globalThis.crypto.getRandomValues(pool);
    next = 0;
  }
  return pool[next++] / 0x100000000;
}
