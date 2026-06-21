'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WorkerPool } from '@/lib/workerPool';
import { initParticles, reflectBoundaries, computeMSD } from '@/lib/physics';
import ControlPanel from '@/components/ControlPanel';
import MSDChart, { type MSDPoint } from '@/components/MSDChart';
import StatReadout from '@/components/StatReadout';
import ScrollIndicator from '@/components/ScrollIndicator';

/* ---------------------------------------------------------------------------
 * Tunables — kept module-level so they never re-allocate per render.
 * ------------------------------------------------------------------------- */
const DEFAULT_PARTICLES = 1000;
const DEFAULT_D = 1.0;
const DEFAULT_DT = 0.016;

const MSD_SAMPLE_EVERY = 10; // push an MSD point every N ticks
const MSD_MAX_POINTS = 260; // ring-cap on the chart series (matches MSDChart density)
const FPS_WINDOW_MS = 500; // rolling window for the fps readout
const PARTICLE_SIZE = 1.8; // px square per particle (capped per design brief)

// Timesteps integrated per animation frame. A sum of K independent Gaussian
// kicks of size √(2D·dt) is itself Gaussian with variance K — so one kick of
// √(2D·dt·K) is statistically identical to K substeps, for free. This is what
// makes the cloud visibly *flow* at the small dt the physics calls for, while
// MSD = 4D·t stays exact (sim time also advances by dt·K each frame).
const SUBSTEPS_PER_FRAME = 180;

// Displacement at which a particle reaches the hot (oxblood) end of the ramp,
// as a fraction of the canvas short edge.
const COLOR_NORM_FRACTION = 0.14;

// Auto-throttle: only ever engages when the worker pool is already maxed out,
// so it never undercuts the "add threads → gain fps" pedagogy of the panel.
const LOW_FPS_THROTTLE = 24; // sustained fps below this triggers a particle cut
const LOW_FPS_SUSTAIN_MS = 1500;
const MIN_PARTICLES = 100;

/* ---------------------------------------------------------------------------
 * mercury-flow gradient ramp.
 *
 * The ONLY color in the whole interface lives here (per DESIGN.md): particles
 * are tinted by how far they've diffused from their origin. We precompute a
 * fixed palette of rgba strings once so the hot render loop only ever indexes
 * into an array — assigning fillStyle per-particle would thrash the canvas.
 *   green (160,224,171) → amber (255,172,46) at 0.5 → oxblood (165,45,37)
 * ------------------------------------------------------------------------- */
const MERCURY_STOPS = 28;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function buildMercuryRamp(stops: number): string[] {
  const green: [number, number, number] = [160, 224, 171];
  const amber: [number, number, number] = [255, 172, 46];
  const oxblood: [number, number, number] = [165, 45, 37];
  const ramp: string[] = new Array(stops);
  for (let i = 0; i < stops; i++) {
    const f = stops === 1 ? 0 : i / (stops - 1); // 0..1 displacement fraction
    let r: number;
    let g: number;
    let b: number;
    if (f < 0.5) {
      const k = f / 0.5; // green → amber
      r = lerp(green[0], amber[0], k);
      g = lerp(green[1], amber[1], k);
      b = lerp(green[2], amber[2], k);
    } else {
      const k = (f - 0.5) / 0.5; // amber → oxblood
      r = lerp(amber[0], oxblood[0], k);
      g = lerp(amber[1], oxblood[1], k);
      b = lerp(amber[2], oxblood[2], k);
    }
    ramp[i] = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  }
  return ramp;
}

interface Dims {
  w: number;
  h: number;
}

/**
 * SimStage — the interactive orchestrator and the page's dark hero frame.
 *
 * Owns: the Web Worker pool, the rAF render loop, canvas drawing, and every
 * piece of live simulation state. React state drives the UI overlays; refs
 * carry the values the (un-subscribed) animation loop reads each frame so that
 * dragging a slider never tears down and rebuilds the loop mid-flight.
 */
