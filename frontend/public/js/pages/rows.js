/* Pilih Baris — daftar baris per huruf */
(async function initRows() {
  try { await NipponAuth.requireAuth(); } catch { return; }

  const params = new URLSearchParams(window.location.search);
  let script = params.get('script') === 'katakana' ? 'katakana' : 'hiragana';

  const area = document.getElementById('rowsArea');
  const title = document.getElementById('pageTitle');
  const tabs = Array.from(document.querySelectorAll('.tabs button'));

  const GROUP_LABEL = { dasar: 'Dasar', dakuten: 'Dakuten', yoon: 'Yoon' };

  function setActiveTab() {
    tabs.forEach((t) => t.classList.toggle('active', t.getAttribute('data-script') === script));
    title.textContent = 'Pilih Baris — ' + (script === 'hiragana' ? 'Hiragana' : 'Katakana');
  }

  function card(row) {
    const locked = row.status === 'terkunci';
    const cls = locked ? 'terkunci' : row.status === 'selesai' ? 'selesai' : 'berjalan';
    const pill = locked
      ? '<span class="pill">🔒 Terkunci</span>'
      : row.status === 'selesai'
        ? '<span class="pill green">✓ Selesai</span>'
        : '<span class="pill blue">▶ Belajar</span>';
    const footLeft = locked
      ? '<span>Terkunci</span>'
      : row.status === 'selesai'
        ? '<span class="score-ok">Skor terbaik: ' + row.nilai_terbaik + '</span>'
        : (row.percobaan > 0 ? '<span style="color:#9db0ff">Nilai terakhir belum lulus</span>' : '<span style="color:#e5e5e5">Siap dipelajari</span>');
    return (
      '<button class="card row-card ' + cls + '" data-lesson="' + row.lesson_id + '" ' + (locked ? 'disabled' : '') + '>' +
        '<h4><span>Baris ' + escapeHtml(row.baris) + '</span>' + pill + '</h4>' +
        '<div class="row-kana kana-font">' + escapeHtml(row.kana_string) + '</div>' +
        '<div class="row-foot"><span>' + footLeft + '</span><span>' + escapeHtml(row.romaji_string) + '</span></div>' +
      '</button>'
    );
  }

  async function load() {
    setActiveTab();
    area.innerHTML = '<p class="muted small">Memuat baris…</p>';
    let rows;
    try {
      const res = await apiGet('/api/scripts/' + script + '/rows');
      rows = res.data.rows;
    } catch (e) {
      area.innerHTML = '<p class="muted small">' + escapeHtml(e.message) + '</p>';
      return;
    }

    const groups = [['dasar', 'Dasar'], ['dakuten', 'Dakuten'], ['yoon', 'Yoon']];
    area.innerHTML = groups.map(([key, label]) => {
      const list = rows.filter((r) => r.kelompok === key);
      if (!list.length) return '';
      return (
        '<h2 class="section-title">' + label + '</h2>' +
        '<div class="rows-grid">' + list.map(card).join('') + '</div>'
      );
    }).join('');

    area.querySelectorAll('[data-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-lesson');
        window.location.href = '/lesson/' + id;
      });
    });
  }

  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      const next = t.getAttribute('data-script');
      if (next === script) return;
      script = next;
      const url = new URL(window.location.href);
      url.searchParams.set('script', script);
      window.history.replaceState({}, '', url);
      load();
    });
  });

  load();
})();
