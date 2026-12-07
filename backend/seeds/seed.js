/**
 * Seed kurikulum Nippon: 56 pelajaran + 214 kana.
 *
 * - Otomatis: dipanggil `config/connect.js` saat server start bila tabel lessons kosong.
 * - Manual:  cd backend && npm run seed   (menghapus data kurikulum lalu mengisi ulang)
 */
const { buildCurriculum } = require('./kanaData');

const TABEL_URUT = ['quiz_attempts', 'user_kana_mastery', 'user_lesson_progress', 'kana', 'lessons'];

/**
 * @param {import('mysql2/promise').Pool|import('mysql2/promise').Connection} conn
 * @param {{ reset?: boolean }} opsi
 */
async function seedDatabase(conn, { reset = false } = {}) {
  if (reset) {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const tabel of TABEL_URUT) await conn.query('DELETE FROM ' + tabel);
    await conn.query('SET FOREIGN_KEY_CHECKS = 1');
  }

  const [cek] = await conn.query('SELECT COUNT(*) AS jumlah FROM lessons');
  if (Number(cek[0].jumlah) > 0) {
    return { lessons: 0, kana: 0, skipped: true };
  }

  const { lessons, kana } = buildCurriculum();

  for (const lesson of lessons) {
    await conn.query(
      `INSERT INTO lessons (id, script, kelompok, baris, judul, urutan_baris_script, urutan, jumlah_soal)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [lesson.id, lesson.script, lesson.kelompok, lesson.baris, lesson.judul,
        lesson.urutan_baris_script, lesson.urutan, lesson.jumlah_soal]
    );
  }

  for (const item of kana) {
    await conn.query(
      `INSERT INTO kana (id, lesson_id, script, kelompok, baris, karakter, romaji, urutan_baris, data_goresan, audio_teks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [item.id, item.lesson_id, item.script, item.kelompok, item.baris, item.karakter,
        item.romaji, item.urutan_baris, JSON.stringify(item.data_goresan), item.audio_teks]
    );
  }

  return { lessons: lessons.length, kana: kana.length, skipped: false };
}

module.exports = { seedDatabase };

/* --------------------------------- CLI --------------------------------- */
if (require.main === module) {
  (async () => {
    const db = require('../config/connect');
    try {
      await db.init();
      const hasil = await seedDatabase(db.getPool(), { reset: true });
      console.log('Seed selesai: ' + hasil.lessons + ' pelajaran, ' + hasil.kana + ' kana.');
    } catch (err) {
      console.error('Seed gagal:', err.message);
      process.exitCode = 1;
    } finally {
      await db.close();
    }
  })();
}
