const Review = require('../models/Review');

exports.getReviews = async (req, res, next) => {
  try {
    const { movieId, seriesId } = req.query;
    const filter = {};
    if (movieId) filter.movie = movieId;
    if (seriesId) filter.series = seriesId;

    const reviews = await Review.find(filter)
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json({ success: true, count: reviews.length, data: reviews });
  } catch (error) {
    next(error);
  }
};

exports.addReview = async (req, res, next) => {
  try {
    const { movieId, seriesId, comment, rating } = req.body;
    if (!comment) {
      return res.status(400).json({ success: false, message: 'Please write a review comment' });
    }

    const review = await Review.create({
      user: req.user.id,
      movie: movieId || null,
      series: seriesId || null,
      comment,
      rating: rating || 8,
    });

    const populated = await Review.findById(review._id).populate('user', 'name avatar');
    res.status(201).json({ success: true, message: 'Review added', data: populated });
  } catch (error) {
    next(error);
  }
};

exports.deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });

    // Allow author or admin
    if (review.user.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this review' });
    }

    await Review.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Review deleted' });
  } catch (error) {
    next(error);
  }
};
