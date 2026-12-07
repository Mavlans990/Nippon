const express = require('express');
const lessonController = require('../controllers/lessonController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();
router.get('/:lessonId', authMiddleware, lessonController.detail);
router.post('/:lessonId/submit', authMiddleware, lessonController.submit);

module.exports = router;
