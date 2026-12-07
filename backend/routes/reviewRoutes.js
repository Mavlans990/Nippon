const express = require('express');
const reviewController = require('../controllers/reviewController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();
router.get('/', authMiddleware, reviewController.index);
router.post('/submit', authMiddleware, reviewController.submit);

module.exports = router;
