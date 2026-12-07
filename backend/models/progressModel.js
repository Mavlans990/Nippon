const db = require('../config/connect');
const kanaModel = require('./kanaModel');
const { accuracyOf, isWeak } = require('../utils/masteryHelper');

/* ------------------------- user_lesson_progress ------------------------- */
async function getAllByUser(userId) {
  const rows = await db.query('SELECT * FROM user_lesson_progress WHERE user_id = ?', [userId]);
  const map = {};
  rows.forEach((row) => { map[row.lesson_id] = row; });
  return map;
}

async function getOne(userId, lessonId) {
  const rows = await db.query(
    'SELECT * FROM user_lesson_progress WHERE user_id = ? AND lesson_id = ?',
    [userId, lessonId]
  );
  return rows[0] || null;
}

async function upsertLessonProgress(userId, lessonId, score, passed) {
  await db.query(
    `INSERT INTO user_lesson_progress (user_id, lesson_id, nilai_terbaik, lulus, percobaan)
     VALUES (?, ?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE nilai_terbaik = GREATEST(nilai_terbaik, VALUES(nilai_terbaik)),
       lulus = IF(VALUES(lulus) = 1, TRUE, lulus), percobaan = percobaan + 1`,
    [userId, lessonId, score, passed ? 1 : 0]
  );
  return getOne(userId, lessonId);
}

/* ------------------------- user_kana_mastery ------------------------- */
async function getMasteryByUser(userId) {
  return db.query('SELECT * FROM user_kana_mastery WHERE user_id = ?', [userId]);
}

async function upsertMastery(userId, kanaId, benar) {
  await db.query(
    `INSERT INTO user_kana_mastery (user_id, kana_id, jumlah_benar, jumlah_salah, terakhir_benar)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE jumlah_benar = jumlah_benar + VALUES(jumlah_benar),
       jumlah_salah = jumlah_salah + VALUES(jumlah_salah), terakhir_benar = VALUES(terakhir_benar)`,
    [userId, kanaId, benar ? 1 : 0, benar ? 0 : 1, benar ? 1 : 0]
  );
}

/** Kana terlemah (maks 10) lengkap dengan karakter + akurasi. */
async function getWeakKana(userId, limit = 10) {
  const mastery = await getMasteryByUser(userId);
  const weak = mastery
    .filter(isWeak)
    .map((row) => ({ ...row, akurasi: Math.round(accuracyOf(row)) }))
    .sort((a, b) => a.akurasi - b.akurasi)
    .slice(0, limit);

  const out = [];
  for (const row of weak) {
    const kana = await kanaModel.getById(row.kana_id);
    if (kana) {
      out.push({
        ...kana,
        akurasi: row.akurasi,
        jumlah_benar: row.jumlah_benar,
        jumlah_salah: row.jumlah_salah,
      });
    }
  }
  return out;
}

/* ------------------------- quiz_attempts ------------------------- */
async function insertAttempts(userId, lessonId, answers) {
  for (const answer of answers) {
    await db.query(
      `INSERT INTO quiz_attempts (user_id, lesson_id, kana_id, mode_soal, benar, waktu_jawab_ms)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, lessonId || null, answer.kana_id, answer.mode_soal, answer.benar ? 1 : 0,
        answer.waktu_jawab_ms || null]
    );
  }
}

module.exports = {
  getAllByUser,
  getOne,
  upsertLessonProgress,
  getMasteryByUser,
  upsertMastery,
  getWeakKana,
  insertAttempts,
};
