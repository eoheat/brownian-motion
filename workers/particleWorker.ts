/**
 * Particle agent worker.
 *
 * Owns a contiguous slice of the global particle array. Every tick it applies an
 * independent Gaussian displacement kick to each particle in its slice, then
 * transfers the slice's buffer back to the main thread (zero-copy ownership move).
 *
 * Boundary reflection is intentionally NOT done here — it is a global, cheap pass
 * handled once on the main thread, keeping the worker hot loop branch-free.
 */

interface TickMessage {
  slice: Float32Array;
  D: number;
  dt: number;
}

/** Box–Muller standard normal — duplicated here so the worker is self-contained. */
function gaussianRandom(): number {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

self.onmessage = (e: MessageEvent<TickMessage>) => {
  const { slice, D, dt } = e.data;
  const sqrtFactor = Math.sqrt(2 * D * dt);

  for (let i = 0; i < slice.length; i += 2) {
    slice[i] += sqrtFactor * gaussianRandom(); // x
    slice[i + 1] += sqrtFactor * gaussianRandom(); // y
  }

  // Transfer ownership back rather than copying.
  (self as unknown as Worker).postMessage(slice, [slice.buffer]);
};

// Make this file a module (required for `new Worker(new URL(...), { type: 'module' })`).
export {};
