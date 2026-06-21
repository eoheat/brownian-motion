'use client';

import Tex from '@/components/Tex';

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}

function Slider({ label, value, min, max, step, display, onChange }: SliderProps) {
  return (
    <label className="flex w-full flex-col gap-2">
      <span className="flex items-baseline justify-between">
        <span className="text-label uppercase tracking-[0.18em] text-smoke">{label}</span>
        <span className="tnum text-label-lg font-light text-paper-white">{display}</span>
      </span>
      <input
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

interface ControlPanelProps {
  particles: number;
  setParticles: (v: number) => void;
  D: number;
  setD: (v: number) => void;
  dt: number;
  setDt: (v: number) => void;
  workers: number;
  setWorkers: (v: number) => void;
  maxWorkers: number;
  paused: boolean;
  setPaused: (v: boolean) => void;
  onReset: () => void;
}

/**
 * Floating translucent control deck (bottom-center). Pill buttons, hairline
 * border, no shadow — depth comes from the dark frame beneath, per DESIGN.md.
 * The Workers slider is the pedagogical hook: drag 1 → max and watch FPS move.
 */
export default function ControlPanel(props: ControlPanelProps) {
  const {
    particles,
    setParticles,
    D,
    setD,
    dt,
    setDt,
    workers,
    setWorkers,
    maxWorkers,
    paused,
    setPaused,
    onReset,
  } = props;

  return (
    <div className="pointer-events-auto w-[min(92vw,860px)] hairline-dark bg-[rgba(0,0,0,0.55)] px-7 py-5 backdrop-blur-md">
      <div className="grid grid-cols-2 gap-x-10 gap-y-5 md:grid-cols-4">
        <Slider
          label="Particles · N"
          value={particles}
          min={100}
          max={5000}
          step={100}
          display={particles.toLocaleString()}
          onChange={setParticles}
        />
        <Slider
          label="Diffusion · D"
          value={D}
          min={0.1}
          max={5}
          step={0.1}
          display={D.toFixed(1)}
          onChange={setD}
        />
        <Slider
          label="Timestep · dt"
          value={dt}
          min={0.001}
          max={0.05}
          step={0.001}
          display={dt.toFixed(3)}
          onChange={setDt}
        />
        <Slider
          label="Workers"
          value={workers}
          min={1}
          max={maxWorkers}
          step={1}
          display={`${workers} / ${maxWorkers}`}
          onChange={setWorkers}
        />
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[rgba(255,255,255,0.12)] pt-4">
        <span className="flex items-center gap-2 text-micro uppercase tracking-[0.22em] text-pewter">
          discrete langevin
          <Tex className="text-[12px] normal-case tracking-normal text-pewter">
            {String.raw`\Delta x = \sqrt{2D\,\mathrm{d}t}\,\mathcal{N}(0,1)`}
          </Tex>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused(!paused)}
            className="rounded-pill bg-paper-white px-4 py-1 text-label-lg font-normal text-ink-black transition-opacity hover:opacity-80"
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-pill bg-graphite px-4 py-1 text-label-lg font-normal text-paper-white transition-opacity hover:opacity-80"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
