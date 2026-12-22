/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        brand: {
          blue: '#3B82F6',
          indigo: '#6366F1',
          purple: '#8B5CF6',
          teal: '#0D9488',
        },
      },
      boxShadow: {
        soft: '0 8px 30px rgba(15, 23, 42, 0.06)',
        card: '0 4px 20px rgba(99, 102, 241, 0.07)',
      },
    },
  },
  plugins: [],
};
