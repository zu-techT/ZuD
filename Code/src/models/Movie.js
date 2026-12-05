const mongoose = require('mongoose');

const MovieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide movie title'],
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
      required: [true, 'Please provide movie description'],
    },
    posterUrl: {
      type: String,
      required: [true, 'Please provide poster URL (vertical)'],
    },
    backdropUrl: {
      type: String,
      required: [true, 'Please provide backdrop URL (horizontal banner)'],
    },
    videoUrl: {
      type: String,
      required: [true, 'Please provide video stream URL'],
    },
    videoType: {
      type: String,
      enum: ['mp4', 'm3u8', 'youtube', 'embed'],
      default: 'mp4',
    },
    trailerUrl: {
      type: String,
      default: '',
    },
    downloadUrl: {
      type: String,
      default: '',
    },
    downloadType: {
      type: String,
      enum: ['local', 'external', 'disabled'],
      default: 'local',
    },
    genres: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Genre',
      },
    ],
    duration: {
      type: Number, // in minutes
      default: 120,
    },
    releaseYear: {
      type: Number,
      default: () => new Date().getFullYear(),
    },
    rating: {
      type: Number,
      min: 0,
      max: 10,
      default: 7.5,
    },
    ageRating: {
      type: String,
      default: 'PG-13',
    },
    quality: {
      type: String,
      enum: ['4K UHD', 'FHD', 'HD', 'CAM'],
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
    director: {
      type: String,
      default: '',
    },
    cast: {
      type: mongoose.Schema.Types.Mixed,
      default: [],
    },
    servers: [
      {
        name: { type: String, default: 'Server 1 (Primary)' },
        url: { type: String, default: '' },
        quality: { type: String, default: '4K UHD' },
        type: { type: String, enum: ['link', 'upload', 'embed'], default: 'link' },
      },
    ],
    subtitles: [
      {
        lang: { type: String, default: 'English' },
        code: { type: String, default: 'en' },
        url: { type: String, default: '' },
        isDefault: { type: Boolean, default: false },
      },
    ],
  },
  {
    timestamps: true,
  }
);

MovieSchema.pre('validate', function (next) {
  if (this.title && !this.slug) {
    const baseSlug = this.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    this.slug = baseSlug || `movie-${Date.now()}`;
  }
  next();
});

MovieSchema.index({ isTrending: 1, rating: -1 });
MovieSchema.index({ isFeatured: 1, createdAt: -1 });
MovieSchema.index({ genres: 1, releaseYear: -1 });
MovieSchema.index({ views: -1 });
MovieSchema.index({ slug: 1 });

module.exports = mongoose.model('Movie', MovieSchema);
