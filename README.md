# Brownian Motion

> Physically accurate Brownian motion simulator. Agent-based, multi-threaded, runs in the browser.

<!-- Drop a screen recording at docs/demo.gif and update the path below. -->
![demo](public/og-image.png)

**Live demo:** _coming soon_ — `https://<your-deployment>.vercel.app`

---

## Overview

Thousands of particles diffuse across a bounded box in real time. Each particle
is an independent agent driven by a discrete **Langevin equation**, and the whole
population is simulated in parallel across a pool of **Web Workers** — the main
thread does nothing but render to a `<canvas>` on `requestAnimationFrame`.

A live chart overlays the measured **mean squared displacement** against the
theoretical `4·D·t` line, so the simulation visibly proves its own correctness
while it runs.

## Why multiple agents

Brownian motion is embarrassingly parallel: a particle's next step depends only
on its own position and a fresh random kick — never on its neighbours. That makes
it a natural fit for an agent-based, multi-worker design.

The particle array is partitioned into contiguous slices, one per worker. Each
worker advances its own slice every tick, fully independently. Throughput scales
with the number of workers up to `navigator.hardwareConcurrency`, so the
simulation gets faster on machines with more cores without any code changes.

## Physics

Each timestep `dt`, every particle receives an independent Gaussian displacement
in each axis:

```
Δx = √(2·D·dt) · N(0,1)
Δy = √(2·D·dt) · N(0,1)
```

- **D** — the diffusion coefficient, `D = kT / γ`.
- **N(0,1)** — a standard normal, generated with the **Box–Muller transform**
  (transforming two uniform `Math.random()` draws into a Gaussian pair). Raw
  `Math.random()` is uniform, not normal, so it is never used directly for kicks.
- **Walls** — particles reflect elastically off the box boundaries; a step that
  would cross a wall is mirrored back in, conserving displacement magnitude.

**Validation — MSD = 4Dt.** For 2D Brownian motion the mean squared displacement
grows linearly: `MSD(t) = 4·D·t`. The app measures MSD live and overlays it on
the dashed theoretical line. When the measured curve tracks `4Dt`, the
simulation is statistically correct.

## Architecture

```
Main Thread
  ├── Worker 0  →  particles [0,    N/4)
  ├── Worker 1  →  particles [N/4,  N/2)
  ├── Worker 2  →  particles [N/2,  3N/4)
  └── Worker 3  →  particles [3N/4, N)
             ↓  Canvas render (requestAnimationFrame)
```

- **Float32Array state** — positions live in a typed array: ~4× smaller than a
  JS number array, and built to be transferred between threads cheaply.
- **Transferable ArrayBuffers** — each worker transfers its slice's buffer back
  to the main thread by moving ownership, not copying. This zero-copy hand-off is
  roughly 10× faster than the default structured-clone copy.
- **Workers spawned once, reused** — the pool is created at startup and reused on
  every tick; there is no per-frame thread churn.
- **Main thread renders only** — all the heavy math is off the main thread, so
  the render loop stays smooth.

## Tech stack

| Layer        | Choice                                                       |
| ------------ | ----------------------------------------------------------- |
| Framework    | Next.js 14 (App Router)                                      |
| Language     | TypeScript                                                  |
| Styling      | Tailwind CSS                                                |
| Rendering    | HTML5 Canvas 2D                                             |
| Concurrency  | Native Web Workers (no library)                            |
| Physics      | Custom discrete Langevin integrator — no physics libraries |

## Local development

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>.

## Deploy

Vercel, zero-config — push the repo and import it. No environment variables are
required.

> **Note:** `next.config.mjs` sets webpack `output.globalObject = 'self'` so the
> bundled Web Workers resolve their global correctly in the browser.

## Project structure

```
.
├── app/
│   ├── layout.tsx          # fonts, metadata, root shell
│   ├── page.tsx            # editorial single-page composition
│   └── globals.css         # design tokens + base styles
├── components/             # Nav, SimStage, ControlPanel, MSDChart, ...
├── lib/
│   ├── physics.ts          # Langevin step, Box–Muller, MSD
│   └── workerPool.ts       # spawn/partition/transfer orchestration
└── workers/
    └── particleWorker.ts   # per-slice tick computation
```

## Stretch goals

- 3D simulation rendered with Three.js
- Particle collision detection via spatial hashing
- Fokker–Planck probability-density overlay
- CSV trajectory export
- Mobile touch controls
