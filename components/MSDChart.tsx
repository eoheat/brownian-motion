'use client';

import Tex from '@/components/Tex';

export interface MSDPoint {
  t: number;
  msd: number;
}

interface MSDChartProps {
  data: MSDPoint[];
  D: number;
}

const W = 220;
const H = 132;
const PAD_L = 6;
const PAD_R = 6;
const PAD_T = 8;
const PAD_B = 8;

/**
 * Live MSD vs time, with the theoretical law MSD = 4·D·t overlaid as a dashed
 * line. When the measured curve tracks the dashed line, the simulation is
 * statistically correct. Rendered as inline SVG — no chart dependency, stays
 * achromatic to fit the system.
 */
export default function MSDChart({ data, D }: MSDChartProps) {
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const tMax = data.length > 1 ? data[data.length - 1].t : 1;
  const theoryMax = 4 * D * tMax;
  const observedMax = data.reduce((m, p) => (p.msd > m ? p.msd : m), 0);
  const yMax = Math.max(theoryMax, observedMax, 1e-6);

  const xOf = (t: number) => PAD_L + (tMax > 0 ? (t / tMax) * innerW : 0);
  const yOf = (v: number) => PAD_T + innerH - (v / yMax) * innerH;

  const observedPath = data
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${xOf(p.t).toFixed(1)},${yOf(p.msd).toFixed(1)}`)
    .join(' ');

  const theoryPath = `M${xOf(0).toFixed(1)},${yOf(0).toFixed(1)} L${xOf(tMax).toFixed(
    1,
  )},${yOf(theoryMax).toFixed(1)}`;

  return (
    <div className="select-none">
      <div className="mb-2 text-micro uppercase tracking-[0.22em] text-smoke">
        Mean Squared Displacement
      </div>
      <svg
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        className="block"
        role="img"
        aria-label="Mean squared displacement versus time"
      >
        {/* frame */}
        <rect
          x={0.5}
          y={0.5}
          width={W - 1}
          height={H - 1}
          fill="none"
          stroke="rgba(255,255,255,0.18)"
        />
        {/* theoretical MSD = 4Dt */}
        <path d={theoryPath} stroke="rgba(255,255,255,0.45)" strokeWidth={1} strokeDasharray="3 3" fill="none" />
        {/* measured */}
        {data.length > 1 && (
          <path d={observedPath} stroke="#ffffff" strokeWidth={1.5} fill="none" />
        )}
      </svg>
      <div className="mt-2 flex items-center gap-4 text-micro uppercase tracking-[0.18em] text-smoke">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-px w-3 bg-paper-white" /> measured
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-px w-3 border-t border-dashed border-[rgba(255,255,255,0.6)]" />
          <Tex className="normal-case tracking-normal text-smoke">{String.raw`4Dt`}</Tex>
        </span>
      </div>
    </div>
  );
}
