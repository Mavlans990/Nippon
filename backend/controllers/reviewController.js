const progressModel = require('../models/progressModel');
const userModel = require('../models/userModel');
const { buildReviewQuiz } = require('../utils/quizGenerator');
const { validateAnswers } = require('../middlewares/validator');

const reviewController = {
  async index(req, res) {
    const { weak_kana, questions } = await buildReviewQuiz(req.user.id);
    res.json({
      success: true,
      data: {
        weak_kana: weak_kana.map((k) => ({
          id: k.id,
          karakter: k.karakter,
          romaji: k.romaji,
          script: k.script,
          baris: k.baris,
          akurasi: k.akurasi,
        })),
        questions,
      },
    });
  },

  async submit(req, res) {
    const errorMessage = validateAnswers(req.body);
    if (errorMessage) return res.status(400).json({ success: false, message: errorMessage });

    const { answers } = req.body;
    await progressModel.insertAttempts(req.user.id, null, answers);
    for (const answer of answers) {
      await progressModel.upsertMastery(req.user.id, answer.kana_id, answer.benar);
    }
    await userModel.updateStreak(req.user.id);

    const correctCount = answers.filter((a) => a.benar).length;
    const score = Math.round((correctCount / answers.length) * 100);
    const remaining = await progressModel.getWeakKana(req.user.id);

    res.json({
      success: true,
      data: {
        score,
        correct_count: correctCount,
        total_questions: answers.length,
        remaining_weak_count: remaining.length,
      },
    });
  },
};

module.exports = reviewController;
