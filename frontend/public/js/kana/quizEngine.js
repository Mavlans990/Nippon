/* Nippon — Mesin kuis 3 mode: Pilihan Ganda, Suara (ja-JP), Tulis (self-assessment) */

const QUIZ_MODE_LABEL = { pilihan_ganda: 'Pilihan Ganda', voice: 'Suara', tulis: 'Tulis' };

class QuizEngine {
  constructor(mount, questions, opts = {}) {
    this.mount = mount;
    this.questions = questions || [];
    this.title = opts.title || 'Kuis';
    this.pool = opts.pool || this.questions.map((q) => ({ karakter: q.karakter, romaji: q.romaji }));
    this.onFinish = opts.onFinish || (() => {});
    this.onAnswered = opts.onAnswered || (() => {});
    this.answers = [];
    this.index = 0;
    this.answered = false;
    this.attempts = 0;
    this.mode = 'pilihan_ganda';
    this.startedAt = Date.now();
    this.recognition = null;
    this.canvas = null;
    this._mount();
    this._renderQuestion();
  }

  /* ---------- Kerangka ---------- */
  _mount() {
    this.mount.innerHTML =
      '<div class="quiz-head"><span id="quizTitle"></span><span class="qcount" id="quizCount"></span></div>' +
      '<div class="progress"><div id="quizBar" style="width:0%"></div></div>' +
      '<div id="quizBody"></div>' +
      '<div class="quiz-foot">' +
        '<div class="flex center gap8"><span class="small muted">Mode soal:</span><div class="mode-tabs" id="modeTabs"></div></div>' +
        '<div class="flex gap8">' +
          '<button class="btn btn-outline-purple" id="voiceHintBtn" style="min-height:42px;font-size:14px">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2" width="6" height="11" rx="3"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v4"/></svg>' +
            '<span id="voiceHintLabel">Ucapkan Kana</span>' +
          '</button>' +
          '<button class="btn btn-primary" id="nextQBtn" style="min-height:42px;font-size:14px" disabled>Lanjut →</button>' +
        '</div>' +
      '</div>';
    this.body = this.mount.querySelector('#quizBody');
    this.nextBtn = this.mount.querySelector('#nextQBtn');
    this.nextBtn.addEventListener('click', () => this._next());
    this.mount.querySelector('#voiceHintBtn').addEventListener('click', () => this._footerVoiceAction());
    this.mount.querySelector('#quizTitle').textContent = this.title;
  }

  _updateHead() {
    const total = this.questions.length;
    this.mount.querySelector('#quizCount').textContent = 'Soal ' + Math.min(this.index + 1, total) + ' dari ' + total;
    this.mount.querySelector('#quizBar').style.width = ((this.index) / total * 100) + '%';
    const tabs = Object.keys(QUIZ_MODE_LABEL).map((m) =>
      '<button type="button" class="' + (m === this.mode ? 'active' : '') + '">' + QUIZ_MODE_LABEL[m] + '</button>'
    ).join('');
    this.mount.querySelector('#modeTabs').innerHTML = tabs;
  }

  _setFooterMode() {
    const isVoice = this.mode === 'voice';
    const label = this.mount.querySelector('#voiceHintLabel');
    label.textContent = isVoice ? 'Ucapkan Kana' : 'Dengarkan';
    this.mount.querySelector('#voiceHintBtn').classList.toggle('btn-outline-purple', isVoice);
    this.mount.querySelector('#voiceHintBtn').classList.toggle('btn-ghost', !isVoice);
  }

  /* ---------- Soal ---------- */
  _renderQuestion() {
    const q = this.questions[this.index];
    if (!q) return this._finish();
    this.answered = false;
    this.attempts = 0;
    this.mode = q.mode_soal;
    this.startedAt = Date.now();
    this.nextBtn.disabled = true;
    this.nextBtn.textContent = this.index === this.questions.length - 1 ? 'Lihat Hasil →' : 'Lanjut →';
    this._updateHead();
    this._setFooterMode();

    if (this.mode === 'voice') this._renderVoice(q);
    else if (this.mode === 'tulis') this._renderWriting(q);
    else this._renderChoice(q, 'Apa bunyi kana ini?');
  }

