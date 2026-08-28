/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // 温暖励志主色系（低饱和陶土/杏色，明度连续）
        warm: {
          50: '#faf6f0',
          100: '#f6ede1',
          200: '#eedcc4',
          300: '#e0c29e',
          400: '#cda376',
          500: '#b98a5e',
          600: '#a56942',
          700: '#855238',
          800: '#643e2b',
          900: '#4a2f22',
        },
        // 暖色调暗色中性阶（暗色模式的 slate 替代，带暖棕底）
        night: {
          50: '#f6f3ee',
          100: '#ece7de',
          200: '#d8d0c2',
          300: '#b8ad99',
          400: '#938a75',
          500: '#6f6758',
          600: '#4f483d',
          700: '#3a342c',
          800: '#28231d',
          900: '#1b1713',
          950: '#13100d',
        },
      },
      boxShadow: {
        soft: '0 10px 30px -8px rgba(133, 82, 56, 0.22)',
        card: '0 4px 16px -4px rgba(133, 82, 56, 0.16)',
        nav: '0 -6px 24px -6px rgba(133, 82, 56, 0.14)',
      },
    },
  },
  plugins: [],
};
