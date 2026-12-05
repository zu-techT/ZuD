const mongoose = require('mongoose');

const SeasonSchema = new mongoose.Schema(
  {
    series: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Series',
      required: [true, 'Series reference is required'],
    },
    seasonNumber: {
      type: Number,
      required: [true, 'Season number is required'],
      min: 1,
    },
    title: {
      type: String,
      default: function () {
        return `Season ${this.seasonNumber}`;
      },
    },
    description: {
      type: String,
      default: '',
    },
    posterUrl: {
      type: String,
      default: '',
    },
    releaseYear: {
      type: Number,
      default: () => new Date().getFullYear(),
    },
  },
  {
    timestamps: true,
  }
);

// Ensure a series cannot have duplicate season numbers
SeasonSchema.index({ series: 1, seasonNumber: 1 }, { unique: true });

module.exports = mongoose.model('Season', SeasonSchema);
