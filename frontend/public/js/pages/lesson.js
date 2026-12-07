/* Halaman pelajaran: Pahami Kana → Latihan Tulis → Kuis → Hasil */
(function () {
  // ID pelajaran dikirim server EJS lewat route /lesson/:id
  const lessonId = Number(window.NIPPON_LESSON_ID || 0);

  const el = (id) => document.getElementById(id);
  const stages = {
    belajar: el('stageBelajar'),
    tulis: el('stageTulis'),
    kuis: el('stageKuis'),
    hasil: el('stageHasil'),
  };

  let lesson = null;
  let kanaList = [];
  let questions = [];
  let learnIdx = 0;
  let writeIdx = 0;
  let writing = null;
  let quiz = null;

  const scriptLabel = (s) => (s === 'katakana' ? 'Katakana' : 'Hiragana');

  function show(stage) {
    Object.keys(stages).forEach((k) => { stages[k].hidden = k !== stage; });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setBack(mode) {
    const backBtn = el('backBtnLink');
    if (!backBtn) return;
    if (mode === 'quiz') {
      backBtn.innerHTML = '<span>✕</span> <span>Keluar</span>';
      backBtn.onclick = (e) => {
        e.preventDefault();
        if (window.confirm('Keluar dari kuis? Jawaban kuis ini tidak akan dinilai.')) {
          window.location.href = '/rows?script=' + lesson.script;
        }
      };
    } else {
      backBtn.innerHTML = '<span>←</span> <span>Kembali</span>';
      backBtn.onclick = null;
      backBtn.setAttribute('href', '/rows?script=' + (lesson ? lesson.script : 'hiragana'));
    }
  }

  /* ---------- Tahap 1 ---------- */
  function renderLearn() {
    const k = kanaList[learnIdx];
    el('learnCrumb').textContent =
      scriptLabel(lesson.script) + ' • Baris ' + lesson.baris + ' • Kana ' + (learnIdx + 1) + ' dari ' + kanaList.length;
    el('learnDots').innerHTML = kanaList.map((_, i) =>
      '<span class="' + (i === learnIdx ? 'on' : '') + '"></span>'
    ).join('');
    el('learnKana').textContent = k.karakter;
    el('learnRomaji').textContent = k.romaji;
    const steps = k.data_goresan || [];
    el('strokeCount').textContent = steps.length + ' langkah';
    renderStrokeSteps(el('strokeSteps'), steps, { karakter: k.karakter });

    el('prevKana').disabled = learnIdx === 0;
    el('nextKana').disabled = learnIdx >= kanaList.length - 1;
  }

  function bindLearn() {
    el('prevKana').addEventListener('click', () => { if (learnIdx > 0) { learnIdx -= 1; renderLearn(); } });
    el('nextKana').addEventListener('click', () => { if (learnIdx < kanaList.length - 1) { learnIdx += 1; renderLearn(); } });
    el('listenBtn').addEventListener('click', () => {
      const k = kanaList[learnIdx];
      NipponSpeech.speak(k.audio_teks || k.karakter, 1);
    });
    el('listenSlowBtn').addEventListener('click', () => {
      const k = kanaList[learnIdx];
      NipponSpeech.speak(k.audio_teks || k.karakter, 0.7);
    });
    el('toWriting').addEventListener('click', () => {
      writeIdx = 0;
      show('tulis');
      initWritingStage();
    });
  }

  /* ---------- Tahap 2 ---------- */
  function renderWrite() {
    const k = kanaList[writeIdx];
    el('writeCrumb').textContent =
      'Latihan Tulis • ' + scriptLabel(lesson.script) + ' Baris ' + lesson.baris + ' • Kana ' + k.karakter + ' (' + k.romaji + ')';
    el('exampleKana').textContent = k.karakter;
    el('comparePill').hidden = true;
    el('yourWriting').innerHTML = '<span class="small muted">Belum ada tulisan</span>';
    el('nextWriteBtn').textContent = writeIdx < kanaList.length - 1
      ? 'Lanjut ke Kana Berikutnya →'
      : 'Lanjut ke Kuis →';
    if (writing) writing.clear();
  }

  function initWritingStage() {
    if (!writing) {
      const cv = el('writeCanvas');
      writing = new WritingCanvas(cv, { size: 340 });
      el('clearBtn').addEventListener('click', () => writing.clear());
      el('undoBtn').addEventListener('click', () => {
        writing.strokes.pop();
        writing._paintBackground();
      });
      el('checkBtn').addEventListener('click', () => {
        if (writing.isEmpty()) { showToast('Tulis dulu kana-nya di canvas.'); return; }
        const img = writing.snapshot();
        el('yourWriting').innerHTML =
          '<img src="' + img + '" alt="Tulisanmu" style="width:110px;height:110px;border-radius:12px;display:block;margin:0 auto">';
        el('comparePill').hidden = false;
        el('comparePill').textContent = 'Perbandingan siap';
      });
      el('nextWriteBtn').addEventListener('click', () => {
        if (writeIdx < kanaList.length - 1) {
          writeIdx += 1;
          renderWrite();
        } else {
          startQuiz();
        }
      });
    }
    renderWrite();
  }

  /* ---------- Tahap 3 ---------- */
  function startQuiz() {
    setBack('quiz');
    show('kuis');
    el('quizMount').innerHTML = '';
    quiz = new QuizEngine(el('quizMount'), questions, {
      title: 'Kuis • ' + scriptLabel(lesson.script) + ' Baris ' + lesson.baris,
      pool: kanaList,
      onFinish: (answers) => submitQuiz(answers),
    });
  }

  async function submitQuiz(answers) {
    try {
      const res = await apiPost('/api/lessons/' + lesson.id + '/submit', { answers });
      renderResult(res.data);
    } catch (e) {
      showToast(e.message || 'Gagal menyimpan hasil kuis.');
    }
  }

  /* ---------- Tahap 4 ---------- */
  function renderResult(data) {
    setBack('hasil');
    show('hasil');

    const score = data.score;
    el('resultScore').textContent = score;
    const ring = el('ringValue');
    const circumference = 2 * Math.PI * 62;
    ring.setAttribute('stroke-dasharray', String(circumference));
    ring.setAttribute('stroke-dashoffset', String(circumference * (1 - score / 100)));
    ring.setAttribute('stroke', data.passed ? '#10B981' : '#EF4444');

    el('resultTitle').textContent = data.passed ? 'Lulus!' : 'Belum Lulus';
    el('resultTitle').style.color = data.passed ? '#fff' : '#fca5a5';

    const unlockPill = el('unlockPill');
    if (data.passed && data.unlocked_next_lessons && data.unlocked_next_lessons.length) {
      unlockPill.hidden = false;
      unlockPill.className = 'pill green';
      unlockPill.textContent = '🔓 Baris Berikutnya Terbuka';
    } else if (data.passed) {
      unlockPill.hidden = false;
      unlockPill.className = 'pill green';
      unlockPill.textContent = '✓ Pelajaran Selesai';
    } else {
      unlockPill.hidden = true;
    }

    el('correctCount').textContent = data.correct_count;
    el('wrongCount').textContent = data.total_questions - data.correct_count;

    const wrong = data.wrong_kana || [];
    el('weakCountLabel').textContent = wrong.length + ' huruf';
    el('weakList').innerHTML = wrong.length
      ? wrong.map((k) =>
          '<div class="weak-cell">' +
            '<span class="wk kana-font">' + escapeHtml(k.karakter) + '</span>' +
            '<span class="wr">(' + escapeHtml(k.romaji) + ')</span>' +
            '<span class="pill red" style="margin-left:auto">Perlu latihan</span>' +
          '</div>'
        ).join('')
      : '<p class="small muted" style="margin:0">Tidak ada kana yang perlu diulang. Kerja bagus!</p>';

    const nextRowBtn = el('nextRowBtn');
    const firstNext = (data.unlocked_next_lessons || [])[0];
    if (firstNext) {
      nextRowBtn.hidden = false;
      nextRowBtn.textContent = 'Lanjut ke Baris Berikutnya →';
      nextRowBtn.onclick = () => { window.location.href = '/lesson/' + firstNext.lesson_id; };
    } else if (data.passed) {
      nextRowBtn.hidden = false;
      nextRowBtn.textContent = 'Kembali ke Daftar Pelajaran →';
      nextRowBtn.onclick = () => { window.location.href = '/rows?script=' + lesson.script; };
    } else {
      nextRowBtn.hidden = true;
    }

    el('retryBtn').onclick = () => { window.location.reload(); };
    el('backToListBtn').onclick = () => { window.location.href = '/rows?script=' + lesson.script; };
  }

  /* ---------- Boot ---------- */
  async function init() {
    try { await NipponAuth.requireAuth(); } catch { return; }
    if (!lessonId) {
      window.location.replace('/scripts');
      return;
    }
    let data;
    try {
      const res = await apiGet('/api/lessons/' + lessonId);
      data = res.data;
    } catch (e) {
      showToast(e.message || 'Pelajaran tidak dapat dibuka.');
      setTimeout(() => { window.location.href = '/scripts'; }, 1600);
      return;
    }
    lesson = data.lesson;
    kanaList = data.kana || [];
    questions = data.questions || [];
    if (!kanaList.length) {
      showToast('Data kana untuk pelajaran ini kosong.');
      return;
    }
    document.title = 'Belajar ' + scriptLabel(lesson.script) + ' Baris ' + lesson.baris + ' — Nippon';
    setBack('belajar');
    bindLearn();
    renderLearn();
    show('belajar');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
