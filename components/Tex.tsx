import katex from 'katex';

interface TexProps {
  /** LaTeX source. Prefer String.raw`...` at the call site so backslashes survive. */
  children: string;
  /** Display (block, centered) vs inline math. */
  display?: boolean;
  className?: string;
}

/**
 * KaTeX renderer. Has no client hooks, so when imported by a Server Component it
 * typesets at build/SSR time (zero client JS); when imported by a Client
 * Component the same render runs in the bundle. Output is HTML + MathML so the
 * equations stay accessible to screen readers. Colors inherit `currentColor`,
 * keeping the math achromatic per DESIGN.md.
 */
export default function Tex({ children, display = false, className }: TexProps) {
  const html = katex.renderToString(children, {
    displayMode: display,
    throwOnError: false,
    output: 'htmlAndMathml',
  });
  const Tag = display ? 'div' : 'span';
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
