const mongoose = require('mongoose');

const shortDramaEpisodeSchema = new mongoose.Schema({
  title: { type: String, required: true },
  episodeNumber: { type: Number, required: true },
  videoUrl: { type: String, required: true },
  duration: { type: Number, default: 0 },
  isFree: { type: Boolean, default: true },
  coins: { type: Number, default: 10 },
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 }
}, { timestamps: true });

const shortDramaSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String },
  posterUrl: { type: String, required: true },
  backdropUrl: { type: String },
  releaseYear: { type: Number },
  genres: [{ type: mongoose.Schema.Types.Mixed }],
  cast: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Actor' }],
  trailerUrl: { type: String },
  status: { type: String, enum: ['Ongoing', 'Completed'], default: 'Ongoing' },
  episodes: [shortDramaEpisodeSchema],
  totalViews: { type: Number, default: 0 },
  totalLikes: { type: Number, default: 0 },
  isPremium: { type: Boolean, default: false },
  coinPrice: { type: Number, default: 10 },
  freeEpisodesCount: { type: Number, default: 3 },
  ageRating: { type: String, default: 'PG' },
  isKidsSafe: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('ShortDrama', shortDramaSchema);
