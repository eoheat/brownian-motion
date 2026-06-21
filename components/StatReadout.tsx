'use client';

interface StatReadoutProps {
  fps: number;
  particles: number;
  workers: number;
  lowFps: boolean;
}

/** Top-right live telemetry — monochrome, monospaced figures (tabular nums). */
export default function StatReadout({ fps, particles, workers, lowFps }: StatReadoutProps) {
  return (
    <div className="pointer-events-none select-none text-right">
      <div className="flex items-baseline justify-end gap-2">
        <span
          className={`tnum text-[54px] font-light leading-none ${
            lowFps ? 'text-[var(--mercury-c)]' : 'text-paper-white'
          }`}
        >
          {fps}
        </span>
        <span className="text-label uppercase tracking-[0.18em] text-smoke">fps</span>
      </div>
      <div className="mt-2 flex justify-end gap-5 text-label uppercase tracking-[0.18em] text-smoke">
        <span>
          <span className="tnum text-paper-white">{particles.toLocaleString()}</span> agents
        </span>
        <span>
          <span className="tnum text-paper-white">{workers}</span>{' '}
          {workers === 1 ? 'thread' : 'threads'}
        </span>
      </div>
    </div>
  );
}
