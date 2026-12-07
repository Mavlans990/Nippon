const db = require('../config/connect');

/* ------------------------- Users ------------------------- */
async function findOrCreate({ googleId, nama, email, avatarUrl }) {
  if (db.isMysql()) {
    const found = await db.query('SELECT * FROM users WHERE google_id = ?', [googleId]);
    if (found.length) return found[0];
    const ins = await db.query(
      'INSERT INTO users (google_id, nama, email, avatar_url) VALUES (?, ?, ?, ?)',
      [googleId, nama, email, avatarUrl || null]
    );
    return findById(ins.insertId);
  }
  const store = db.store();
  const ada = store.users.find((u) => u.google_id === googleId);
  if (ada) return ada;
  const user = {
    id: db.nextId('users'),
    google_id: googleId,
    nama,
    email,
    avatar_url: avatarUrl || null,
    current_streak: 0,
    longest_streak: 0,
    last_activity_date: null,
    dibuat_pada: new Date().toISOString(),
  };
  store.users.push(user);
  db.save();
  return user;
}

async function findById(id) {
  if (db.isMysql()) {
    const rows = await db.query('SELECT * FROM users WHERE id = ?', [id]);
    return rows[0] || null;
  }
  return db.store().users.find((u) => u.id === Number(id)) || null;
}

/** Streak harian: bertambah bila aktivitas hari berikutnya (Jakarta), reset bila terlewat. */
async function updateStreak(userId) {
  const today = db.todayJakarta();
  const yesterday = db.yesterdayJakarta();

  if (db.isMysql()) {
    const rows = await db.query('SELECT * FROM users WHERE id = ?', [userId]);
    const user = rows[0];
    if (!user) return null;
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

  const user = db.store().users.find((u) => u.id === Number(userId));
  if (!user) return null;
  if (user.last_activity_date === today) return user;
  user.current_streak = user.last_activity_date === yesterday ? Number(user.current_streak || 0) + 1 : 1;
  user.longest_streak = Math.max(Number(user.longest_streak || 0), user.current_streak);
  user.last_activity_date = today;
  db.save();
  return user;
}

module.exports = { findOrCreate, findById, updateStreak };
