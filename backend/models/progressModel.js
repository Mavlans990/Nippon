const db = require('../config/connect');
const kanaModel = require('./kanaModel');
const { accuracyOf, isWeak } = require('../utils/masteryHelper');

/* ------------------------- user_lesson_progress ------------------------- */
async function getAllByUser(userId) {
  if (db.isMysql()) {
    const rows = await db.query('SELECT * FROM user_lesson_progress WHERE user_id = ?', [userId]);
    const map = {};
    rows.forEach((r) => { map[r.lesson_id] = r; });
    return map;
  }
  const map = {};
  db.store().user_lesson_progress
    .filter((r) => r.user_id === Number(userId))
    .forEach((r) => { map[r.lesson_id] = r; });
  return map;
}

async function getOne(userId, lessonId) {
  if (db.isMysql()) {
    const rows = await db.query(
      'SELECT * FROM user_lesson_progress WHERE user_id = ? AND lesson_id = ?',
      [userId, lessonId]
    );
    return rows[0] || null;
  }
  return db.store().user_lesson_progress.find(
    (r) => r.user_id === Number(userId) && r.lesson_id === Number(lessonId)
  ) || null;
}

async function upsertLessonProgress(userId, lessonId, score, passed) {
  if (db.isMysql()) {
    await db.query(
      `INSERT INTO user_lesson_progress (user_id, lesson_id, nilai_terbaik, lulus, percobaan)
       VALUES (?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE nilai_terbaik = GREATEST(nilai_terbaik, VALUES(nilai_terbaik)),
         lulus = IF(VALUES(lulus) = 1, TRUE, lulus), percobaan = percobaan + 1`,
      [userId, lessonId, score, passed ? 1 : 0]
    );
    return getOne(userId, lessonId);
  }
  const store = db.store();
  let row = store.user_lesson_progress.find(
    (r) => r.user_id === Number(userId) && r.lesson_id === Number(lessonId)
  );
  if (!row) {
    row = {
      id: db.nextId('user_lesson_progress'),
      user_id: Number(userId),
      lesson_id: Number(lessonId),
      nilai_terbaik: score,
      lulus: passed,
      percobaan: 1,
      terakhir_dipelajari: new Date().toISOString(),
    };
    store.user_lesson_progress.push(row);
  } else {
    row.nilai_terbaik = Math.max(Number(row.nilai_terbaik) || 0, score);
    row.lulus = row.lulus || passed;
    row.percobaan = (row.percobaan || 0) + 1;
    row.terakhir_dipelajari = new Date().toISOString();
  }
  db.save();
  return row;
}

/* ------------------------- user_kana_mastery ------------------------- */
async function getMasteryByUser(userId) {
  if (db.isMysql()) {
    return db.query('SELECT * FROM user_kana_mastery WHERE user_id = ?', [userId]);
  }
  return db.store().user_kana_mastery.filter((m) => m.user_id === Number(userId));
}

async function upsertMastery(userId, kanaId, benar) {
  if (db.isMysql()) {
    await db.query(
      `INSERT INTO user_kana_mastery (user_id, kana_id, jumlah_benar, jumlah_salah, terakhir_benar)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE jumlah_benar = jumlah_benar + VALUES(jumlah_benar),
         jumlah_salah = jumlah_salah + VALUES(jumlah_salah), terakhir_benar = VALUES(terakhir_benar)`,
      [userId, kanaId, benar ? 1 : 0, benar ? 0 : 1, benar ? 1 : 0]
    );
    return;
  }
  const store = db.store();
  let row = store.user_kana_mastery.find(
    (m) => m.user_id === Number(userId) && m.kana_id === Number(kanaId)
  );
  if (!row) {
    row = {
      id: db.nextId('user_kana_mastery'),
      user_id: Number(userId),
      kana_id: Number(kanaId),
      jumlah_benar: benar ? 1 : 0,
      jumlah_salah: benar ? 0 : 1,
      terakhir_benar: benar,
      terakhir_dijawab: new Date().toISOString(),
    };
    store.user_kana_mastery.push(row);
  } else {
    if (benar) row.jumlah_benar += 1; else row.jumlah_salah += 1;
    row.terakhir_benar = benar;
    row.terakhir_dijawab = new Date().toISOString();
  }
  db.save();
}

/** Kana terlemah (maks 10) lengkap dengan karakter + akurasi. */
async function getWeakKana(userId, limit = 10) {
  const mastery = await getMasteryByUser(userId);
  const weak = mastery
    .filter(isWeak)
    .map((m) => ({ ...m, akurasi: Math.round(accuracyOf(m)) }))
    .sort((a, b) => a.akurasi - b.akurasi)
    .slice(0, limit);

  const out = [];
  for (const m of weak) {
    const kana = await kanaModel.getById(m.kana_id);
    if (kana) {
      out.push({
        ...kana,
        akurasi: m.akurasi,
        jumlah_benar: m.jumlah_benar,
        jumlah_salah: m.jumlah_salah,
      });
    }
  }
  return out;
}

/* ------------------------- quiz_attempts ------------------------- */
async function insertAttempts(userId, lessonId, answers) {
  if (db.isMysql()) {
    for (const a of answers) {
      await db.query(
        `INSERT INTO quiz_attempts (user_id, lesson_id, kana_id, mode_soal, benar, waktu_jawab_ms)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, lessonId || null, a.kana_id, a.mode_soal, a.benar ? 1 : 0, a.waktu_jawab_ms || null]
      );
    }
    return;
  }
  const store = db.store();
  answers.forEach((a) => {
    store.quiz_attempts.push({
      id: db.nextId('quiz_attempts'),
      user_id: Number(userId),
      lesson_id: lessonId || null,
      kana_id: a.kana_id,
      mode_soal: a.mode_soal,
      benar: !!a.benar,
      waktu_jawab_ms: a.waktu_jawab_ms || null,
      dibuat_pada: new Date().toISOString(),
    });
  });
  db.save();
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
