const db = require('../config/connect');
const kanaModel = require('./kanaModel');
const progressModel = require('./progressModel');

/* ------------------------- lessons ------------------------- */
async function getAll() {
  if (db.isMysql()) {
    return db.query('SELECT * FROM lessons ORDER BY urutan ASC');
  }
  return [...db.store().lessons].sort((a, b) => a.urutan - b.urutan);
}

async function getById(id) {
  if (db.isMysql()) {
    const rows = await db.query('SELECT * FROM lessons WHERE id = ?', [id]);
    return rows[0] || null;
  }
  return db.store().lessons.find((l) => l.id === Number(id)) || null;
}

/**
 * Aturan kunci baris (PRD §4.4):
 * - Hiragana baris N>1 terbuka setelah Hiragana N-1 lulus.
 * - Katakana baris 1 terbuka setelah Hiragana baris 1 lulus.
 * - Katakana baris N>1 terbuka setelah Hiragana N lulus DAN Katakana N-1 lulus.
 */
function isUnlocked(lessons, progressMap, lesson) {
  const byOrder = (script, n) => lessons.find((l) => l.script === script && l.urutan_baris_script === n);
  const passed = (l) => Boolean(l && progressMap[l.id] && progressMap[l.id].lulus);
  const n = lesson.urutan_baris_script;

  if (lesson.script === 'hiragana') {
    if (n === 1) return true;
    return passed(byOrder('hiragana', n - 1));
  }
  if (n === 1) return passed(byOrder('hiragana', 1));
  return passed(byOrder('hiragana', n)) && passed(byOrder('katakana', n - 1));
}

/** Daftar baris + status kunci/selesai + skor terbaik untuk halaman Pilih Baris. */
async function getRowsWithStatus(userId, script) {
  const lessons = await getAll();
  const progressMap = await progressModel.getAllByUser(userId);
  const rows = [];

  for (const lesson of lessons.filter((l) => l.script === script)
    .sort((a, b) => a.urutan_baris_script - b.urutan_baris_script)) {
    const kana = await kanaModel.getByLesson(lesson.id);
    const progress = progressMap[lesson.id] || null;
    const unlocked = isUnlocked(lessons, progressMap, lesson);
    const status = progress && progress.lulus ? 'selesai' : unlocked ? 'berjalan' : 'terkunci';

    rows.push({
      lesson_id: lesson.id,
      script: lesson.script,
      kelompok: lesson.kelompok,
      baris: lesson.baris,
      judul: lesson.judul,
      urutan_baris_script: lesson.urutan_baris_script,
      kana: kana.map((k) => ({ id: k.id, karakter: k.karakter, romaji: k.romaji })),
      kana_string: kana.map((k) => k.karakter).join(''),
      romaji_string: kana.map((k) => k.romaji).join(' '),
      status,
      unlocked,
      nilai_terbaik: progress ? Number(progress.nilai_terbaik || 0) : 0,
      percobaan: progress ? progress.percobaan || 0 : 0,
    });
  }
  return rows;
}

/** Pelajaran yang sedang berjalan (baris terbuka pertama yang belum lulus). */
async function getNextLesson(userId) {
  const lessons = await getAll();
  const progressMap = await progressModel.getAllByUser(userId);
  for (const lesson of [...lessons].sort((a, b) => a.urutan - b.urutan)) {
    const progress = progressMap[lesson.id];
    if (progress && progress.lulus) continue;
    if (isUnlocked(lessons, progressMap, lesson)) return lesson;
  }
  return null;
}

module.exports = { getAll, getById, isUnlocked, getRowsWithStatus, getNextLesson };
