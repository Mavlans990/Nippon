const express = require('express');
const scriptController = require('../controllers/scriptController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();
router.get('/', authMiddleware, scriptController.index);
router.get('/:script/rows', authMiddleware, scriptController.rows);

module.exports = router;
