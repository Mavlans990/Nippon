const lessonModel = require('../models/lessonModel');
const kanaModel = require('../models/kanaModel');
const progressModel = require('../models/progressModel');
const userModel = require('../models/userModel');
const { buildQuizForLesson } = require('../utils/quizGenerator');
const { validateAnswers } = require('../middlewares/validator');

const lessonController = {
  async detail(req, res) {
    const lessonId = Number(req.params.lessonId);
    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pelajaran tidak valid.' });
    }
    const lesson = await lessonModel.getById(lessonId);
    if (!lesson) return res.status(404).json({ success: false, message: 'Pelajaran tidak ditemukan.' });

    const lessons = await lessonModel.getAll();
    const progressMap = await progressModel.getAllByUser(req.user.id);
    if (!lessonModel.isUnlocked(lessons, progressMap, lesson)) {
      return res.status(403).json({
        success: false,
        message: 'Pelajaran ini masih terkunci. Selesaikan baris sebelumnya terlebih dahulu.',
      });
    }

    const kana = await kanaModel.getByLesson(lessonId);
    const questions = await buildQuizForLesson(req.user.id, lessonId);
    const progress = progressMap[lessonId] || null;

    res.json({
      success: true,
      data: {
        lesson: {
          id: lesson.id,
          script: lesson.script,
          kelompok: lesson.kelompok,
          baris: lesson.baris,
          judul: lesson.judul,
          urutan_baris_script: lesson.urutan_baris_script,
          jumlah_soal: lesson.jumlah_soal || 10,
        },
        kana,
        questions,
        progress: progress
          ? {
            nilai_terbaik: Number(progress.nilai_terbaik || 0),
            lulus: Boolean(progress.lulus),
            percobaan: progress.percobaan || 0,
          }
          : { nilai_terbaik: 0, lulus: false, percobaan: 0 },
      },
    });
  },

  async submit(req, res) {
    const lessonId = Number(req.params.lessonId);
    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      return res.status(400).json({ success: false, message: 'ID pelajaran tidak valid.' });
    }
    const errorMessage = validateAnswers(req.body);
    if (errorMessage) return res.status(400).json({ success: false, message: errorMessage });

    const lesson = await lessonModel.getById(lessonId);
    if (!lesson) return res.status(404).json({ success: false, message: 'Pelajaran tidak ditemukan.' });

    const { answers } = req.body;
    const correctCount = answers.filter((a) => a.benar).length;
    const total = answers.length;
    const score = Math.round((correctCount / total) * 100);
    const passed = score >= 80;

    await progressModel.insertAttempts(req.user.id, lessonId, answers);
    for (const answer of answers) {
      await progressModel.upsertMastery(req.user.id, answer.kana_id, answer.benar);
    }
    await progressModel.upsertLessonProgress(req.user.id, lessonId, score, passed);
    await userModel.updateStreak(req.user.id);

    // Kana yang salah pada sesi ini
    const wrongIds = [...new Set(answers.filter((a) => !a.benar).map((a) => a.kana_id))];
    const wrongKana = [];
    for (const id of wrongIds) {
      const kana = await kanaModel.getById(id);
      if (kana) wrongKana.push({ kana_id: kana.id, karakter: kana.karakter, romaji: kana.romaji });
    }

    // Baris yang baru terbuka setelah lulus
    const unlockedNext = [];
    if (passed) {
      const lessons = await lessonModel.getAll();
      const progressMap = await progressModel.getAllByUser(req.user.id);
      for (const target of lessons) {
        if (target.id === lessonId) continue;
        if (!lessonModel.isUnlocked(lessons, progressMap, target)) continue;
        const progress = progressMap[target.id];
        if (progress && progress.lulus) continue;

        const nextSameScript = target.script === lesson.script
          && target.urutan_baris_script === lesson.urutan_baris_script + 1;
        const katakanaEquivalent = lesson.script === 'hiragana'
          && target.script === 'katakana'
          && target.urutan_baris_script === lesson.urutan_baris_script;
        if (nextSameScript || katakanaEquivalent) {
          unlockedNext.push({ lesson_id: target.id, script: target.script, judul: target.judul });
        }
      }
    }

    res.json({
      success: true,
      data: {
        score,
        passed,
        correct_count: correctCount,
        total_questions: total,
        wrong_kana: wrongKana,
        unlocked_next_lessons: unlockedNext,
      },
    });
  },
};

module.exports = lessonController;
