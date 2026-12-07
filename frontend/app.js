/**
 * Frontend Nippon — server EJS (port 3000).
 * Semua request /api diproxy ke backend (port 4000); browser cukup membuka port 3000.
 */
require('dotenv').config();

const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);
const API_URL = process.env.API_URL || 'http://localhost:4000';

app.set('view engine', 'ejs');
app.set('views', __dirname);
app.use(expressLayouts);
app.set('layout', 'layouts/main-layout');

app.use('/public', express.static(path.join(__dirname, 'public')));

// /api/* → backend 4000 (cookie HttpOnly ikut diteruskan)
app.use('/api', createProxyMiddleware({
  target: API_URL,
  changeOrigin: false,
  xfwd: true,
  onError(err, req, res) {
    res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ success: false, message: 'Layanan backend tidak dapat dihubungi.' }));
  },
}));

/* ------------------------- Route halaman ------------------------- */
const CORE_SCRIPTS = ['/public/js/core/api.js', '/public/js/core/auth.js'];

app.get('/', (req, res) => {
  res.render('pages/landing', { layout: false, title: 'Nippon — Belajar Hiragana & Katakana' });
});

app.get('/dashboard', (req, res) => {
  res.render('pages/dashboard', {
    layout: 'layouts/main-layout',
    title: 'Beranda — Nippon',
    hideTopbar: true,
    showBottomNav: true,
    scripts: [...CORE_SCRIPTS, '/public/js/pages/dashboard.js'],
  });
});

app.get('/scripts', (req, res) => {
  res.render('pages/scripts', {
    layout: 'layouts/main-layout',
    title: 'Pilih Huruf — Nippon',
    backHref: '/dashboard',
    backLabel: 'Kembali',
    scripts: [...CORE_SCRIPTS, '/public/js/pages/scripts.js'],
  });
});

app.get('/rows', (req, res) => {
  res.render('pages/rows', {
    layout: 'layouts/main-layout',
    title: 'Pilih Baris — Nippon',
    backHref: '/scripts',
    backLabel: 'Kembali',
    scripts: [...CORE_SCRIPTS, '/public/js/pages/rows.js'],
  });
});

app.get('/lesson/:id', (req, res) => {
  res.render('pages/lesson', {
    layout: 'layouts/main-layout',
    title: 'Belajar Kana — Nippon',
    backHref: '/scripts',
    backLabel: 'Kembali',
    lessonId: Number(req.params.id) || 0,
    scripts: [
      ...CORE_SCRIPTS,
      '/public/js/kana/speech.js',
      '/public/js/kana/canvas.js',
      '/public/js/kana/strokePlayer.js',
      '/public/js/kana/quizEngine.js',
      '/public/js/pages/lesson.js',
    ],
  });
});

app.get('/review', (req, res) => {
  res.render('pages/review', {
    layout: 'layouts/main-layout',
    title: 'Latihan Ulang — Nippon',
    backHref: '/dashboard',
    backLabel: 'Kembali',
    scripts: [
      ...CORE_SCRIPTS,
      '/public/js/kana/speech.js',
      '/public/js/kana/canvas.js',
      '/public/js/kana/quizEngine.js',
      '/public/js/pages/review.js',
    ],
  });
});

app.get('/profile', (req, res) => {
  res.render('pages/profile', {
    layout: 'layouts/main-layout',
    title: 'Profil — Nippon',
    backHref: '/dashboard',
    backLabel: 'Kembali',
    scripts: [...CORE_SCRIPTS, '/public/js/pages/profile.js'],
  });
});

app.use((req, res) => {
  res.status(404).render('pages/404', { layout: false, title: 'Halaman tidak ditemukan — Nippon' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('[Nippon] Frontend jalan di http://localhost:' + PORT + ' → API ' + API_URL);
});
