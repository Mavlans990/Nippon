/* Landing & Login */
(async function initLanding() {
  const loginBtn = document.getElementById('loginBtn');
  const demoBtn = document.getElementById('demoBtn');

  // Sudah masuk? langsung ke dashboard
  const me = await NipponAuth.loadMe();
  if (me) { window.location.replace('/dashboard'); return; }

  let googleConfigured = false;
  try {
    const cfg = await apiGet('/api/auth/config');
    googleConfigured = !!cfg.data.google_configured;
  } catch { googleConfigured = false; }

  if (!googleConfigured) {
    // OAuth belum dikonfigurasi: tampilkan tombol mode demo
    demoBtn.classList.remove('hidden');
  }

  loginBtn.addEventListener('click', () => {
    if (googleConfigured) {
      window.location.href = '/api/auth/google';
    } else {
      showToast('Login Google belum aktif di server ini. Gunakan mode demo di bawah.');
    }
  });

  demoBtn.addEventListener('click', async () => {
    loginBtn.disabled = true;
    demoBtn.disabled = true;
    try {
      await apiPost('/api/auth/demo');
      window.location.href = '/dashboard';
    } catch (e) {
      loginBtn.disabled = false;
      demoBtn.disabled = false;
      showToast(e.message || 'Gagal masuk. Coba lagi.');
    }
  });

  // Pesan error dari callback OAuth
  const params = new URLSearchParams(window.location.search);
  if (params.get('error')) {
    showToast('Login belum berhasil. Silakan coba lagi.');
    window.history.replaceState({}, '', '/');
  }
})();
