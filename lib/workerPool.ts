/**
 * WorkerPool — the agent-based parallelism layer.
 *
 * The particle array is partitioned into one contiguous slice per worker. Each
 * worker advances its slice independently; the main thread only dispatches,
 * collects, and renders. Throughput scales with worker count up to
 * `navigator.hardwareConcurrency`.
 *
 * Slices are moved with Transferable buffers (zero-copy) in both directions, so
 * per-tick overhead stays flat as N grows.
 */
export class WorkerPool {
  private workers: Worker[];
  readonly numWorkers: number;

  constructor(numWorkers: number) {
    this.numWorkers = Math.max(1, numWorkers);
    this.workers = Array.from(
      { length: this.numWorkers },
      () =>
        new Worker(new URL('../workers/particleWorker.ts', import.meta.url), {
          type: 'module',
        }),
    );
  }

  /**
   * Advance every particle by one timestep. `positions` is the interleaved
   * [x,y,...] array; it is read (sliced) but not mutated. Resolves to a fresh
   * Float32Array with the updated positions reassembled in original order.
   */
  tick(positions: Float32Array, D: number, dt: number): Promise<Float32Array> {
    const totalParticles = positions.length / 2;
    const sliceParticles = Math.ceil(totalParticles / this.numWorkers);
    const output = new Float32Array(positions.length);

    const jobs: Promise<void>[] = [];

    for (let w = 0; w < this.numWorkers; w++) {
      const startP = w * sliceParticles;
      const endP = Math.min(totalParticles, startP + sliceParticles);
      if (startP >= endP) break; // more workers than particles — idle this one

      const floatStart = startP * 2;
      const floatEnd = endP * 2;
      const slice = positions.slice(floatStart, floatEnd); // copy out (positions stays intact)
      const worker = this.workers[w];

      jobs.push(
        new Promise<void>((resolve) => {
          const handler = (e: MessageEvent<Float32Array>) => {
            worker.removeEventListener('message', handler);
            output.set(e.data, floatStart);
            resolve();
          };
          worker.addEventListener('message', handler);
          worker.postMessage({ slice, D, dt }, [slice.buffer]);
        }),
      );
    }

    return Promise.all(jobs).then(() => output);
  }

  terminate(): void {
    this.workers.forEach((w) => w.terminate());
    this.workers = [];
  }
}
