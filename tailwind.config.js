/** @type {import('tailwindcss').Config} */

// Colours are CSS variables (space-separated RGB) so Day and Night editions swap every
// component at once. Names describe the Day edition: "navy" is ink, "cream" is paper.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cream: v('bg'),
        paper: v('surface'),
        navy: v('ink'),
        terra: v('terra'),
        sage: v('sage'),
        hair: 'rgb(var(--ink) / 0.12)',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Inter Tight"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 1px 2px rgb(var(--shadow) / 0.05), 0 12px 32px -18px rgb(var(--shadow) / 0.28)',
        lift: '0 2px 4px rgb(var(--shadow) / 0.05), 0 14px 28px -16px rgb(var(--shadow) / 0.3)',
      },
      transitionDuration: { DEFAULT: '200ms' },
      keyframes: {
        rise: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fade: { from: { opacity: '0' }, to: { opacity: '1' } },
      },
      animation: {
        rise: 'rise 260ms cubic-bezier(.2,.7,.2,1) both',
        fade: 'fade 300ms ease both',
      },
    },
  },
  plugins: [],
};
