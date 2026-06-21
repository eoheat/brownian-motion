/**
 * Discrete Langevin physics for 2D Brownian motion.
 *
 * Each timestep dt, every particle receives an independent Gaussian displacement:
 *     Δx = sqrt(2·D·dt)·N(0,1)
 *     Δy = sqrt(2·D·dt)·N(0,1)
 *
 * The mean squared displacement of an ensemble grows linearly: MSD(t) = 4·D·t (2D).
 * Recovering that slope from the simulation is the correctness check.
 */

/**
 * Standard normal sample via the Box–Muller transform.
 * `Math.random()` alone is uniform, not Gaussian — the kicks must be Gaussian
 * for the diffusion statistics (and the 4Dt law) to hold.
 */
export function gaussianRandom(): number {
  const u = 1 - Math.random(); // (0,1] avoids log(0)
  const v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Spawn `n` particles as a single interleaved Float32Array [x0,y0,x1,y1,...].
 * All start at a point source (canvas center) so the cloud visibly diffuses
 * outward and the MSD curve starts cleanly at zero.
 */
export function initParticles(n: number, width: number, height: number): Float32Array {
  const positions = new Float32Array(n * 2);
  const cx = width / 2;
  const cy = height / 2;
  for (let i = 0; i < n; i++) {
    positions[i * 2] = cx;
    positions[i * 2 + 1] = cy;
  }
  return positions;
}

/**
 * Elastic reflection at the box walls. Mutates `positions` in place.
 * Reflecting position (rather than just flipping a velocity) keeps every
 * particle inside [0,width]×[0,height] even after a large kick.
 */
export function reflectBoundaries(
  positions: Float32Array,
  width: number,
  height: number,
): void {
  for (let i = 0; i < positions.length; i += 2) {
    let x = positions[i];
    let y = positions[i + 1];

    if (x < 0) x = -x;
    else if (x > width) x = 2 * width - x;

    if (y < 0) y = -y;
    else if (y > height) y = 2 * height - y;

    // A single fold can overshoot for very large kicks; clamp as a safety net.
    positions[i] = x < 0 ? 0 : x > width ? width : x;
    positions[i + 1] = y < 0 ? 0 : y > height ? height : y;
  }
}

/**
 * Mean squared displacement of the ensemble relative to its starting points.
 * MSD(t) = ⟨|r(t) − r(0)|²⟩ averaged over all particles.
 */
export function computeMSD(positions: Float32Array, origins: Float32Array): number {
  const n = positions.length / 2;
  if (n === 0) return 0;
  let sum = 0;
  for (let i = 0; i < positions.length; i += 2) {
    const dx = positions[i] - origins[i];
    const dy = positions[i + 1] - origins[i + 1];
    sum += dx * dx + dy * dy;
  }
  return sum / n;
}
