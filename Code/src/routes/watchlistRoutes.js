const express = require('express');
const router = express.Router();
const {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  checkInWatchlist,
} = require('../controllers/watchlistController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect); // All watchlist routes require authentication

router.route('/')
  .get(getWatchlist)
  .post(addToWatchlist);

router.get('/check', checkInWatchlist);
router.delete('/:id', removeFromWatchlist);

module.exports = router;