export default function SimStage() {
  // --- React state (drives the overlay UI) ---
  const [particles, setParticles] = useState(DEFAULT_PARTICLES);
  const [D, setD] = useState(DEFAULT_D);
  const [dt, setDt] = useState(DEFAULT_DT);
  const [workers, setWorkers] = useState(1);
  const [paused, setPaused] = useState(false);
  const [fps, setFps] = useState(0);
  const [msdData, setMsdData] = useState<MSDPoint[]>([]);
  const [maxWorkers, setMaxWorkers] = useState(8);
  const [mounted, setMounted] = useState(false);
  const [lowFps, setLowFps] = useState(false);
  const [dims, setDims] = useState<Dims>({ w: 0, h: 0 });

  // --- DOM refs ---
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // --- Live values the loop reads without re-subscribing ---
  const dRef = useRef(D);
  const dtRef = useRef(dt);
  const pausedRef = useRef(paused);
  const particlesRef = useRef(particles);
  const dimsRef = useRef<Dims>(dims);
  const positionsRef = useRef<Float32Array | null>(null);
  const originsRef = useRef<Float32Array | null>(null);
  const poolRef = useRef<WorkerPool | null>(null);
  const rafRef = useRef<number | null>(null);
  const tickCountRef = useRef(0);
  const simTimeRef = useRef(0);
  const bucketRef = useRef<Int16Array | null>(null); // reusable per-particle color-bucket buffer
  const msdRef = useRef<MSDPoint[]>([]); // mirror of msdData the loop can append to
  const stoppedRef = useRef(false); // StrictMode-safe loop kill switch

  // fps accounting
  const fpsFramesRef = useRef(0);
  const fpsWindowStartRef = useRef(0);
  const lastFpsRef = useRef(0);

  // auto-throttle accounting
  const lowFpsSinceRef = useRef<number | null>(null);

  // Precompute the mercury ramp once for the component's lifetime.
  const ramp = useMemo(() => buildMercuryRamp(MERCURY_STOPS), []);

  /* Mount gate — navigator is only safe to read after hydration. We compute the
   * worker defaults here so SSR and the first client paint agree. */
  useEffect(() => {
    const cores =
      typeof navigator !== 'undefined' && navigator.hardwareConcurrency
        ? navigator.hardwareConcurrency
        : 8;
    setMaxWorkers(cores);
    setWorkers(Math.min(4, cores));
    setMounted(true);
  }, []);

  /* Keep the loop's live refs in lock-step with state. */
  useEffect(() => {
    dRef.current = D;
  }, [D]);
  useEffect(() => {
    dtRef.current = dt;
  }, [dt]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    particlesRef.current = particles;
  }, [particles]);
  useEffect(() => {
    dimsRef.current = dims;
  }, [dims]);

  /* Measure the container in CSS pixels via ResizeObserver. */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      const w = Math.max(1, Math.round(width));
      const h = Math.max(1, Math.round(height));
      setDims((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Resync the canvas backing store whenever size or DPR-relevant inputs change.
   * dpr is clamped to 2 so a 5000-particle scene on a hi-dpi screen doesn't pay
   * 9× the fill cost for no perceptible gain. */
  const resizeCanvas = useCallback((w: number, h: number): CanvasRenderingContext2D | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(1, 0, 0, 1, 0, 0); // reset before scaling so re-inits don't compound
    ctx.scale(dpr, dpr);
    return ctx;
  }, []);

  /* ------------------------------------------------------------------------
   * Main init effect — owns the pool, the simulation arrays, and the rAF loop.
   * Re-runs whenever the particle count, worker count, or canvas size changes
   * (each requires fresh partitioning / re-spawn). StrictMode double-mounts are
   * handled by the locally-captured `stopped` flag plus full teardown.
   * ---------------------------------------------------------------------- */
  useEffect(() => {
    if (!mounted) return;
    const { w, h } = dims;
    if (w <= 0 || h <= 0) return;

    let stopped = false;
    stoppedRef.current = false;

    // Fresh simulation state — all particles spawn at center and diffuse out.
    const N = particles;
    const positions = initParticles(N, w, h);
    const origins = positions.slice();
    positionsRef.current = positions;
    originsRef.current = origins;
    bucketRef.current = new Int16Array(N);

    simTimeRef.current = 0;
    tickCountRef.current = 0;
    msdRef.current = [];
    setMsdData([]);

    // Fresh worker pool for this partitioning.
    const pool = new WorkerPool(workers);
    poolRef.current = pool;

    // Canvas context + one opaque clear so the trail buffer starts from black.
    const ctx = resizeCanvas(w, h);
    if (ctx) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
    }

    // reset fps + throttle accounting
    fpsFramesRef.current = 0;
    fpsWindowStartRef.current = performance.now();
    lowFpsSinceRef.current = null;

    /** Bucketed canvas render — performance-critical path. */
    const render = (drawCtx: CanvasRenderingContext2D, pos: Float32Array, orig: Float32Array) => {
      const { w: cw, h: ch } = dimsRef.current;

      // Motion-trail look: a translucent black wash instead of clearRect leaves
      // fading liquid trails — the "flowing organic forms" of the design imagery.
      drawCtx.fillStyle = 'rgba(0,0,0,0.2)';
      drawCtx.fillRect(0, 0, cw, ch);

      const buckets = bucketRef.current;
      if (!buckets || buckets.length * 2 !== pos.length) return;

      // Displacement normaliser: full saturation at COLOR_NORM_FRACTION of edge.
      const norm = COLOR_NORM_FRACTION * Math.min(cw, ch);
      const invNorm = norm > 0 ? 1 / norm : 0;
      const lastBucket = MERCURY_STOPS - 1;
      const n = buckets.length;

      // Pass 1 — assign each particle a color bucket by displacement magnitude.
      for (let i = 0; i < n; i++) {
        const xi = i * 2;
        const dx = pos[xi] - orig[xi];
        const dy = pos[xi + 1] - orig[xi + 1];
        const dist = Math.sqrt(dx * dx + dy * dy);
        let f = dist * invNorm;
        if (f > 1) f = 1;
        else if (f < 0) f = 0;
        let b = (f * lastBucket) | 0; // floor to bucket index
        if (b > lastBucket) b = lastBucket;
        buckets[i] = b;
      }

      // Pass 2 — one fillStyle + one fill per bucket; rect()s batched between.
      const half = PARTICLE_SIZE / 2;
      for (let b = 0; b < MERCURY_STOPS; b++) {
        let opened = false;
        for (let i = 0; i < n; i++) {
          if (buckets[i] !== b) continue;
          if (!opened) {
            drawCtx.fillStyle = ramp[b];
            drawCtx.beginPath();
            opened = true;
          }
          const xi = i * 2;
          drawCtx.rect(pos[xi] - half, pos[xi + 1] - half, PARTICLE_SIZE, PARTICLE_SIZE);
        }
        if (opened) drawCtx.fill();
      }
    };

    /** Self-scheduling animation frame. */
    const frame = async () => {
      if (stopped || stoppedRef.current) return;

      const now = performance.now();

      // --- fps over a rolling window ---
      fpsFramesRef.current++;
      const elapsed = now - fpsWindowStartRef.current;
      if (elapsed >= FPS_WINDOW_MS) {
        const measured = Math.round((fpsFramesRef.current * 1000) / elapsed);
        lastFpsRef.current = measured;
        setFps(measured);
        setLowFps(measured > 0 && measured < 30);
        fpsFramesRef.current = 0;
        fpsWindowStartRef.current = now;

        // --- conservative auto-throttle (only when threads are maxed) ---
        if (measured > 0 && measured < LOW_FPS_THROTTLE && workers === maxWorkers) {
          if (lowFpsSinceRef.current === null) lowFpsSinceRef.current = now;
          else if (now - lowFpsSinceRef.current >= LOW_FPS_SUSTAIN_MS) {
            lowFpsSinceRef.current = null;
            setParticles((p) => Math.max(MIN_PARTICLES, Math.floor(p * 0.9)));
            // re-init effect will pick up the new count; nothing else to do here.
          }
        } else {
          lowFpsSinceRef.current = null;
        }
      }

      const canvas = canvasRef.current;
      const drawCtx = canvas ? canvas.getContext('2d') : null;
      let pos = positionsRef.current;
      const orig = originsRef.current;

      if (pos && orig && drawCtx) {
        if (!pausedRef.current) {
          // Advance SUBSTEPS_PER_FRAME timesteps in one worker round-trip
          // (single kick of variance dt·K — see SUBSTEPS_PER_FRAME note).
          const dtEff = dtRef.current * SUBSTEPS_PER_FRAME;
          const next = await pool.tick(pos, dRef.current, dtEff);
          if (stopped || stoppedRef.current) return; // bailed mid-await
          reflectBoundaries(next, dimsRef.current.w, dimsRef.current.h);
          positionsRef.current = next;
          pos = next;

          simTimeRef.current += dtEff;
          tickCountRef.current++;

          // Sample the MSD curve periodically; cap the series like a ring buffer.
          if (tickCountRef.current % MSD_SAMPLE_EVERY === 0) {
            const point: MSDPoint = {
              t: simTimeRef.current,
              msd: computeMSD(pos, orig),
            };
            const series = msdRef.current;
            series.push(point);
            if (series.length > MSD_MAX_POINTS) series.shift();
            setMsdData(series.slice()); // fresh array so React re-renders the chart
          }
        }

        // Always paint the current state (so trails keep fading while paused).
        render(drawCtx, pos, orig);
      }

      if (stopped || stoppedRef.current) return;
      rafRef.current = requestAnimationFrame(() => {
        void frame();
      });
    };

    rafRef.current = requestAnimationFrame(() => {
      void frame();
    });

    return () => {
      stopped = true;
      stoppedRef.current = true;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      pool.terminate();
      if (poolRef.current === pool) poolRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [particles, workers, dims.w, dims.h, mounted]);

  /* Reset re-spawns the cloud from center without changing parameters. We nudge
   * a size-independent re-init by toggling dims through a microtask-safe path:
   * simplest is to re-run init by clearing + re-seeding the arrays directly. */
  const handleReset = useCallback(() => {
    const { w, h } = dimsRef.current;
    if (w <= 0 || h <= 0) return;
    const N = particlesRef.current;
    const positions = initParticles(N, w, h);
    positionsRef.current = positions;
    originsRef.current = positions.slice();
    bucketRef.current = new Int16Array(N);
    simTimeRef.current = 0;
    tickCountRef.current = 0;
    msdRef.current = [];
    setMsdData([]);

    // Opaque clear so the reset reads as a clean point source, not a smear.
    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (ctx) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
    }
  }, []);

  return (
    <section
      id="top"
      className="relative h-screen min-h-[640px] overflow-hidden bg-ink-black"
    >
      {/* Measured container wrapping the canvas. */}
      <div ref={containerRef} className="absolute inset-0">
        <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" />
      </div>

      {/* Centered hero wordmark — type IS the composition, centered on both axes
          per DESIGN.md. mix-blend-difference makes the diffusing cloud read
          straight through the letterforms. */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center mix-blend-difference">
        <h1
          className="font-light leading-[0.76] tracking-tightest text-paper-white"
          style={{ fontSize: 'clamp(56px, 12vw, 150px)' }}
        >
          BROWNIAN
          <br />
          MOTION
        </h1>
        <p className="mt-4 text-[11px] uppercase tracking-[0.28em] text-smoke">
          agent-based · multi-threaded · discrete langevin
        </p>
      </div>

      {/* Overlays that need navigator / live state render only after mount. */}
      {mounted && (
        <>
          {/* MSD chart — top-left. */}
          <div className="pointer-events-none absolute left-8 top-8 z-10">
            <MSDChart data={msdData} D={D} />
          </div>

          {/* Telemetry — top-right. */}
          <div className="absolute right-8 top-8 z-10">
            <StatReadout
              fps={paused ? lastFpsRef.current : fps}
              particles={particles}
              workers={workers}
              lowFps={lowFps}
            />
          </div>

          {/* Scroll indicator — bottom-left. */}
          <div className="absolute bottom-8 left-8 z-10">
            <ScrollIndicator />
          </div>

          {/* Control deck — bottom-center. Wrapper is pointer-events-none so it
              never blocks the canvas; the panel itself re-enables events. */}
          <div className="pointer-events-none absolute bottom-8 left-1/2 z-10 -translate-x-1/2">
            <ControlPanel
              particles={particles}
              setParticles={setParticles}
              D={D}
              setD={setD}
              dt={dt}
              setDt={setDt}
              workers={workers}
              setWorkers={setWorkers}
              maxWorkers={maxWorkers}
              paused={paused}
              setPaused={setPaused}
              onReset={handleReset}
            />
          </div>
        </>
      )}
    </section>
  );
}
