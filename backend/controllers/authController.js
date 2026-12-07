const jwt = require('jsonwebtoken');
const passport = require('passport');
const { env } = require('../config/connect');
const userModel = require('../models/userModel');
const progressModel = require('../models/progressModel');
const lessonModel = require('../models/lessonModel');
const { streakInfo } = require('../utils/streakHelper');
const { dashboardStats } = require('../utils/statsHelper');

function issueCookie(res, user) {
  const token = jwt.sign({ userId: user.id, email: user.email }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
  res.cookie('nippon_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false, // true bila produksi memakai HTTPS
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function publicUser(user) {
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    avatar_url: user.avatar_url,
    current_streak: user.current_streak || 0,
    longest_streak: user.longest_streak || 0,
    dibuat_pada: user.dibuat_pada,
  };
}

const authController = {
  config(req, res) {
    res.json({ success: true, data: { google_configured: env.googleConfigured } });
  },

  google(req, res, next) {
    if (!env.googleConfigured) {
      return res.status(503).json({ success: false, message: 'Login Google belum dikonfigurasi. Gunakan mode demo.' });
    }
    passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
  },

  googleCallback(req, res, next) {
    if (!env.googleConfigured) {
      return res.redirect(env.frontendUrl + '/?error=oauth_belum_dikonfigurasi');
    }
    passport.authenticate('google', { session: false }, (err, user) => {
      if (err || !user) return res.redirect(env.frontendUrl + '/?error=login_gagal');
      issueCookie(res, user);
      return res.redirect(env.frontendUrl + '/dashboard');
    })(req, res, next);
  },

  async demo(req, res) {
    try {
      const user = await userModel.findOrCreate({
        googleId: 'demo-maulana',
        nama: 'Maulana',
        email: 'maulana@example.com',
        avatarUrl: null,
      });
      issueCookie(res, user);
      res.json({ success: true, message: 'Berhasil masuk (mode demo).', data: publicUser(user) });
    } catch (e) {
      res.status(500).json({ success: false, message: 'Gagal masuk mode demo.' });
    }
  },

  logout(req, res) {
    res.clearCookie('nippon_token', { path: '/' });
    res.json({ success: true, message: 'Berhasil keluar.' });
  },

  async me(req, res) {
    const userId = req.user.id;
    const lessons = await lessonModel.getAll();
    const progressMap = await progressModel.getAllByUser(userId);
    const mastery = await progressModel.getMasteryByUser(userId);
    const stats = dashboardStats({ lessons, progressMap, mastery });

    res.json({
      success: true,
      data: {
        ...publicUser(req.user),
        streak: streakInfo(req.user),
        stats: {
          hiragana_completed: stats.hiragana_completed,
          katakana_completed: stats.katakana_completed,
          total_answered: stats.total_answered,
          accuracy: stats.accuracy,
          avg_score: stats.avg_score,
        },
      },
    });
  },
};

module.exports = authController;
