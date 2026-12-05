const express = require('express');
const router = express.Router();
const { protect } = require('../middlewares/authMiddleware');
const { getReviews, addReview, deleteReview } = require('../controllers/reviewController');

router.route('/')
  .get(getReviews)
  .post(protect, addReview);

router.route('/:id')
  .delete(protect, deleteReview);

module.exports = router;
