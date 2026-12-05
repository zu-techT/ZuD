const mongoose = require('mongoose');

const WatchlistSchema = new mongoose.Schema(
  {
    profile: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    itemType: {
      type: String,
      enum: ['movie', 'series', 'short_drama'],
      required: true,
    },
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      default: null,
    },
    series: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Series',
      default: null,
    },
    shortDrama: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ShortDrama',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate entries per user & media
WatchlistSchema.index({ user: 1, profile: 1, movie: 1, series: 1, shortDrama: 1 }, { unique: true });

module.exports = mongoose.model('Watchlist', WatchlistSchema);
