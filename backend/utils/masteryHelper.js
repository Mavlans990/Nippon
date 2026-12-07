/** Helper kriteria kana lemah (PRD §4.9): akurasi < 75% atau jawaban terakhir salah. */

function accuracyOf(mastery) {
  const total = (mastery.jumlah_benar || 0) + (mastery.jumlah_salah || 0);
  return total ? (mastery.jumlah_benar / total) * 100 : 0;
}

function isWeak(mastery) {
  const total = (mastery.jumlah_benar || 0) + (mastery.jumlah_salah || 0);
  if (!total) return false;
  return accuracyOf(mastery) < 75 || mastery.terakhir_benar === false || mastery.terakhir_benar === 0;
}

function isMastered(mastery) {
  const total = (mastery.jumlah_benar || 0) + (mastery.jumlah_salah || 0);
  return total > 0 && accuracyOf(mastery) >= 75;
}

module.exports = { accuracyOf, isWeak, isMastered };
