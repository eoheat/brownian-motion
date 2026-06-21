import Tex from '@/components/Tex';

/**
 * Worker-partition diagram (replaces the old ASCII tree). A structured,
 * achromatic flow — hairline nodes, drawn SVG connectors, and the particle
 * slices typeset in KaTeX so it reads as designed, not as monospace art.
 * Server Component: the KaTeX intervals render at build time.
 */

// Half-open slice each worker owns, as LaTeX.
const SLICES = [
  String.raw`[\,0,\ \tfrac{N}{4})`,
  String.raw`[\,\tfrac{N}{4},\ \tfrac{N}{2})`,
  String.raw`[\,\tfrac{N}{2},\ \tfrac{3N}{4})`,
  String.raw`[\,\tfrac{3N}{4},\ N\,)`,
];

function ChevronDown() {
  return (
    <svg width="14" height="9" viewBox="0 0 14 9" aria-hidden="true" className="text-ash">
      <path d="M1 1L7 7L13 1" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

function Connector({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center py-4">
      <span className="h-7 w-px bg-[rgba(109,109,109,0.5)]" />
      <ChevronDown />
      <span className="mt-2 text-micro uppercase tracking-[0.22em] text-ash">{label}</span>
    </div>
  );
}

export default function WorkerDiagram() {
  return (
    <figure className="flex flex-col items-center">
      {/* Main thread — dispatches the partition */}
      <div className="hairline w-full max-w-[440px] px-6 py-5 text-center">
        <p className="text-label uppercase tracking-[0.2em] text-carbon">Main Thread</p>
        <p className="mt-2 text-micro uppercase tracking-[0.18em] text-ash">
          partition · dispatch · collect
        </p>
      </div>

      <Connector label="transfer slices — zero-copy" />

      {/* Worker pool — one agent per contiguous slice */}
      <div className="grid w-full grid-cols-2 gap-3 md:grid-cols-4">
        {SLICES.map((slice, i) => (
          <div
            key={i}
            className="hairline flex flex-col items-center gap-3 px-4 py-5 text-center"
          >
            <p className="text-label uppercase tracking-[0.16em] text-carbon">
              Worker {i}
            </p>
            <Tex className="text-[clamp(13px,1.6vw,17px)] text-carbon">{slice}</Tex>
            <p className="text-micro uppercase tracking-[0.16em] text-ash">
              gaussian kicks
            </p>
          </div>
        ))}
      </div>

      <Connector label="positions transferred back" />

      {/* Back on the main thread — the only job left is to paint */}
      <div className="hairline w-full max-w-[440px] px-6 py-5 text-center">
        <p className="text-label uppercase tracking-[0.2em] text-carbon">Canvas Render</p>
        <p className="mt-2 text-micro uppercase tracking-[0.18em] text-ash">
          main thread · requestAnimationFrame
        </p>
      </div>

      <figcaption className="mt-8 text-micro uppercase tracking-[0.22em] text-ash">
        one tick — repeated every animation frame
      </figcaption>
    </figure>
  );
}