  _renderChoice(q, question, opts = {}) {
    const options = opts.options || q.options || [];
    this.body.innerHTML =
      '<section class="card quiz-card">' +
        '<div class="quiz-kana kana-font">' + escapeHtml(q.karakter) + '</div>' +
        '<div class="quiz-q">' + escapeHtml(question) + '</div>' +
        (opts.note ? '<p class="small muted mt8" style="margin-bottom:0">' + escapeHtml(opts.note) + '</p>' : '') +
      '</section>' +
      '<div class="options" id="optionList">' +
        options.map((o, i) =>
          '<button class="opt" data-i="' + i + '"><span>' + escapeHtml(o.romaji) + '</span><span class="tag"></span></button>'
        ).join('') +
      '</div>';

    const list = this.body.querySelector('#optionList');
    list.querySelectorAll('.opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.answered) return;
        const opts2 = options[Number(btn.getAttribute('data-i'))];
        const benar = opts2.romaji === q.romaji;
        // tandai semua
        list.querySelectorAll('.opt').forEach((b) => {
          b.disabled = true;
          const o = options[Number(b.getAttribute('data-i'))];
          const tag = b.querySelector('.tag');
          if (o.romaji === q.romaji) { b.classList.add('correct'); tag.textContent = '✓ Benar'; tag.className = 'pill green'; }
        });
        if (!benar) {
          btn.classList.add('wrong');
          const tag = btn.querySelector('.tag');
          tag.textContent = '✕ Salah';
          tag.className = 'pill red';
        }
        this._record(benar, q.mode_soal);
      });
    });
  }

  _renderVoice(q) {
    if (!NipponSpeech.recognitionSupported()) {
      // Fallback otomatis ke pilihan ganda (PRD §4.7)
      const others = this.pool.filter((k) => k.romaji !== q.romaji);
      const uniq = [];
      const seen = new Set([q.romaji]);
      others.forEach((k) => { if (!seen.has(k.romaji)) { seen.add(k.romaji); uniq.push(k); } });
      const fallback = ['a', 'i', 'u', 'e', 'o', 'ka', 'ki', 'ku', 'ke', 'ko', 'sa', 'shi', 'su', 'ta', 'na']
        .filter((r) => !seen.has(r)).slice(0, 3).map((r) => ({ romaji: r, karakter: '' }));
      const options = [q, ...uniq, ...fallback].slice(0, 4);
      const shuffled = options.sort(() => Math.random() - 0.5);
      showToast('Browser Anda tidak mendukung fitur pengenalan suara. Soal dialihkan ke pilihan ganda.');
      this._renderChoice(q, 'Apa bunyi kana ini?', {
        options: shuffled,
        note: 'Soal suara dialihkan ke pilihan ganda.',
      });
      return;
    }
    this.body.innerHTML =
      '<section class="card quiz-card">' +
        '<div class="quiz-kana kana-font">' + escapeHtml(q.karakter) + '</div>' +
        '<div class="quiz-q">Ucapkan kana ini</div>' +
        '<div class="voice-box">' +
          '<button class="mic-btn" id="micBtn" aria-label="Ucapkan kana">🎤</button>' +
          '<p class="small muted" id="voiceStatus" style="margin:0">Tekan mikrofon lalu ucapkan bunyi kana.</p>' +
          '<p class="small" id="voiceTries" style="margin:6px 0 0;color:#c4b5fd">Percobaan 0 dari 3</p>' +
          '<button class="btn btn-ghost mt12" id="voiceFallback" style="font-size:13px">Jawab lewat pilihan ganda</button>' +
        '</div>' +
      '</section>';

    const mic = this.body.querySelector('#micBtn');
    const status = this.body.querySelector('#voiceStatus');
    const tries = this.body.querySelector('#voiceTries');
    const fallbackBtn = this.body.querySelector('#voiceFallback');

    const failAttempt = (msg) => {
      this.attempts += 1;
      tries.textContent = 'Percobaan ' + Math.min(this.attempts, 3) + ' dari 3';
      status.textContent = msg;
      mic.classList.remove('listening');
      if (this.attempts >= 3) {
        status.textContent = 'Belum dikenali setelah 3 kali — soal ditandai salah.';
        mic.disabled = true;
        fallbackBtn.disabled = true;
        this._record(false, 'voice');
      }
    };

    mic.addEventListener('click', () => {
      if (this.answered) return;
      this.recognition = NipponSpeech.createRecognition();
      if (!this.recognition) return;
      mic.classList.add('listening');
      status.textContent = 'Mendengarkan…';
      let gotResult = false;
      this.recognition.onresult = (ev) => {
        gotResult = true;
        mic.classList.remove('listening');
        const transcripts = Array.from(ev.results[0]).map((r) => r.transcript);
        if (NipponSpeech.matches(transcripts, q)) {
          status.textContent = 'Cocok! Jawaban benar.';
          status.style.color = '#6ee7b7';
          mic.disabled = true;
          fallbackBtn.disabled = true;
          this._record(true, 'voice');
        } else {
          status.style.color = '';
          failAttempt('Terdengar "' + (transcripts[0] || '—') + '". Coba lagi ya.');
        }
      };
      this.recognition.onerror = () => {
        mic.classList.remove('listening');
        if (!gotResult && !this.answered) failAttempt('Suara belum terdengar. Coba lagi.');
      };
      this.recognition.onend = () => { mic.classList.remove('listening'); };
      try { this.recognition.start(); } catch { failAttempt('Mikrofon tidak dapat dimulai. Coba lagi.'); }
    });

    fallbackBtn.addEventListener('click', () => {
      if (this.answered) return;
      const others = this.pool.filter((k) => k.romaji !== q.romaji);
      const uniq = [];
      const seen = new Set([q.romaji]);
      others.forEach((k) => { if (!seen.has(k.romaji)) { seen.add(k.romaji); uniq.push(k); } });
      const options = [q, ...uniq].slice(0, 4);
      while (options.length < 4) options.push({ romaji: ['a', 'ka', 'sa', 'ta'][options.length] || 'na', karakter: '' });
      this._renderChoice(q, 'Apa bunyi kana ini?', { options: options.sort(() => Math.random() - 0.5) });
    });
  }

  _renderWriting(q) {
    this.body.innerHTML =
      '<section class="card quiz-card" style="padding:24px 20px">' +
        '<div class="quiz-q" style="margin:0">Tuliskan kana untuk: <span style="color:#9db0ff">' + escapeHtml(q.romaji) + '</span></div>' +
      '</section>' +
      '<div class="canvas-wrap"><canvas id="quizCanvas" width="300" height="300" style="width:300px;height:300px"></canvas></div>' +
      '<div class="canvas-tools">' +
        '<button class="btn btn-ghost" id="qClear" style="font-size:14px">Hapus</button>' +
        '<button class="btn btn-primary" id="qDone" style="font-size:14px">Selesai Menulis</button>' +
      '</div>' +
      '<div id="selfAssess"></div>';

    const canvasEl = this.body.querySelector('#quizCanvas');
    this.canvas = new WritingCanvas(canvasEl, { size: 300 });
    this.body.querySelector('#qClear').addEventListener('click', () => this.canvas.clear());

    this.body.querySelector('#qDone').addEventListener('click', () => {
      if (this.canvas.isEmpty()) { showToast('Tulis dulu kana-nya di canvas.'); return; }
      const img = this.canvas.snapshot();
      const area = this.body.querySelector('#selfAssess');
      area.innerHTML =
        '<section class="card card-pad mt16">' +
          '<div class="compare-grid">' +
            '<div class="compare-cell"><div class="cap">Tulisanmu</div><img src="' + img + '" alt="Tulisanmu" style="width:110px;height:110px;border-radius:12px;display:block;margin:0 auto"></div>' +
            '<div class="compare-cell"><div class="cap">Contoh Kana Benar</div><div class="compare-box light kana-font">' + escapeHtml(q.karakter) + '</div></div>' +
          '</div>' +
          '<p class="small muted" style="text-align:center;margin:14px 0 10px">Bandingkan tulisanmu dengan contoh. Apakah sudah mirip?</p>' +
          '<div class="flex gap12">' +
            '<button class="btn btn-primary" id="selfOk" style="flex:1">Mirip</button>' +
            '<button class="btn btn-ghost" id="selfBad" style="flex:1">Belum Mirip</button>' +
          '</div>' +
        '</section>';
      area.querySelector('#selfOk').addEventListener('click', () => this._selfAssess(true, area));
      area.querySelector('#selfBad').addEventListener('click', () => this._selfAssess(false, area));
      area.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  _selfAssess(benar, area) {
    if (this.answered) return;
    area.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    this._record(benar, 'tulis');
  }

  /* ---------- Aksi footer ---------- */
  _footerVoiceAction() {
    const q = this.questions[this.index];
    if (!q) return;
    if (this.mode === 'voice' && !this.answered) {
      const mic = this.body.querySelector('#micBtn');
      if (mic && !mic.disabled) mic.click();
      else showToast('Soal ini sudah dijawab.');
      return;
    }
    // Dengarkan pelafalan kana
    NipponSpeech.speak(q.karakter || q.target_karakter || '');
  }

  _record(benar, mode) {
    if (this.answered) return;
    this.answered = true;
    const q = this.questions[this.index];
    this.answers.push({
      kana_id: q.kana_id,
      mode_soal: mode,
      benar: !!benar,
      waktu_jawab_ms: Math.max(0, Date.now() - this.startedAt),
    });
    this.nextBtn.disabled = false;
    this.onAnswered(q, benar);
  }

  _next() {
    if (!this.answered) return;
    this.index += 1;
    if (this.index >= this.questions.length) return this._finish();
    this._renderQuestion();
  }

  _finish() {
    this.mount.querySelector('#quizBar').style.width = '100%';
    this.onFinish(this.answers);
  }
}
