const lessonModel = require('../models/lessonModel');
const progressModel = require('../models/progressModel');
const { streakInfo } = require('../utils/streakHelper');
const { dashboardStats, TOTAL_ROWS } = require('../utils/statsHelper');

const dashboardController = {
  async index(req, res) {
    const userId = req.user.id;
    const lessons = await lessonModel.getAll();
    const progressMap = await progressModel.getAllByUser(userId);
    const mastery = await progressModel.getMasteryByUser(userId);
    const stats = dashboardStats({ lessons, progressMap, mastery });
    const next = await lessonModel.getNextLesson(userId);

    const hiraDone = stats.hiragana_completed;
    const kataDone = stats.katakana_completed;
    const hiraPct = lessons.filter((l) => l.script === 'hiragana').length
      ? Math.round((hiraDone / TOTAL_ROWS) * 1000) / 10 : 0;
    const kataPct = lessons.filter((l) => l.script === 'katakana').length
      ? Math.round((kataDone / TOTAL_ROWS) * 1000) / 10 : 0;

    const hiraRow1 = lessons.find((l) => l.script === 'hiragana' && l.urutan_baris_script === 1);
    const katakanaUnlocked = Boolean(hiraRow1 && progressMap[hiraRow1.id] && progressMap[hiraRow1.id].lulus);

    res.json({
      success: true,
      data: {
        user: {
          id: req.user.id,
          nama: req.user.nama,
          email: req.user.email,
          avatar_url: req.user.avatar_url,
        },
        overall_progress: {
          mastered_kana: stats.mastered_kana,
          total_kana: stats.total_kana,
          percentage: stats.percentage,
        },
        scripts: {
          hiragana: { completed_rows: hiraDone, total_rows: TOTAL_ROWS, percentage: hiraPct },
          katakana: {
            completed_rows: kataDone,
            total_rows: TOTAL_ROWS,
            percentage: kataPct,
            unlocked: katakanaUnlocked,
          },
        },
        streak: streakInfo(req.user),
        weak_kana_count: stats.weak_kana_count,
        avg_score: stats.avg_score,
        accuracy: stats.accuracy,
        next_lesson: next
          ? { lesson_id: next.id, script: next.script, judul: next.judul, baris: next.baris }
          : null,
      },
    });
  },
};

module.exports = dashboardController;
