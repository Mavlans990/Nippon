/**
 * Generator soal kuis — 10 soal/pelajaran: 4 pilihan ganda + 3 voice + 3 tulis (PRD §4.7).
 * Kana yang sebelumnya salah mendapat bobot kemunculan 2x saat mengulang.
 */
const kanaModel = require('../models/kanaModel');
const lessonModel = require('../models/lessonModel');
const progressModel = require('../models/progressModel');

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function weightedPick(pool, weights, count) {
  const bag = [];
  pool.forEach((item, i) => {
    const w = weights[i] || 1;
    for (let k = 0; k < w; k++) bag.push(item);
  });
  const picked = [];
  let guard = 0;
  while (picked.length < count && guard < 500) {
    guard += 1;
    const item = bag[Math.floor(Math.random() * bag.length)];
    if (picked.length && picked[picked.length - 1].id === item.id && pool.length > 1) continue;
    picked.push(item);
  }
  return picked;
}

/** Kana yang sudah dipelajari: baris ini + kana dari pelajaran yang sudah lulus. */
async function learnedKanaPool(userId, lessonId) {
  const lessons = await lessonModel.getAll();
  const progressMap = await progressModel.getAllByUser(userId);
  const learnedLessons = new Set([Number(lessonId)]);
  lessons.forEach((l) => {
    if (progressMap[l.id] && progressMap[l.id].lulus) learnedLessons.add(l.id);
  });
  const allKana = await kanaModel.getAll();
  return allKana.filter((k) => learnedLessons.has(k.lesson_id));
}

const QUIZ_MODES = [
  'pilihan_ganda', 'pilihan_ganda', 'pilihan_ganda', 'pilihan_ganda',
  'voice', 'voice', 'voice',
  'tulis', 'tulis', 'tulis',
];

function buildOptions(kana, pool) {
  const seen = new Set([kana.romaji]);
  const distractors = [];
  for (const cand of shuffle(pool)) {
    if (distractors.length >= 3) break;
    if (cand.id !== kana.id && !seen.has(cand.romaji)) {
      distractors.push(cand);
      seen.add(cand.romaji);
    }
  }
  return shuffle([kana, ...distractors]).map((x) => ({
    kana_id: x.id,
    romaji: x.romaji,
    karakter: x.karakter,
  }));
}

function buildQuestions(picked, distractorPool) {
  const modes = shuffle(QUIZ_MODES);
  return picked.map((kana, i) => {
    const mode = modes[i];
    const q = { kana_id: kana.id, karakter: kana.karakter, romaji: kana.romaji, mode_soal: mode };
    if (mode === 'pilihan_ganda') {
      q.options = buildOptions(kana, distractorPool);
      q.correct_romaji = kana.romaji;
    }
    if (mode === 'voice') {
      q.prompt = 'Ucapkan kana ini';
      q.target_karakter = kana.karakter;
      q.target_romaji = kana.romaji;
    }
    if (mode === 'tulis') {
      q.prompt = 'Tuliskan kana untuk: ' + kana.romaji;
      q.target_karakter = kana.karakter;
      q.target_romaji = kana.romaji;
    }
    return q;
  });
}

async function buildQuizForLesson(userId, lessonId) {
  const kana = await kanaModel.getByLesson(lessonId);
  if (!kana.length) return [];

  const pool = await learnedKanaPool(userId, lessonId);

  // Bobot kana lemah 2x saat mengulang pelajaran yang belum lulus
  const progress = await progressModel.getOne(userId, lessonId);
  const isRetry = progress && (progress.percobaan || 0) > 0 && !progress.lulus;
  let weakIds = new Set();
  if (isRetry) {
    const weak = await progressModel.getWeakKana(userId);
    weakIds = new Set(weak.map((w) => w.id));
  }
  const weights = kana.map((k) => (weakIds.has(k.id) ? 2 : 1));
  const picked = weightedPick(kana, weights, 10);

  return buildQuestions(picked, pool);
}

async function buildReviewQuiz(userId) {
  const weak = await progressModel.getWeakKana(userId);
  if (!weak.length) return { weak_kana: [], questions: [] };

  const allKana = await kanaModel.getAll();
  const weakIds = new Set(weak.map((k) => k.id));
  const distractorPool = [...weak, ...allKana.filter((k) => !weakIds.has(k.id))];
  const picked = weightedPick(weak, weak.map(() => 1), 10);

  return { weak_kana: weak, questions: buildQuestions(picked, distractorPool) };
}

module.exports = { buildQuizForLesson, buildReviewQuiz, shuffle };
