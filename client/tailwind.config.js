/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0A1931',
          800: '#0F2547',
          700: '#173461',
        },
      },
    },
  },
  plugins: [],
};
