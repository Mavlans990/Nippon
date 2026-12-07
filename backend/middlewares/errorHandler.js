function errorHandler(err, req, res, next) {
  console.error('[Nippon] Error:', err.message);
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    message: status === 500 ? 'Terjadi kesalahan pada server. Coba lagi nanti.' : err.message,
  });
}

function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Halaman tidak ditemukan.' });
}

module.exports = { errorHandler, notFound };
