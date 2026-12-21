/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: {
          50: '#FAF3E3',
          100: '#F3E7CC',
          200: '#E8D5B0',
          300: '#D9BF8F',
          400: '#C4A26B',
        },
        walnut: {
          900: '#2E2118',
          800: '#3C2B20',
          700: '#4A3728',
          600: '#614835',
          500: '#7D5E46',
        },
        brass: {
          600: '#8B6914',
          500: '#B8860B',
          400: '#D4A838',
          300: '#E8C96A',
        },
        daisy: {
          green: '#1A472A',
          light: '#235C38',
        },
      },
      fontFamily: {
        serif: ['"Palatino Linotype"', '"Book Antiqua"', 'Palatino', 'Georgia', 'serif'],
      },
      boxShadow: {
        parchment: '0 4px 18px rgba(46, 33, 24, 0.22)',
        brass: 'inset 0 1px 0 rgba(255, 240, 190, 0.55), 0 2px 6px rgba(46, 33, 24, 0.35)',
      },
    },
  },
  plugins: [],
};
