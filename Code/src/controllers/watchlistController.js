const Watchlist = require('../models/Watchlist');

/**
 * @desc    Get user's watchlist
 * @route   GET /api/v1/watchlist
 * @access  Private
 */
exports.getWatchlist = async (req, res, next) => {
  try {
    const list = await Watchlist.find({ user: req.user.id, profile: req.query.profileId || null })
      .populate('movie')
      .populate('series')
      .populate('shortDrama')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: list.length,
      data: list,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add item to watchlist
 * @route   POST /api/v1/watchlist
 * @access  Private
 */
exports.addToWatchlist = async (req, res, next) => {
  try {
    const { itemType, movieId, seriesId, shortDramaId, profileId } = req.body;

    if (!itemType || (!movieId && !seriesId && !shortDramaId)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide itemType and either movieId, seriesId, or shortDramaId',
      });
    }

    const query = {
      user: req.user.id,
      itemType,
      movie: movieId || null,
      series: seriesId || null,
      shortDrama: shortDramaId || null,
    };

    const existing = await Watchlist.findOne(query);
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Item is already in your watchlist',
      });
    }

    const item = await Watchlist.create(query);

    res.status(201).json({
      success: true,
      message: 'Added to watchlist',
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove item from watchlist
 * @route   DELETE /api/v1/watchlist/:id
 * @access  Private
 */
exports.removeFromWatchlist = async (req, res, next) => {
  try {
    const item = await Watchlist.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in your watchlist',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Removed from watchlist',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Check if movie/series is in user's watchlist
 * @route   GET /api/v1/watchlist/check
 * @access  Private
 */
exports.checkInWatchlist = async (req, res, next) => {
  try {
    const { movieId, seriesId, shortDramaId, profileId } = req.query;
    const query = { user: req.user.id, profile: profileId || null };

    if (movieId) query.movie = movieId;
    if (seriesId) query.series = seriesId;
    if (shortDramaId) query.shortDrama = shortDramaId;

    const exists = await Watchlist.findOne(query);

    res.status(200).json({
      success: true,
      isInWatchlist: !!exists,
      watchlistId: exists ? exists._id : null,
    });
  } catch (error) {
    next(error);
  }
};
