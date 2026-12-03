/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0F172A',
          slate: '#1E293B',
          saffron: '#EA580C',
          saffronHover: '#C2410C',
          saffronLight: '#FFF7ED',
          emerald: '#059669',
          emeraldLight: '#ECFDF5',
          amber: '#D97706',
          canvas: '#F8FAFC',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 10px -2px rgba(15, 23, 42, 0.06), 0 1px 3px 0 rgba(15, 23, 42, 0.04)',
        elevated: '0 14px 36px -10px rgba(15, 23, 42, 0.14)',
      },
    },
  },
  plugins: [],
};
