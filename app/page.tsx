import Nav from '@/components/Nav';
import SimStage from '@/components/SimStage';
import Tex from '@/components/Tex';
import WorkerDiagram from '@/components/WorkerDiagram';

/**
 * Home — the single-page editorial composition.
 *
 * Server Component (no client hooks). It renders the floating ghost nav, the
 * full-viewport interactive black hero (SimStage, owned by another agent), and
 * the editorial bands beneath it. Page rhythm follows the monopo saigon system:
 * white editorial surfaces alternating with a black immersive interlude.
 */
export default function Home() {
  return (
    <>
      <Nav />

      {/* 1 — Full-viewport interactive black hero. Contains id="top". */}
      <SimStage />

      {/* 2 — The Physics (white editorial band) */}
      <section
        id="physics"
        className="bg-paper-white text-carbon"
      >
        <div className="mx-auto max-w-page px-6 py-[88px] md:px-10 md:py-[120px]">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-16">
            {/* Heading column */}
            <div className="md:col-span-5">
              <p className="text-label uppercase tracking-[0.22em] text-ash">
                01 — Model
              </p>
              <h2 className="mt-6 font-light tracking-tightest text-[clamp(40px,7vw,78px)] leading-[1.05]">
                The Physics
              </h2>
            </div>

            {/* Prose + formula column */}
            <div className="md:col-span-7">
              <p className="max-w-[58ch] text-body-lg font-normal leading-[1.6] text-carbon">
                Each particle follows a{' '}
                <span className="font-semibold">discrete Langevin equation</span>.
                Every timestep{' '}
                <Tex className="text-carbon">{String.raw`\mathrm{d}t`}</Tex>, a
                particle receives an independent Gaussian displacement in each
                axis — a random kick whose scale is set entirely by the diffusion
                coefficient and the size of the step.
              </p>

              {/* Equation block — large, achromatic, hairline-framed KaTeX */}
              <div className="hairline mt-10 px-6 py-8 md:px-10 md:py-10">
                <Tex
                  display
                  className="overflow-x-auto text-[clamp(17px,2.5vw,27px)] text-carbon"
                >
                  {String.raw`\begin{aligned}
                    \Delta x &= \sqrt{2\,D\,\mathrm{d}t}\;\,\mathcal{N}(0,1) \\[4pt]
                    \Delta y &= \sqrt{2\,D\,\mathrm{d}t}\;\,\mathcal{N}(0,1)
                  \end{aligned}`}
                </Tex>
                <p className="mt-7 max-w-[60ch] text-body leading-[1.6] text-ash">
                  <Tex className="text-carbon">{String.raw`D = k_{\mathrm{B}}T/\gamma`}</Tex>{' '}
                  is the diffusion coefficient.{' '}
                  <Tex className="text-carbon">{String.raw`\mathcal{N}(0,1)`}</Tex>{' '}
                  is a standard normal drawn via the{' '}
                  <span className="font-semibold text-carbon">Box–Muller transform</span>{' '}
                  — never raw Math.random, which is uniform, not Gaussian.
                </p>
              </div>

              <p className="mt-10 max-w-[58ch] text-body-lg font-normal leading-[1.6] text-ash">
                At the boundary, particles undergo{' '}
                <span className="font-semibold text-carbon">elastic reflection</span>:
                a kick that would carry a particle past a wall is mirrored back
                into the box, conserving the displacement magnitude so the
                statistics stay clean.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3 — Black immersive interlude (the required dark break) */}
      <section className="flex min-h-[70vh] items-center justify-center bg-ink-black px-6 text-paper-white">
        <div className="mx-auto max-w-page text-center">
          <p className="mx-auto max-w-[16ch] font-light tracking-tightest text-[clamp(36px,6vw,94px)] leading-[1.02]">
            Each particle is an independent agent.
          </p>
          <p className="mx-auto mt-8 max-w-[52ch] text-body-lg font-normal leading-[1.6] text-smoke">
            Thousands of them, drifting in parallel — no shared state, no global
            clock. The work fans out across every core the browser will give us.
          </p>
        </div>
      </section>

      {/* 4 — Architecture (white editorial band) */}
      <section id="architecture" className="bg-paper-white text-carbon">
        <div className="mx-auto max-w-page px-6 py-[88px] md:px-10 md:py-[120px]">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-16">
            <div className="md:col-span-5">
              <p className="text-label uppercase tracking-[0.22em] text-ash">
                02 — System
              </p>
              <h2 className="mt-6 font-light tracking-tightest text-[clamp(40px,7vw,78px)] leading-[1.05]">
                Architecture
              </h2>
            </div>

            <div className="md:col-span-7">
              <p className="max-w-[58ch] text-body-lg font-normal leading-[1.6] text-carbon">
                The design is{' '}
                <span className="font-semibold">agent-based and multi-worker</span>.
                The particle array is partitioned into contiguous slices — one per{' '}
                <span className="font-semibold">Web Worker</span>. Every tick, each
                worker computes the Gaussian kicks for its own slice and transfers
                the updated positions back to the main thread via{' '}
                <span className="font-semibold">Transferable ArrayBuffers</span>:
                a zero-copy move, roughly 10× faster than a structured-clone copy.
              </p>
              <p className="mt-6 max-w-[58ch] text-body-lg font-normal leading-[1.6] text-ash">
                The main thread does one job —{' '}
                <span className="font-semibold text-carbon">render</span>, on
                requestAnimationFrame. Throughput scales with worker count up to{' '}
                <span className="font-semibold text-carbon">
                  navigator.hardwareConcurrency
                </span>
                .
              </p>
            </div>
          </div>

          {/* Partition diagram — structured, achromatic, KaTeX slices */}
          <div className="mx-auto mt-16 max-w-[760px]">
            <WorkerDiagram />
          </div>

          {/* Principles — 3-column grid, hairline dividers, no shadows */}
          <div className="mt-16 grid grid-cols-1 gap-px bg-[rgba(109,109,109,0.3)] md:grid-cols-3">
            {[
              {
                n: 'A',
                label: 'Float32Array state',
                prose:
                  'Positions live in a typed array — 4× smaller than a JS number array and built to be transferred, not serialized.',
              },
              {
                n: 'B',
                label: 'Transferable buffers',
                prose:
                  'Ownership of each slice’s buffer is moved between threads, not copied. Zero-copy hand-off keeps the per-tick cost flat.',
              },
              {
                n: 'C',
                label: 'Workers reused',
                prose:
                  'The pool is spawned once and reused every tick. No per-frame thread churn — just steady, parallel computation.',
              },
            ].map((p) => (
              <div key={p.n} className="bg-paper-white p-8 md:p-10">
                <p className="text-label uppercase tracking-[0.22em] text-ash">
                  {p.n}
                </p>
                <h3 className="mt-5 text-subheading font-light leading-[1.15] text-carbon">
                  {p.label}
                </h3>
                <p className="mt-4 text-body leading-[1.6] text-ash">{p.prose}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 — Validation (white editorial band) */}
      <section id="validation" className="bg-paper-white text-carbon">
        <div className="mx-auto max-w-page px-6 pb-[88px] pt-0 md:px-10 md:pb-[120px]">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-12 md:gap-16">
            <div className="md:col-span-5">
              <p className="text-label uppercase tracking-[0.22em] text-ash">
                03 — Proof
              </p>
              <h2 className="mt-6 font-light tracking-tightest text-[clamp(36px,6vw,78px)] leading-[1.05]">
                Validation
                <br />
                <span className="text-ash">slope = 4D</span>
              </h2>
            </div>

            <div className="md:col-span-7">
              <p className="max-w-[58ch] text-body-lg font-normal leading-[1.6] text-carbon">
                For 2D Brownian motion, the{' '}
                <span className="font-semibold">mean squared displacement</span>{' '}
                grows linearly in time:
              </p>

              <div className="hairline mt-8 px-6 py-7 md:px-10 md:py-8">
                <Tex
                  display
                  className="overflow-x-auto text-[clamp(18px,2.8vw,30px)] text-carbon"
                >
                  {String.raw`\mathrm{MSD}(t) = \big\langle\,\lVert \mathbf{r}(t) - \mathbf{r}_0 \rVert^{2}\,\big\rangle = 4\,D\,t`}
                </Tex>
              </div>

              <p className="mt-8 max-w-[58ch] text-body-lg font-normal leading-[1.6] text-ash">
                The live chart in the hero overlays the{' '}
                <span className="font-semibold text-carbon">measured MSD</span>{' '}
                against the dashed theoretical{' '}
                <Tex className="text-carbon">{String.raw`4Dt`}</Tex> line. When
                the two coincide, the simulation is statistically correct — the
                physics is not asserted, it is demonstrated.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6 — Footer */}
      <footer className="bg-ink-black text-paper-white">
        <div className="mx-auto max-w-page px-6 py-16 md:px-10 md:py-20">
          <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
            <p className="text-subheading font-light tracking-tightest text-paper-white">
              brownian<span className="text-smoke">.motion</span>
            </p>
            <nav className="flex items-center gap-6">
              <a
                href="#physics"
                className="text-label uppercase tracking-[0.16em] text-smoke transition-opacity hover:opacity-100 hover:text-paper-white"
              >
                Physics
              </a>
              <a
                href="#architecture"
                className="text-label uppercase tracking-[0.16em] text-smoke transition-opacity hover:opacity-100 hover:text-paper-white"
              >
                Architecture
              </a>
              <a
                href="https://github.com/eoheat"
                className="text-label uppercase tracking-[0.16em] text-smoke transition-opacity hover:opacity-100 hover:text-paper-white"
              >
                Source / GitHub
              </a>
            </nav>
          </div>

          <div className="hairline-dark mt-12 flex flex-col gap-4 border-x-0 border-b-0 pt-8 md:flex-row md:items-center md:justify-between">
            <p className="max-w-[60ch] text-body leading-[1.6] text-smoke">
              Built to demonstrate stochastic physics, parallel agent
              architectures, and performance-aware rendering.
            </p>
            <p className="text-micro uppercase tracking-[0.16em] text-pewter">
              Next.js · TypeScript · Web Workers · HTML5 Canvas
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
