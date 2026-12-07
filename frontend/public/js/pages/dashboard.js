/* Dashboard */
(function () {
  const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const setWidth = (id, p) => { const el = document.getElementById(id); if (el) el.style.width = Math.max(0, Math.min(100, p)) + '%'; };

  function greeting() {
    const h = Number(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta', hour: '2-digit', hour12: false }));
    if (h >= 4 && h < 11) return 'Selamat pagi';
    if (h >= 11 && h < 15) return 'Selamat siang';
    if (h >= 15 && h < 18) return 'Selamat sore';
    return 'Selamat malam';
  }

  async function init() {
    let me;
    try { me = await NipponAuth.requireAuth(); } catch { return; }

    let data;
    try {
      const res = await apiGet('/api/dashboard');
      data = res.data;
    } catch (e) {
      showToast(e.message || 'Gagal memuat beranda.');
      return;
    }

    const nama = (data.user && data.user.nama) || me.nama || '';
    setText('greeting', greeting() + ', ' + nama.split(' ')[0] + '!');

    const next = data.next_lesson;
    const continueBtn = document.getElementById('continueBtn');
    if (next) {
      setText('continueLabel', 'Lanjutkan Pelajaran Terakhir • ' + next.judul);
      continueBtn.addEventListener('click', () => { window.location.href = '/lesson/' + next.lesson_id; });
    } else {
      setText('continueLabel', 'Semua pelajaran selesai — ulangi untuk mengasah ingatan');
      continueBtn.addEventListener('click', () => { window.location.href = '/scripts'; });
    }

    // Progres keseluruhan
    const ov = data.overall_progress;
    const ovPct = Math.round(ov.percentage);
    setText('overallPct', ovPct + '%');
    setText('overallText', 'Penguasaan ' + ov.mastered_kana + ' dari ' + ov.total_kana + ' kana — ' + ovPct + '%');
    setWidth('overallBar', ov.percentage);

    // Hiragana
    const hira = data.scripts.hiragana;
    // setText('hiraPct', Math.round(hira.percentage) + '%');
    setText('hiraPct', 'Terbuka');
    setText('hiraPct2', Math.round(hira.percentage) + '%');
    setWidth('hiraBar', hira.percentage);

    // Katakana
    const kata = data.scripts.katakana;
    setText('kataPct2', Math.round(kata.percentage) + '%');
    setWidth('kataBar', kata.percentage);
    const kataStatus = document.getElementById('kataStatus');
    const kataHint = document.getElementById('kataHint');
    const kataCard = document.getElementById('kataCard');
    if (kata.unlocked) {
      kataStatus.textContent = 'Terbuka';
      kataStatus.className = 'pill green';
      kataHint.textContent = kata.completed_rows + ' dari ' + kata.total_rows + ' baris selesai';
    } else {
      kataStatus.textContent = 'Terkunci';
      kataStatus.className = 'pill';
      kataHint.innerHTML = '🔒 Selesaikan dasar Hiragana untuk membuka';
      kataCard.classList.add('locked');
      kataCard.addEventListener('click', (e) => {
        e.preventDefault();
        showToast('Selesaikan Hiragana Baris A untuk membuka Katakana.');
      });
    }

    // Streak & statistik
    setText('streakValue', (data.streak.current || 0) + ' hari');
    setText('statMastered', ov.mastered_kana);
    setText('statScore', data.avg_score != null ? data.avg_score : 0);
    setText('statAcc', (data.accuracy != null ? data.accuracy : 0) + '%');

    const weak = data.weak_kana_count || 0;
    ['weakBadge', 'weakBadgeMobile'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (weak > 0) { el.hidden = false; el.textContent = weak; } else { el.hidden = true; }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
