
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep Kebbi green: white text on 600 and darker passes the 4.5:1 reading test
        primary: {
          50: '#f0f9f2',
          100: '#dcf1e1',
          200: '#b9e3c3',
          300: '#8bd0a0',
          400: '#4fb673',
          500: '#27994f',
          600: '#17803f',
          700: '#136a35',
          800: '#10552c',
          900: '#0c3f21',
        },
        // Harvest gold (sand, grain): use DARK text on 400-500
        accent: {
          50: '#fff8e6',
          100: '#ffecb8',
          200: '#fcdb85',
          300: '#f8c85a',
          400: '#f2b32a',
          500: '#e9a10f',
          600: '#b9790a',
          700: '#8f5c08',
        },
        // Warm page background instead of cold grey
        cream: '#faf6ee',
      },
      fontSize: {
        'base': '1.0625rem',
        'lg': '1.1875rem',
        'xl': '1.375rem',
        '2xl': '1.625rem',
      },
    },
  },
  plugins: [],
}
