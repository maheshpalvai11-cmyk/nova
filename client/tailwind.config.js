/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#1C0A0B',
          muted: '#6C5A53',
          faint: '#9E8D86',
        },
        muted: '#6C5A53',
        brand: {
          DEFAULT: '#790B13',
          hover: '#8C0E17',
          active: '#4A060A',
          dark: '#58060C',
          light: '#A61A24',
          surface: '#FDF4EB',
          tint: '#FCE7D6',
        },
        canvas: {
          DEFAULT: '#FFF0DC',
          pure: '#FAF4ED',
          deep: '#F6E5CF',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          warm: '#FCF8F2',
          muted: '#F7EEE2',
        },
        line: {
          DEFAULT: '#EADBCC',
          dark: '#D4BFAB',
        },
        gold: {
          DEFAULT: '#C5852C',
          hover: '#A96F20',
          surface: '#FFF6E8',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Manrope', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 26px rgba(121, 11, 19, 0.05)',
        depth: '0 18px 45px rgba(121, 11, 19, 0.09)',
        '3d-btn': '0 4px 0 #4A060A, 0 8px 18px rgba(121, 11, 19, 0.22)',
        '3d-btn-active': '0 1px 0 #4A060A, 0 3px 8px rgba(121, 11, 19, 0.18)',
        '3d-card': '0 1px 1px rgba(0,0,0,0.03), -12px 20px 40px -10px rgba(121, 11, 19, 0.14), 0 0 0 1px #EADBCC',
      },
    },
  },
  plugins: [],
};
