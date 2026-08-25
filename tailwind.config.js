/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 温暖励志主色系（低饱和陶土/杏色）
        warm: {
          50: '#faf6f0',
          100: '#f6ede1',
          200: '#eedcc4',
          300: '#e0c29e',
          400: '#cfa274',
          500: '#bd8154',
          600: '#a56942',
          700: '#855238',
          800: '#643e2b',
          900: '#4a2f22',
        },
      },
      borderRadius: {
        xl2: '1.25rem',
        xl3: '1.75rem',
        xl4: '2rem',
      },
      boxShadow: {
        soft: '0 10px 30px -8px rgba(133, 82, 56, 0.22)',
        card: '0 4px 16px -4px rgba(133, 82, 56, 0.16)',
        'soft-lg': '0 24px 60px -20px rgba(133, 82, 56, 0.30)',
        nav: '0 -6px 24px -6px rgba(133, 82, 56, 0.14)',
      },
      transitionTimingFunction: {
        ios: 'cubic-bezier(0.22, 1, 0.36, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        bounce: 'cubic-bezier(0.28, 0.8, 0.34, 1.2)',
      },
      transitionDuration: {
        250: '250ms',
        350: '350ms',
      },
    },
  },
  plugins: [],
};
