/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { parchment: '#FAF7F2', ink: '#1F1A17', umber: '#8B3A2B', gold: '#C59B27', branna: '#EFE7DA' },
      fontFamily: {
        sans: ['"Noto Sans Ethiopic"', 'system-ui', 'sans-serif'],
        serif: ['"Noto Serif Ethiopic"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
