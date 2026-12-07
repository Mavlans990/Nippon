require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

process.env.TZ = 'Asia/Jakarta';

const required = ['JWT_SECRET'];
const missing = required.filter((key) => !process.env[key] || String(process.env[key]).trim() === '');
if (missing.length) {
  console.error('[Nippon] Gagal start: variabel wajib kosong: ' + missing.join(', '));
  console.error('[Nippon] Salin backend/.env.example menjadi backend/.env dan isi JWT_SECRET.');
  process.exit(1);
}

module.exports = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  corsOrigin: process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:3000',
  db: {
    host: process.env.DB_HOST || '',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || '',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'nippon',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:4000/api/auth/google/callback',
  },
  get googleConfigured() {
    return Boolean(this.google.clientId && this.google.clientSecret);
  },
  get mysqlConfigured() {
    return Boolean(this.db.host && this.db.user && this.db.name);
  },
};
