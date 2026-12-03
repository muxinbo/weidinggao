/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        stage: '#0B0A08',
        'stage-2': '#14110D',
        'stage-3': '#1D1812',
        paper: '#E9DFC7',
        'paper-2': '#DCCDB0',
        'paper-3': '#CBB894',
        ink: '#171310',
        'ink-soft': '#4A4238',
        'ink-faint': '#7C7264',
        red: '#C1272D',
        'red-deep': '#8E1B20',
        'red-soft': '#E7B9B0',
        blue: '#2F4F63',
        'blue-soft': '#A9C3D4',
        moss: '#5A6B4F',
        gold: '#B08D57',
        brass: '#B08D57',
        'brass-soft': '#D6B77E',
      },
      fontFamily: {
        serif: ['"Songti SC"', '"STSong"', '"Noto Serif SC"', 'SimSun', 'serif'],
        sans: ['"PingFang SC"', '"Microsoft YaHei"', '"Noto Sans SC"', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"SFMono-Regular"', 'Consolas', 'monospace'],
        hand: ['"KaiTi"', '"STKaiti"', '"Kaiti SC"', '"Songti SC"', 'serif'],
      },
      boxShadow: {
        sheet: '0 1px 0 rgba(255,255,255,.08) inset, 0 24px 60px -30px rgba(0,0,0,.85)',
        'sheet-lg': '0 1px 0 rgba(255,255,255,.1) inset, 0 50px 110px -45px rgba(0,0,0,.95)',
        pin: '0 2px 5px rgba(0,0,0,.55)',
        seal: '0 10px 30px -12px rgba(193,39,45,.55)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'stamp-in': {
          '0%': { opacity: '0', transform: 'scale(1.8) rotate(-14deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(-4deg)' },
        },
        'draw-line': {
          '0%': { strokeDashoffset: '1200' },
          '100%': { strokeDashoffset: '0' },
        },
        'ink-pulse': {
          '0%, 100%': { opacity: '0.35' },
          '50%': { opacity: '1' },
        },
        'spot-sway': {
          '0%, 100%': { transform: 'translateX(-2%) scale(1)' },
          '50%': { transform: 'translateX(2%) scale(1.04)' },
        },
        'paper-float': {
          '0%, 100%': { transform: 'translateY(0) rotate(-2deg)' },
          '50%': { transform: 'translateY(-6px) rotate(-2deg)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .55s ease-out both',
        'stamp-in': 'stamp-in .4s cubic-bezier(.2,.9,.3,1.2) both',
        'draw-line': 'draw-line 2s ease-out both',
        'ink-pulse': 'ink-pulse 2.4s ease-in-out infinite',
        'spot-sway': 'spot-sway 9s ease-in-out infinite',
        'paper-float': 'paper-float 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
