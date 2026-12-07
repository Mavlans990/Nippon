/**
 * Konfigurasi Tailwind (dipakai lewat @config di src/input.css).
 * Token warna & font Nippon dipusatkan di sini dan di @theme.
 */
module.exports = {
  content: [
    './layouts/**/*.ejs',
    './pages/**/*.ejs',
    './public/js/**/*.js',
  ],
  theme: {
    extend: {
      colors: {
        nippon: {
          bg: '#000000',
          card: '#111111',
          'card-2': '#1a1a1a',
          border: '#262626',
          blue: '#4865ff',
          green: '#10B981',
          purple: '#8B5CF6',
          red: '#EF4444',
          muted: '#a3a3a3',
          paper: '#F8FAFC',
          ink: '#0F172A',
        },
      },
      fontFamily: {
        ui: ['Poppins', 'Zona Pro', 'Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        kana: ['"Noto Sans JP"', '"Hiragino Sans"', '"Yu Gothic"', 'sans-serif'],
      },
    },
  },
};
