const express = require('express');
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/config', authController.config);
router.get('/google', authController.google);
router.get('/google/callback', authController.googleCallback);
router.post('/demo', authController.demo);
router.post('/logout', authController.logout);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
