const express = require('express');
const router = express.Router();
const {
  getMovies,
  getFeaturedMovies,
  getTrendingMovies,
  getMovie,
  incrementViews,
  createMovie,
  updateMovie,
  deleteMovie,
  bulkMovieAction,
} = require('../controllers/movieController');
const { protect } = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/adminMiddleware');

// Public query endpoints
router.get('/featured', getFeaturedMovies);
router.get('/trending', getTrendingMovies);
router.post('/bulk-action', protect, requirePermission('movies'), bulkMovieAction);
router.post('/:id/view', incrementViews);

router.route('/')
  .get(getMovies)
  .post(protect, requirePermission('movies'), createMovie);

router.route('/:id')
  .get(getMovie)
  .put(protect, requirePermission('movies'), updateMovie)
  .delete(protect, requirePermission('movies'), deleteMovie);

module.exports = router;
