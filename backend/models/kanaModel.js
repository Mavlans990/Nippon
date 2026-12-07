const db = require('../config/connect');

function normalize(row) {
  let goresan = row.data_goresan;
  if (typeof goresan === 'string') {
    try { goresan = JSON.parse(goresan); } catch { goresan = []; }
  }
  return { ...row, data_goresan: goresan };
}

async function getAll() {
  const rows = await db.query('SELECT * FROM kana ORDER BY id ASC');
  return rows.map(normalize);
}

async function getByLesson(lessonId) {
  const rows = await db.query(
    'SELECT * FROM kana WHERE lesson_id = ? ORDER BY urutan_baris ASC',
    [lessonId]
  );
  return rows.map(normalize);
}

async function getById(id) {
  const rows = await db.query('SELECT * FROM kana WHERE id = ?', [id]);
  return rows[0] ? normalize(rows[0]) : null;
}

module.exports = { getAll, getByLesson, getById, normalize };
