/**
 * Backend Nippon — REST API (port 4000).
 * Alur: request → routes → controllers → models / utils → JSON.
 * Saat start: database & tabel dibuat otomatis bila belum ada, kurikulum di-seed bila kosong.
 */
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const passport = require('passport');

const { env, init } = require('./config/connect');
const { initPassport } = require('./config/passport');
const { errorHandler, notFound } = require('./middlewares/errorHandler');
const apiRoutes = require('./routes');

const app = express();

initPassport();

app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Session hanya untuk alur OAuth Google; sesi aplikasi memakai JWT HttpOnly cookie.
app.use(session({
  secret: env.jwtSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' },
}));
app.use(passport.initialize());
app.use(passport.session());

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      database: process.env.DB_NAME + '@' + process.env.DB_HOST + ':' + process.env.DB_PORT,
      google_oauth: env.googleConfigured ? 'aktif' : 'mode demo',
    },
  });
});

app.use('/api', apiRoutes);
app.use('/api', notFound);
app.use(errorHandler);

(async () => {
  try {
    await init();
    app.listen(env.port, '0.0.0.0', () => {
      console.log('[Nippon] API jalan di http://localhost:' + env.port + ' (TZ=Asia/Jakarta)');
    });
  } catch (err) {
    console.error('[Nippon] Gagal menyiapkan database: ' + err.message);
    console.error('[Nippon] Periksa DB_HOST / DB_PORT / DB_USER / DB_PASSWORD / DB_NAME di backend/.env');
    process.exit(1);
  }
})();

module.exports = app;
