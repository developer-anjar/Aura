/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        aura: {
          bg: 'var(--aura-bg)',
          sidebar: 'var(--aura-sidebar)',
          card: 'var(--aura-card)',
          'card-secondary': 'var(--aura-card-secondary)',
          input: 'var(--aura-input)',
          border: 'var(--aura-border)',
          orange: 'var(--aura-orange)',
          'orange-secondary': 'var(--aura-orange-secondary)',
          'orange-hover': 'var(--aura-orange-hover)',
          lavender: 'var(--aura-lavender)',
          'lavender-secondary': 'var(--aura-lavender-secondary)',
          'lavender-bg': 'var(--aura-lavender-bg)',
          text: 'var(--aura-text)',
          'text-secondary': 'var(--aura-text-secondary)',
          'text-muted': 'var(--aura-text-muted)',
          success: 'var(--aura-success)',
          warning: 'var(--aura-warning)',
          error: 'var(--aura-error)',
        },
      },
      borderRadius: {
        card: '16px',
        btn: '10px',
      },
    },
  },
  plugins: [],
};
