const express = require('express');
const router = express.Router();
const {
  getLanguages,
  createLanguage,
  updateLanguage,
  deleteLanguage,
  getAvailableFlags,
} = require('../controllers/languageController');
const { protect } = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/adminMiddleware');

// Get all 255 country SVG flags available in system
router.get('/available-flags', getAvailableFlags);

router.route('/')
  .get(getLanguages)
  .post(protect, requirePermission('languages'), createLanguage);

router.route('/:id')
  .put(protect, requirePermission('languages'), updateLanguage)
  .delete(protect, requirePermission('languages'), deleteLanguage);

module.exports = router;
