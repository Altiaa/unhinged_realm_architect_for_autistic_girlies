/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: {
          50: '#FAF3E3',
          100: '#F4EAD2',
          200: '#EFE2C2',
          300: '#E2CFA4',
          400: '#CBB17D',
        },
        ink: {
          900: '#2B1E14',
          800: '#3D2C1E',
          700: '#5A4330',
          600: '#755A42',
          500: '#8F7356',
        },
        walnut: {
          900: '#2B1E14',
          800: '#3D2C1E',
          700: '#5A4330',
          600: '#755A42',
          500: '#8F7356',
        },
        brass: {
          600: '#7E5E13',
          500: '#A67C1E',
          400: '#C69935',
          300: '#E0BE6B',
        },
        pigment: {
          carmine: '#7C2529',
          indigo: '#264059',
          ochre: '#9C5E1F',
          plum: '#592B47',
          verdigris: '#255E5C',
        },
        daisy: {
          green: '#1A472A',
          light: '#235C38',
        },
      },
      fontFamily: {
        serif: ['"Palatino Linotype"', '"Book Antiqua"', 'Palatino', 'Georgia', 'serif'],
        display: ['"Book Antiqua"', '"Palatino Linotype"', 'Palatino', 'Georgia', 'serif'],
      },
      boxShadow: {
        parchment: '0 6px 22px rgba(43, 30, 20, 0.16), inset 0 0 0 1px rgba(90, 67, 48, 0.18)',
        decree: '0 14px 40px rgba(43, 30, 20, 0.28), 0 2px 8px rgba(43, 30, 20, 0.18)',
        wax: 'inset 0 2px 3px rgba(255, 240, 200, 0.35), inset 0 -2px 4px rgba(20, 12, 6, 0.38), 0 2px 5px rgba(43, 30, 20, 0.28)',
      },
    },
  },
  plugins: [],
};
