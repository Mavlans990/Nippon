/* Latihan Ulang — sesi kuis kana lemah (maks 10 kana) */
(function () {
  const el = (id) => document.getElementById(id);
  let weak = [];
  let questions = [];

  function row(k) {
    const acc = Math.round(k.akurasi);
    return (
      '<div class="card review-row">' +
        '<div class="rk kana-font">' + escapeHtml(k.karakter) + '</div>' +
        '<div class="rmid">' +
          '<div class="rt">' + escapeHtml(k.karakter) + ' <span class="muted">(' + escapeHtml(k.romaji) + ')</span> — Akurasi ' + acc + '%</div>' +
          '<div class="progress red"><div style="width:' + Math.max(3, Math.min(100, acc)) + '%"></div></div>' +
        '</div>' +
        '<button class="btn btn-ghost" data-train style="min-height:38px;padding:8px 18px;font-size:13px">Latih</button>' +
      '</div>'
    );
  }

  async function load() {
    el('reviewQuiz').hidden = true;
    el('reviewResult').hidden = true;
    el('reviewList').hidden = false;
    try {
      const res = await apiGet('/api/review');
      weak = res.data.weak_kana || [];
      questions = res.data.questions || [];
    } catch (e) {
      el('weakList').innerHTML = '<p class="muted small">' + escapeHtml(e.message) + '</p>';
      return;
    }

    if (!weak.length) {
      el('weakList').innerHTML =
        '<div class="card card-pad" style="text-align:center;padding:34px 20px">' +
          '<div style="font-size:40px" class="kana-font">🎉</div>' +
          '<h3 style="margin:10px 0 6px">Belum ada kana lemah</h3>' +
          '<p class="small muted" style="margin:0">Semua kana yang sudah kamu jawab punya akurasi ≥ 75%. Terus latihan agar tetap kuat.</p>' +
        '</div>';
      el('startBtn').disabled = true;
      return;
    }
    el('startBtn').disabled = false;
    el('weakList').innerHTML = weak.map(row).join('');
    el('weakList').querySelectorAll('[data-train]').forEach((b) => {
      b.addEventListener('click', startSession);
    });
  }

  function startSession() {
    if (!questions.length) { showToast('Belum ada kana lemah untuk dilatih.'); return; }
    el('reviewList').hidden = true;
    el('reviewResult').hidden = true;
    el('reviewQuiz').hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    el('reviewQuizMount').innerHTML = '';
    new QuizEngine(el('reviewQuizMount'), questions, {
      title: 'Latihan Ulang',
      pool: weak.map((k) => ({ karakter: k.karakter, romaji: k.romaji })),
      onFinish: (answers) => submit(answers),
    });
  }

  async function submit(answers) {
    try {
      const res = await apiPost('/api/review/submit', { answers });
      const d = res.data;
      el('reviewQuiz').hidden = true;
      el('reviewResult').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });

      el('resultScore').textContent = d.score;
      const circumference = 2 * Math.PI * 62;
      const ring = el('ringValue');
      ring.setAttribute('stroke-dasharray', String(circumference));
      ring.setAttribute('stroke-dashoffset', String(circumference * (1 - d.score / 100)));
      ring.setAttribute('stroke', d.score >= 75 ? '#10B981' : '#EF4444');
      el('resultTitle').textContent = d.remaining_weak_count > 0 ? 'Terus berlatih!' : 'Kana lemah sudah tuntas';
      el('resultNote').textContent = d.remaining_weak_count > 0
        ? d.remaining_weak_count + ' kana masih perlu diulang.'
        : 'Semua kana di sesi ini sudah ≥ 75% akurasi.';
      el('correctCount').textContent = d.correct_count;
      el('wrongCount').textContent = d.total_questions - d.correct_count;
    } catch (e) {
      showToast(e.message || 'Gagal menyimpan hasil latihan.');
    }
  }

  el('startBtn').addEventListener('click', startSession);
  el('againBtn').addEventListener('click', () => { load(); });
  el('toListBtn').addEventListener('click', () => { load(); });

  (async function init() {
    try { await NipponAuth.requireAuth(); } catch { return; }
    load();
  })();
})();
