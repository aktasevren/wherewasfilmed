/** @type {import('tailwindcss').Config} */
// Renkler app/theater.css içindeki sinema paletiyle aynı.
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './lib/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#0A0D16',
        navy: { DEFAULT: '#121929', 2: '#1B2438' },
        line: '#2A3550',
        bulb: '#FFF3D6',
        glow: '#FFC765',
        marquee: '#B91F28',
        brass: { DEFAULT: '#C9A24A', hi: '#E9CD82' },
        paper: '#F3E6C8',
        ink: '#1E1712',
        muted: '#ABA293',
      },
      fontFamily: {
        marq: ['var(--font-marq)', 'Impact', 'sans-serif'],
        type: ['var(--font-type)', 'Courier New', 'monospace'],
        sans: ['var(--font-text)', 'system-ui', 'sans-serif'],
        neon: ['var(--font-neon)', 'cursive'],
      },
    },
  },
  plugins: [],
};
