/**
 * Konfigurasi + koneksi database Nippon (MySQL/MariaDB).
 *
 * Satu file untuk env dan koneksi:
 * - Membaca backend/.env, menetapkan zona waktu Asia/Jakarta, validasi variabel wajib.
 * - Saat server dijalankan: database dibuat bila belum ada, tabel dibuat bila belum ada
 *   (CREATE TABLE IF NOT EXISTS dari seeds/schema.sql), lalu kurikulum di-seed bila kosong.
 *
 * CRUD ada di backend/models; file ini hanya env, koneksi, dan penyiapan awal.
 */
const fs = require('fs');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '../.env') });
process.env.TZ = 'Asia/Jakarta';

/* --------------------------------- ENV --------------------------------- */
const required = ['JWT_SECRET', 'DB_HOST', 'DB_USER', 'DB_NAME'];
const missing = required.filter((key) => !process.env[key] || String(process.env[key]).trim() === '');
if (missing.length) {
  console.error('[Nippon] Gagal start: variabel wajib kosong: ' + missing.join(', '));
  console.error('[Nippon] Salin backend/.env.example menjadi backend/.env lalu isi nilainya.');
  process.exit(1);
}

const env = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  corsOrigin: process.env.CORS_ORIGIN || process.env.FRONTEND_URL || 'http://localhost:3000',
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackUrl: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:4000/api/auth/google/callback',
  },
  get googleConfigured() {
    return Boolean(this.google.clientId && this.google.clientSecret);
  },
};

/* ------------------------------- Koneksi ------------------------------- */
const mysql = require('mysql2/promise');
const SCHEMA_FILE = path.join(__dirname, '../seeds/schema.sql');

let pool = null;

function baseOptions(database) {
  return {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database,
    charset: 'utf8mb4',
    timezone: '+07:00',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: true,
  };
}

/** 1. Buat database bila belum ada (connect tanpa `database`). */
async function ensureDatabase() {
  const conn = await mysql.createConnection(baseOptions(undefined));
  try {
    await conn.query(
      'CREATE DATABASE IF NOT EXISTS `' + process.env.DB_NAME + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
    );
  } finally {
    await conn.end();
  }
}

/** 2. Buat tabel bila belum ada — schema.sql memakai CREATE TABLE IF NOT EXISTS. */
async function ensureTables() {
  const sql = fs.readFileSync(SCHEMA_FILE, 'utf8');
  await pool.query(sql);
}

/** 3. Isi kurikulum (214 kana + 56 pelajaran) bila tabel lessons masih kosong. */
async function ensureSeed() {
  const rows = await query('SELECT COUNT(*) AS jumlah FROM lessons');
  if (Number(rows[0].jumlah) > 0) return { seeded: false, lessons: 0, kana: 0 };

  const { seedDatabase } = require('../seeds/seed');
  const hasil = await seedDatabase(pool);
  return { seeded: true, lessons: hasil.lessons, kana: hasil.kana };
}

/**
 * Jalankan sekali saat server start.
 * Urutan: database → tabel → seed kurikulum.
 */
async function init() {
  await ensureDatabase();
  pool = mysql.createPool(baseOptions(process.env.DB_NAME));

  const tables = await query(
    `SELECT COUNT(*) AS jumlah FROM information_schema.tables
     WHERE table_schema = ? AND table_name IN
       ('users','lessons','kana','user_lesson_progress','user_kana_mastery','quiz_attempts')`,
    [process.env.DB_NAME]
  );
  const adaSebelumnya = Number(tables[0].jumlah);

  await ensureTables();
  const seed = await ensureSeed();

  const [jumlah] = await query(
    `SELECT (SELECT COUNT(*) FROM lessons) AS lessons, (SELECT COUNT(*) FROM kana) AS kana,
            (SELECT COUNT(*) FROM users) AS users`
  );

  console.log(
    '[Nippon] MySQL ' + process.env.DB_HOST + ':' + process.env.DB_PORT + '/' + process.env.DB_NAME +
    ' — tabel: ' + (adaSebelumnya === 6 ? 'sudah ada' : 'dibuat otomatis (' + adaSebelumnya + '/6 → 6)')
  );
  console.log(
    '[Nippon] Data: ' + jumlah.lessons + ' pelajaran, ' + jumlah.kana + ' kana, ' +
    jumlah.users + ' pengguna' + (seed.seeded ? ' (kurikulum baru di-seed)' : '')
  );
  return { pool, seed };
}

async function query(sql, params = []) {
  if (!pool) throw new Error('Koneksi database belum siap — panggil init() lebih dulu.');
  const [rows] = await pool.query(sql, params);
  return rows;
}

function getPool() {
  return pool;
}

async function close() {
  if (pool) await pool.end();
  pool = null;
}

/* ----------------------------- Waktu (WIB) ----------------------------- */
function todayJakarta() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

function yesterdayJakarta() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000)
    .toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

module.exports = { env, init, query, getPool, close, todayJakarta, yesterdayJakarta };
