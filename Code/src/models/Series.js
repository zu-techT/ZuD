const mongoose = require('mongoose');

const SeriesSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide series title'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide series description'],
    },
    posterUrl: {
      type: String,
      required: [true, 'Please provide poster URL (vertical)'],
    },
    backdropUrl: {
      type: String,
      required: [true, 'Please provide backdrop URL (horizontal banner)'],
    },
    trailerUrl: {
      type: String,
      default: '',
    },
    genres: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Genre',
      },
    ],
    totalSeasons: {
      type: Number,
      default: 1,
    },
    releaseYear: {
      type: Number,
      default: () => new Date().getFullYear(),
    },
    rating: {
      type: Number,
      min: 0,
      max: 10,
      default: 8.0,
    },
    ageRating: {
      type: String,
      default: 'TV-MA',
    },
    quality: {
      type: String,
      default: '4K UHD',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isTrending: {
      type: Boolean,
      default: false,
    },
    views: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['Ongoing', 'Completed', 'Upcoming'],
      default: 'Ongoing',
    },
    cast: {
      type: mongoose.Schema.Types.Mixed,
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

SeriesSchema.pre('validate', function (next) {
  if (this.title && !this.slug) {
    const baseSlug = this.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    this.slug = baseSlug || `series-${Date.now()}`;
  }
  next();
});

SeriesSchema.index({ isTrending: 1, rating: -1 });
SeriesSchema.index({ isFeatured: 1, createdAt: -1 });
SeriesSchema.index({ views: -1 });
SeriesSchema.index({ slug: 1 });

module.exports = mongoose.model('Series', SeriesSchema);
