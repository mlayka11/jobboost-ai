/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd',
          400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9',
          800: '#5b21b6', 900: '#4c1d95', 950: '#2e1065',
        },
        surface: {
          0: '#06050f',
          1: '#0d0b1e',
          2: '#11102a',
          3: '#181633',
        },
        edge: 'rgba(255,255,255,0.07)',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      animation: {
        'shimmer':     'shimmer 2.5s linear infinite',
        'float':       'float 5s ease-in-out infinite',
        'float-slow':  'float 8s ease-in-out infinite',
        'pulse-glow':  'pulseGlow 3s ease-in-out infinite',
        'blink':       'blink 1s step-end infinite',
        'fade-in':     'fadeIn 0.3s ease-out both',
        'slide-up':    'slideUp 0.35s ease-out both',
        'scale-in':    'scaleIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both',
        'count-in':    'countIn 0.4s ease-out both',
        'ripple':      'ripple 0.65s linear forwards',
        'slide-in':    'slideIn 0.3s ease-out both',
        'marquee':     'marquee 32s linear infinite',
      },
      keyframes: {
        shimmer:   { '0%': { transform: 'translateX(-120%) skewX(-12deg)' }, '100%': { transform: 'translateX(220%) skewX(-12deg)' } },
        float:     { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-18px)' } },
        pulseGlow: { '0%,100%': { boxShadow: '0 0 20px rgba(124,58,237,0.3)' }, '50%': { boxShadow: '0 0 48px rgba(124,58,237,0.65)' } },
        blink:     { '0%,100%': { opacity: '1' }, '50%': { opacity: '0' } },
        fadeIn:    { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp:   { from: { opacity: '0', transform: 'translateY(14px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideIn:   { from: { opacity: '0', transform: 'translateX(-100%)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        scaleIn:   { from: { opacity: '0', transform: 'scale(0.88)' }, to: { opacity: '1', transform: 'scale(1)' } },
        countIn:   { from: { opacity: '0', transform: 'translateY(10px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        ripple:    { to: { transform: 'scale(5)', opacity: '0' } },
        marquee:   { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
      },
    },
  },
  plugins: [],
}
