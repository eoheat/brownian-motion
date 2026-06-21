import type { Config } from 'tailwindcss';
import path from 'path';

/**
 * Design tokens mirror DESIGN.md — "monopo saigon" cinematic editorial system.
 * Achromatic by design: white structure, black immersive frames, a staircase of grays.
 * The only color allowed lives in the simulation render (mercury-flow), never in chrome.
 */
// Resolve content globs from this config's own directory so utility generation
// is correct regardless of the process cwd the dev server is launched from.
const root = __dirname;

const config: Config = {
  content: [
    path.join(root, 'app/**/*.{ts,tsx}'),
    path.join(root, 'components/**/*.{ts,tsx}'),
  ],
  theme: {
    extend: {
      colors: {
        'paper-white': '#ffffff',
        'ink-black': '#000000',
        carbon: '#181818',
        ash: '#6d6d6d',
        smoke: '#9a9a9a',
        pewter: '#808080',
        graphite: '#636363',
      },
      fontFamily: {
        roobert: ['var(--font-roobert)', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        raleway: ['var(--font-raleway)', 'Montserrat', 'ui-sans-serif', 'sans-serif'],
      },
      fontSize: {
        // role -> [size, line-height] straight from DESIGN.md type scale
        micro: ['9px', '1.15'],
        label: ['11px', '1.2'],
        'label-lg': ['12px', '1.2'],
        body: ['16px', '1.39'],
        'body-lg': ['18px', '1.36'],
        subheading: ['30px', '1.25'],
        'heading-sm': ['45px', '1.22'],
        heading: ['54px', '1.21'],
        'heading-lg': ['78px', '1.15'],
        display: ['94px', '1.1'],
        hero: ['225px', '0.76'],
      },
      fontWeight: {
        light: '300',
        regular: '400',
        semibold: '600',
      },
      spacing: {
        '28': '28px',
        '68': '68px',
        '152': '152px',
      },
      borderRadius: {
        pill: '75px',
      },
      maxWidth: {
        page: '1440px',
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
    },
  },
  plugins: [],
};

export default config;
