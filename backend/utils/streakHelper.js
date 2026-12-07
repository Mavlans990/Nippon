/**
 * Helper streak harian — zona Asia/Jakarta (PRD §4.2).
 */
const db = require('../config/connect');

function todayJakarta() {
  return db.todayJakarta();
}

function streakInfo(user) {
  const today = todayJakarta();
  const last = user.last_activity_date
    ? new Date(user.last_activity_date).toISOString().slice(0, 10)
    : null;
  return {
    current: user.current_streak || 0,
    longest: user.longest_streak || 0,
    active_today: last === today,
  };
}

module.exports = { todayJakarta, streakInfo };
