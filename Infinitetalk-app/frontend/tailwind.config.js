/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Custom color palette for glassmorphism dark theme
        'bg-primary': '#0a0a0f',
        'bg-secondary': '#12121a',
        'surface-glass': 'rgba(255, 255, 255, 0.05)',
        'border-glass': 'rgba(255, 255, 255, 0.1)',
        'text-primary': '#f0f0f5',
        'text-secondary': '#8888a0',
        'accent-primary': '#6366f1',
        'accent-secondary': '#8b5cf6',
      },
      backgroundImage: {
        'accent-gradient': 'linear-gradient(135deg, #6366f1, #8b5cf6)',
        'progress-gradient': 'linear-gradient(90deg, #6366f1, #06b6d4)',
      },
      backdropBlur: {
        'xl': '24px',
        '2xl': '40px',
      },
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
        'mono': ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-in': 'slideIn 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
