const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const { env } = require('./connect');
const userModel = require('../models/userModel');

function initPassport() {
  if (!env.googleConfigured) {
    console.log('[Nippon] Google OAuth belum dikonfigurasi — mode demo aktif.');
    return;
  }
  passport.use(new GoogleStrategy(
    {
      clientID: env.google.clientId,
      clientSecret: env.google.clientSecret,
      callbackURL: env.google.callbackUrl,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const user = await userModel.findOrCreate({
          googleId: profile.id,
          nama: profile.displayName || 'Pengguna Nippon',
          email: profile.emails && profile.emails[0] ? profile.emails[0].value : '',
          avatarUrl: profile.photos && profile.photos[0] ? profile.photos[0].value : null,
        });
        return done(null, user);
      } catch (e) {
        return done(e, null);
      }
    }
  ));
  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id, done) => {
    try {
      done(null, (await userModel.findById(id)) || false);
    } catch (e) {
      done(e, null);
    }
  });
  console.log('[Nippon] Google OAuth aktif.');
}

module.exports = { initPassport };
