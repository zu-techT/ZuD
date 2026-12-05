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
          primary: '#0ea5e9',
          hover: '#0284c7',
          glow: 'rgba(14, 165, 233, 0.4)',
          accent: '#38bdf8',
          royal: '#2563eb',
          deep: '#075985',
          light: '#7dd3fc',
        },
        cine: {
          dark: '#08090d',
          surface: '#11131c',
          card: '#161926',
          cardHover: '#202436',
          accent: '#f59e0b',
          gold: '#f59e0b',
          muted: '#8e96ac',
          border: 'rgba(255, 255, 255, 0.08)',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
