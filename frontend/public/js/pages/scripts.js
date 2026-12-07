/* Pilih Huruf — Hiragana / Katakana */
(async function initScripts() {
  try { await NipponAuth.requireAuth(); } catch { return; }

  const grid = document.getElementById('scriptGrid');
  let data;
  try {
    const res = await apiGet('/api/scripts');
    data = res.data;
  } catch (e) {
    grid.innerHTML = '<div class="card row-card"><p class="muted small">' + escapeHtml(e.message) + '</p></div>';
    return;
  }

  const preview = { hiragana: 'あ', katakana: 'ア' };
  const desc = { hiragana: 'Huruf dasar vokal & konsonan', katakana: 'Huruf kata serapan' };

  grid.innerHTML = data.scripts.map((s) => {
    const locked = !s.unlocked;
    return (
      '<div class="card row-card ' + (locked ? 'terkunci' : (s.percentage >= 100 ? 'selesai' : 'berjalan')) + '" data-script="' + s.script + '">' +
        '<h4>' + (s.script === 'hiragana' ? 'Hiragana' : 'Katakana') +
          '<span class="pill ' + (locked ? '' : 'green') + '">' + (locked ? '🔒 Terkunci' : (s.percentage >= 100 ? '✓ Selesai' : 'Terbuka')) + '</span>' +
        '</h4>' +
        '<div class="row-kana kana-font" style="font-size:64px;padding:26px 10px">' + preview[s.script] + '</div>' +
        '<div class="rowline" style="display:flex;justify-content:space-between" >' +
          '<span class="small muted">' + desc[s.script] + '</span>' +
          '<span class="small" style="font-weight:700">' + s.completed_rows + '/' + s.total_rows + ' baris</span>' +
        '</div>' +
        '<div class="progress mt12"><div style="width:' + s.percentage + '%"></div></div>' +
        '<p class="small muted" style="margin:10px 0 0">' +
          (locked ? 'Selesaikan Hiragana Baris A untuk membuka' : s.total_kana + ' kana • ' + s.percentage + '% dikuasai') +
        '</p>' +
      '</div>'
    );
  }).join('');

  grid.querySelectorAll('[data-script]').forEach((card) => {
    card.addEventListener('click', () => {
      const script = card.getAttribute('data-script');
      if (script === 'katakana') {
        const kata = data.scripts.find((s) => s.script === 'katakana');
        if (kata && !kata.unlocked) {
          showToast('Katakana masih terkunci. Selesaikan Hiragana Baris A dulu.');
          return;
        }
      }
      window.location.href = '/rows?script=' + script;
    });
  });
})();
