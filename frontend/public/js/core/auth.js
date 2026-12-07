/* Nippon — Auth (cek sesi JWT HttpOnly, guard halaman, logout) */

const NipponAuth = {
  _me: null,

  async loadMe(force = false) {
    if (this._me && !force) return this._me;
    try {
      const res = await apiGet('/api/auth/me');
      this._me = res.data;
      return this._me;
    } catch (e) {
      this._me = null;
      return null;
    }
  },

  async requireAuth() {
    const me = await this.loadMe(true);
    if (!me) {
      window.location.replace('/');
      throw new Error('unauthenticated');
    }
    return me;
  },

  async logout() {
    try { await apiPost('/api/auth/logout'); } catch { /* diabaikan */ }
    this._me = null;
    window.location.replace('/');
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-logout]');
  if (el) { e.preventDefault(); NipponAuth.logout(); }
});
