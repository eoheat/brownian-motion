'use client';

import { useEffect, useState } from 'react';

const LINKS = [
  { label: 'Physics', href: '#physics' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Validation', href: '#validation' },
  { label: 'Source', href: 'https://github.com/eoheat' },
];

/**
 * Ghost top navigation. Transparent and white over the dark hero; switches to a
 * white bar with ink text once scrolled onto the editorial sections. No shadow.
 */
export default function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const onDark = !scrolled;

  return (
    <nav
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled ? 'bg-paper-white' : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-page items-center justify-between px-6 py-4 md:px-10">
        <a
          href="#top"
          className={`text-label-lg font-normal tracking-tight ${
            onDark ? 'text-paper-white' : 'text-carbon'
          }`}
        >
          brownian<span className={onDark ? 'text-smoke' : 'text-ash'}>.motion</span>
        </a>
        <div className="flex items-center gap-4 md:gap-5">
          {LINKS.map((l) => (
            <a
              key={l.label}
              href={l.href}
              className={`text-label uppercase tracking-[0.16em] transition-opacity hover:opacity-60 ${
                onDark ? 'text-paper-white' : 'text-carbon'
              }`}
            >
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
