/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        deep: '#071018',
        navy: '#13283F',
        paper: '#F4F0E6',
        card: '#FFFCF7',
        rust: '#E15A2B',
        tide: '#0E7C75',
        sea: '#2A6496',
        gold: '#C4892A',
        ink: '#172033',
      },
      fontFamily: {
        sans: ['Outfit', 'Avenir Next', 'Segoe UI', 'sans-serif'],
        display: ['Fraunces', 'Iowan Old Style', 'Palatino', 'Georgia', 'serif'],
      },
      boxShadow: {
        sheet: '0 18px 50px rgba(7, 16, 24, 0.18)',
      },
    },
  },
  plugins: [],
};
