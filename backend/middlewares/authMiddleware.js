const jwt = require('jsonwebtoken');
const { env } = require('../config/connect');
const userModel = require('../models/userModel');

/** Ambil user dari cookie JWT (HttpOnly) — samakan pola dengan route /api/auth/me. */
async function authMiddleware(req, res, next) {
  try {
    const token = req.cookies && req.cookies.nippon_token;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Silakan masuk terlebih dahulu.' });
    }
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await userModel.findById(payload.userId);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Sesi tidak valid. Silakan masuk kembali.' });
    }
    req.user = user;
    next();
  } catch (e) {
    return res.status(401).json({ success: false, message: 'Sesi berakhir. Silakan masuk kembali.' });
  }
}

module.exports = authMiddleware;
