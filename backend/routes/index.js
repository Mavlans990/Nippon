const express = require('express');

const router = express.Router();

router.use('/auth', require('./authRoutes'));
router.use('/dashboard', require('./dashboardRoutes'));
router.use('/scripts', require('./scriptRoutes'));
router.use('/lessons', require('./lessonRoutes'));
router.use('/review', require('./reviewRoutes'));

module.exports = router;
