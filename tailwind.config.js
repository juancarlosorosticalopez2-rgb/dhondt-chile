/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1E293B',
        muted: '#475569',
        line: '#CBD5E1',
        paper: '#F4F3EF',
        brand: {
          DEFAULT: '#2563EB',
          dark: '#004AC6',
          tint: '#DBEAFE',
          ink: '#1E3A8A',
        },
        elected: {
          DEFAULT: '#059669',
          dark: '#006C4A',
          tint: '#D1FAE5',
          ink: '#065F46',
        },
        cifra: {
          DEFAULT: '#7C3AED',
          dark: '#6A1EDB',
          tint: '#EDE9FE',
          ink: '#4C1D95',
        },
        danger: {
          DEFAULT: '#BA1A1A',
          tint: '#FFDAD6',
          ink: '#93000A',
        },
        sand: {
          50: '#F9F8F5',
          100: '#EFECE6',
          200: '#E8E4DC',
          300: '#DFDBD2',
          400: '#D5D0C5',
        },
      },
      fontFamily: {
        display: ['Archivo', 'system-ui', 'sans-serif'],
        sans: ['"Reddit Sans"', 'system-ui', 'sans-serif'],
        mono: ['"Spline Sans Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 18px 40px -28px rgba(15, 23, 42, 0.28)',
        lift: '0 24px 60px -32px rgba(15, 23, 42, 0.35)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'scale(.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        rise: 'rise 240ms cubic-bezier(0.2, 0, 0, 1) both',
        pop: 'pop 160ms ease-out both',
      },
    },
  },
  plugins: [],
};
