const express = require('express');
const router = express.Router();
const {
  getGenres,
  getGenre,
  createGenre,
  updateGenre,
  deleteGenre,
} = require('../controllers/genreController');
const { protect } = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/adminMiddleware');

router.route('/')
  .get(getGenres)
  .post(protect, requirePermission('genres'), createGenre);

router.route('/:id')
  .get(getGenre)
  .put(protect, requirePermission('genres'), updateGenre)
  .delete(protect, requirePermission('genres'), deleteGenre);

module.exports = router;
