/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f7ff',
          100: '#ebf0ff',
          200: '#dbe4ff',
          300: '#bfcdff',
          400: '#9bb0ff',
          500: '#738eff',
          600: '#566eff',
          700: '#4355e6',
          800: '#3543bf',
          900: '#2c3699',
          950: '#1c2266',
        }
      }
    },
  },
  plugins: [],
}
