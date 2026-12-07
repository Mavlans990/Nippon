/** Agregasi statistik untuk dashboard & profil (dipakai controller). */
const { isMastered, isWeak } = require('./masteryHelper');

const TOTAL_KANA = 214;
const TOTAL_ROWS = 28;

function dashboardStats({ lessons, progressMap, mastery }) {
  const mastered = mastery.filter(isMastered).length;
  const totalBenar = mastery.reduce((sum, m) => sum + (m.jumlah_benar || 0), 0);
  const totalSalah = mastery.reduce((sum, m) => sum + (m.jumlah_salah || 0), 0);
  const totalAnswered = totalBenar + totalSalah;
  const accuracy = totalAnswered ? Math.round((totalBenar / totalAnswered) * 100) : 0;

  const attempted = Object.values(progressMap).filter((p) => (p.percobaan || 0) > 0);
  const avgScore = attempted.length
    ? Math.round(attempted.reduce((sum, p) => sum + Number(p.nilai_terbaik || 0), 0) / attempted.length)
    : 0;

  const lulus = (script) => lessons
    .filter((l) => l.script === script && progressMap[l.id] && progressMap[l.id].lulus)
    .length;

  return {
    mastered_kana: mastered,
    total_kana: TOTAL_KANA,
    percentage: Math.round((mastered / TOTAL_KANA) * 1000) / 10,
    hiragana_completed: lulus('hiragana'),
    katakana_completed: lulus('katakana'),
    total_rows: TOTAL_ROWS,
    avg_score: avgScore,
    accuracy,
    total_answered: totalAnswered,
    weak_kana_count: mastery.filter(isWeak).length,
  };
}

module.exports = { dashboardStats, TOTAL_KANA, TOTAL_ROWS };
