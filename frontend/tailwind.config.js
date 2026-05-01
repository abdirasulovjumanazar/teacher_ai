/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        sidebar: {
          bg: '#0D0B1E',
          hover: '#1C1A36',
          active: '#272550',
          border: '#1F1D38',
          text: '#8B89A8',
          active_text: '#FFFFFF',
          muted: '#4D4B6A',
        },
        brand: {
          50: '#EEEEFF',
          100: '#E0E0FF',
          200: '#C7C7FE',
          400: '#8183F4',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
        },
        surface: '#FFFFFF',
        bg: '#F4F5FC',
        border: '#E4E6F0',
        text: {
          primary: '#1A1B2E',
          secondary: '#6B7280',
          muted: '#9CA3AF',
        },
        success: '#10B981',
        warning: '#F59E0B',
        error: '#EF4444',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
        'card-md': '0 4px 12px 0 rgb(0 0 0 / 0.08)',
        'card-lg': '0 8px 24px 0 rgb(0 0 0 / 0.10)',
        input: '0 0 0 3px rgb(99 102 241 / 0.15)',
      },
      animation: {
        blink: 'blink 1s step-end infinite',
        'slide-in': 'slideIn 0.2s ease-out',
        'fade-in': 'fadeIn 0.3s ease-out',
        'spin-slow': 'spin 2s linear infinite',
      },
      keyframes: {
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
