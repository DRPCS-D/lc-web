/** Configuración de Tailwind (compilado a assets/css/tailwind.css con `npm run build:css`). */
module.exports = {
  content: ['./*.html', './assets/js/**/*.js'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#9f1814', dark: '#7c1210', deep: '#b9040f' },
        accent: '#e6e6e6',
        ink: '#1a1a1a',
        night: '#1a1a1a',
        muted: '#666666',
        soft: '#f5f5f5',
        line: '#e6e6e6',
      },
      borderRadius: { card: '18px' },
      fontFamily: { sans: ['Ubuntu', 'system-ui', 'sans-serif'], titulo: ['Agressive', 'Ubuntu', 'system-ui', 'sans-serif'] },
    },
  },
};
