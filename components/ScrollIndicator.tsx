'use client';

/**
 * Bottom-left circular "SCROLL TO EXPLORE" text path — affordance as ornament,
 * per DESIGN.md. Pure type on a rotating ring, 9px, achromatic.
 */
export default function ScrollIndicator() {
  return (
    <div className="pointer-events-none select-none">
      <svg
        width={88}
        height={88}
        viewBox="0 0 88 88"
        className="spin-slow"
        aria-hidden="true"
      >
        <defs>
          <path id="ring" d="M44,44 m-31,0 a31,31 0 1,1 62,0 a31,31 0 1,1 -62,0" />
        </defs>
        <text
          fill="rgba(255,255,255,0.7)"
          style={{ fontSize: '9px', letterSpacing: '0.28em', textTransform: 'uppercase' }}
        >
          <textPath href="#ring" startOffset="0">
            scroll to explore · scroll to explore ·
          </textPath>
        </text>
      </svg>
    </div>
  );
}
