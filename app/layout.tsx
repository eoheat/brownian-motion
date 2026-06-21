import type { Metadata } from 'next';
import { Inter, Raleway } from 'next/font/google';
import 'katex/dist/katex.min.css';
import './globals.css';

/*
 * Roobert is proprietary; per DESIGN.md we substitute Inter (geometric
 * neo-grotesque) for the display/UI role and Raleway for the secondary
 * editorial subhead tier.
 */
const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '600'],
  variable: '--font-roobert',
  display: 'swap',
});

const raleway = Raleway({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-raleway',
  display: 'swap',
});

export const metadata: Metadata = {
  // Resolves OG/Twitter image URLs. Override via NEXT_PUBLIC_SITE_URL in prod
  // (e.g. your Vercel domain); falls back to localhost for local builds.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: 'Brownian Motion — agent-based diffusion simulator',
  description:
    'Physically accurate Brownian motion simulator. Agent-based, multi-threaded, runs in the browser. Discrete Langevin dynamics across a Web Worker pool.',
  openGraph: {
    title: 'Brownian Motion',
    description:
      'Physically accurate Brownian motion simulator. Agent-based, multi-threaded, runs in the browser.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${raleway.variable}`}>
      <body>{children}</body>
    </html>
  );
}
