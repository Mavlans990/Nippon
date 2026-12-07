/* Profil pengguna */
(async function initProfile() {
  let me;
  try { me = await NipponAuth.requireAuth(); } catch { return; }

  const setText = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };

  setText('userName', me.nama || 'Pengguna Nippon');
  setText('userEmail', me.email || '');

  if (me.avatar_url) {
    document.getElementById('avatar').innerHTML =
      '<img src="' + escapeHtml(me.avatar_url) + '" alt="Foto profil ' + escapeHtml(me.nama || '') + '">';
  }

  if (me.dibuat_pada) {
    const d = new Date(me.dibuat_pada);
    const bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    setText('joinedText', 'Bergabung sejak ' + bulan[d.getMonth()] + ' ' + d.getFullYear());
  } else {
    setText('joinedText', 'Bergabung sejak awal');
  }

  const s = me.stats || {};
  setText('rowsDone', (s.hiragana_completed || 0) + ' Hiragana • ' + (s.katakana_completed || 0) + ' Katakana');
  setText('totalAnswered', String(s.total_answered || 0));
  setText('accuracy', (s.accuracy || 0) + '%');
  setText('longestStreak', (me.streak ? me.streak.longest : me.longest_streak || 0) + ' hari');
})();
