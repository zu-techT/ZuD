const express = require('express');
const {
  getAllShortDramas,
  getShortDramaById,
  createShortDrama,
  updateShortDrama,
  deleteShortDrama,
  addEpisode,
  updateEpisode,
  deleteEpisode,
  reorderEpisodes,
  incrementViews,
  unlockEpisode,
  toggleEpisodeLike,
  handleAdMobSSV,
} = require('../controllers/shortDramaController');
const { protect, optionalAuth } = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/adminMiddleware');

const router = express.Router();

// Google AdMob Server-Side Verification (SSV) callback
router.get('/admob-ssv', handleAdMobSSV);
router.post('/admob-ssv', handleAdMobSSV);

router.route('/')
  .get(optionalAuth, getAllShortDramas)
  .post(protect, requirePermission('series'), createShortDrama);

router.route('/:id')
  .get(optionalAuth, getShortDramaById)
  .put(protect, requirePermission('series'), updateShortDrama)
  .delete(protect, requirePermission('series'), deleteShortDrama);

router.route('/:id/episodes')
  .post(protect, requirePermission('series'), addEpisode);

router.route('/:id/episodes/reorder')
  .put(protect, requirePermission('series'), reorderEpisodes);

router.route('/:id/episodes/:episodeId')
  .put(protect, requirePermission('series'), updateEpisode)
  .delete(protect, requirePermission('series'), deleteEpisode);

router.route('/:id/episodes/:episodeId/unlock')
  .post(protect, unlockEpisode);

router.route('/:id/episodes/:episodeId/like')
  .post(protect, toggleEpisodeLike);

router.route('/:id/view')
  .post(incrementViews);

module.exports = router;
