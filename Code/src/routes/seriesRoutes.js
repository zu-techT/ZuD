const express = require('express');
const router = express.Router();
const {
  getSeries,
  getFeaturedSeries,
  getSeriesById,
  createSeries,
  updateSeries,
  deleteSeries,
  bulkSeriesAction,
  createSeason,
  createEpisode,
  getEpisode,
  updateEpisode,
  deleteEpisode,
  incrementViews,
} = require('../controllers/seriesController');
const { protect } = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/adminMiddleware');

// Public query endpoints
router.get('/featured', getFeaturedSeries);
router.post('/bulk-action', protect, requirePermission('series'), bulkSeriesAction);
router.get('/episodes/:id', getEpisode);
router.put('/episodes/:id', protect, requirePermission('series'), updateEpisode);
router.delete('/episodes/:id', protect, requirePermission('series'), deleteEpisode);

router.route('/')
  .get(getSeries)
  .post(protect, requirePermission('series'), createSeries);

router.route('/:id')
  .get(getSeriesById)
  .put(protect, requirePermission('series'), updateSeries)
  .delete(protect, requirePermission('series'), deleteSeries);

router.post('/:id/view', incrementViews);

// Sub-resource endpoints for seasons and episodes
router.post('/:id/seasons', protect, requirePermission('series'), createSeason);
router.post('/:seriesId/seasons/:seasonId/episodes', protect, requirePermission('series'), createEpisode);

module.exports = router;
