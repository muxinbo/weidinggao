/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F4EFE4',
        'paper-2': '#EDE5D4',
        'paper-3': '#E4DAC4',
        ink: '#171512',
        'ink-soft': '#4A443C',
        'ink-faint': '#7A7266',
        red: '#C7462D',
        'red-soft': '#E8B4A8',
        blue: '#2E5A7A',
        'blue-soft': '#A9C3D4',
        moss: '#6B7A5A',
        gold: '#B08D57',
      },
      fontFamily: {
        serif: ['"Songti SC"', '"STSong"', '"Noto Serif SC"', 'SimSun', 'serif'],
        sans: ['"PingFang SC"', '"Microsoft YaHei"', '"Noto Sans SC"', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"SFMono-Regular"', 'Consolas', 'monospace'],
      },
      boxShadow: {
        paper: '0 1px 0 rgba(23,21,18,.08), 0 18px 40px -24px rgba(23,21,18,.35)',
        'paper-sm': '0 1px 0 rgba(23,21,18,.08), 0 8px 20px -14px rgba(23,21,18,.3)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'stamp-in': {
          '0%': { opacity: '0', transform: 'scale(1.6) rotate(-12deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(-4deg)' },
        },
        'draw-line': {
          '0%': { strokeDashoffset: '1000' },
          '100%': { strokeDashoffset: '0' },
        },
        'ink-pulse': {
          '0%, 100%': { opacity: '0.35' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up .5s ease-out both',
        'stamp-in': 'stamp-in .35s cubic-bezier(.2,.9,.3,1.2) both',
        'draw-line': 'draw-line 1.6s ease-out both',
        'ink-pulse': 'ink-pulse 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
