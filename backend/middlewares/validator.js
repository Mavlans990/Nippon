const MODES = ['pilihan_ganda', 'voice', 'tulis'];

function isValidMode(mode) {
  return MODES.includes(mode);
}

function validateAnswers(body) {
  if (!body || !Array.isArray(body.answers) || body.answers.length === 0) {
    return 'Format jawaban tidak valid.';
  }
  if (body.answers.length > 50) return 'Jumlah jawaban terlalu banyak.';
  for (const a of body.answers) {
    if (!a || !Number.isInteger(a.kana_id) || a.kana_id <= 0) return 'kana_id tidak valid.';
    if (!isValidMode(a.mode_soal)) return 'mode_soal tidak valid.';
    if (typeof a.benar !== 'boolean') return 'Status benar/salah tidak valid.';
    if (a.waktu_jawab_ms != null && (!Number.isInteger(a.waktu_jawab_ms) || a.waktu_jawab_ms < 0)) {
      return 'waktu_jawab_ms tidak valid.';
    }
  }
  return null;
}

module.exports = { validateAnswers, isValidMode };
