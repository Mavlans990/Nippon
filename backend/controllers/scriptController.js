const lessonModel = require('../models/lessonModel');
const progressModel = require('../models/progressModel');
const { TOTAL_KANA, TOTAL_ROWS } = require('../utils/statsHelper');

const scriptController = {
  async index(req, res) {
    const lessons = await lessonModel.getAll();
    const progressMap = await progressModel.getAllByUser(req.user.id);

    const hiraRow1 = lessons.find((l) => l.script === 'hiragana' && l.urutan_baris_script === 1);
    const katakanaUnlocked = Boolean(hiraRow1 && progressMap[hiraRow1.id] && progressMap[hiraRow1.id].lulus);

    const summarize = (script) => {
      const list = lessons.filter((l) => l.script === script);
      const done = list.filter((l) => progressMap[l.id] && progressMap[l.id].lulus).length;
      return {
        script,
        total_kana: TOTAL_KANA / 2,
        total_rows: TOTAL_ROWS,
        completed_rows: done,
        percentage: list.length ? Math.round((done / list.length) * 1000) / 10 : 0,
        unlocked: script === 'hiragana' ? true : katakanaUnlocked,
      };
    };

    res.json({
      success: true,
      data: {
        scripts: [summarize('hiragana'), summarize('katakana')],
        katakana_unlock_hint: 'Luluskan Hiragana Baris A untuk membuka Katakana',
      },
    });
  },

  async rows(req, res) {
    const { script } = req.params;
    if (!['hiragana', 'katakana'].includes(script)) {
      return res.status(400).json({ success: false, message: 'Aksara tidak valid. Pilih hiragana atau katakana.' });
    }
    const rows = await lessonModel.getRowsWithStatus(req.user.id, script);
    res.json({ success: true, data: { script, rows } });
  },
};

module.exports = scriptController;
