/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#1F4D3A', 700: '#173A2C', 600: '#1F4D3A', 500: '#2D6A4F' },
        sage: { DEFAULT: '#4F8A68', 100: '#E4EFE8', 200: '#C5DDCE' },
        ivory: { DEFAULT: '#F7F3E8', 50: '#FBF9F3' },
        gold: { DEFAULT: '#C9A24B', soft: '#EFE2BE' },
        ink: '#2B2F2D'
      },
      fontFamily: { sans: ['"IBM Plex Sans Arabic"', 'Tajawal', 'system-ui', 'sans-serif'] }
    }
  },
  plugins: []
}
