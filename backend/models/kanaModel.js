const db = require('../config/connect');

function normalize(row) {
  let goresan = row.data_goresan;
  if (typeof goresan === 'string') {
    try { goresan = JSON.parse(goresan); } catch { goresan = []; }
  }
  return { ...row, data_goresan: goresan };
}

async function getAll() {
  if (db.isMysql()) {
    const rows = await db.query('SELECT * FROM kana ORDER BY id ASC');
    return rows.map(normalize);
  }
  return [...db.store().kana].sort((a, b) => a.id - b.id).map(normalize);
}

async function getByLesson(lessonId) {
  if (db.isMysql()) {
    const rows = await db.query(
      'SELECT * FROM kana WHERE lesson_id = ? ORDER BY urutan_baris ASC',
      [lessonId]
    );
    return rows.map(normalize);
  }
  return db.store().kana
    .filter((k) => k.lesson_id === Number(lessonId))
    .sort((a, b) => a.urutan_baris - b.urutan_baris)
    .map(normalize);
}

async function getById(id) {
  if (db.isMysql()) {
    const rows = await db.query('SELECT * FROM kana WHERE id = ?', [id]);
    return rows[0] ? normalize(rows[0]) : null;
  }
  const row = db.store().kana.find((k) => k.id === Number(id));
  return row ? normalize(row) : null;
}

module.exports = { getAll, getByLesson, getById, normalize };
