const db = require('../config/connect');

/* ------------------------- users ------------------------- */
async function findOrCreate({ googleId, nama, email, avatarUrl }) {
  const ada = await db.query('SELECT * FROM users WHERE google_id = ?', [googleId]);
  if (ada.length) return ada[0];

  // Email unik: pakai akun lama bila email sama (mis. login Google lalu mode demo).
  const byEmail = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  if (byEmail.length) {
    await db.query('UPDATE users SET google_id = ? WHERE id = ?', [googleId, byEmail[0].id]);
    return findById(byEmail[0].id);
  }

  const hasil = await db.query(
    'INSERT INTO users (google_id, nama, email, avatar_url) VALUES (?, ?, ?, ?)',
    [googleId, nama, email, avatarUrl || null]
  );
  return findById(hasil.insertId);
}

async function findById(id) {
  const rows = await db.query('SELECT * FROM users WHERE id = ?', [id]);
  return rows[0] || null;
}

/** Streak harian: bertambah bila aktivitas hari berikutnya (Jakarta), reset bila terlewat. */
async function updateStreak(userId) {
  const rows = await db.query('SELECT * FROM users WHERE id = ?', [userId]);
  const user = rows[0];
  if (!user) return null;

  const today = db.todayJakarta();
  const yesterday = db.yesterdayJakarta();
  const last = user.last_activity_date
    ? new Date(user.last_activity_date).toISOString().slice(0, 10)
    : null;

  if (last === today) return user;

  const current = last === yesterday ? Number(user.current_streak || 0) + 1 : 1;
  const longest = Math.max(Number(user.longest_streak || 0), current);
  await db.query(
    'UPDATE users SET current_streak = ?, longest_streak = ?, last_activity_date = ? WHERE id = ?',
    [current, longest, today, userId]
  );
  return findById(userId);
}

module.exports = { findOrCreate, findById, updateStreak };
