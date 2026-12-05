const mongoose = require('mongoose');

const EpisodeSchema = new mongoose.Schema(
  {
    series: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Series',
      required: [true, 'Series reference is required'],
    },
    season: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Season',
      required: [true, 'Season reference is required'],
    },
    episodeNumber: {
      type: Number,
      required: [true, 'Episode number is required'],
      min: 1,
    },
    title: {
      type: String,
      required: [true, 'Episode title is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    thumbnailUrl: {
      type: String,
      required: [true, 'Episode thumbnail URL is required'],
    },
    videoUrl: {
      type: String,
      required: [true, 'Episode video stream URL is required'],
    },
    videoType: {
      type: String,
      enum: ['mp4', 'm3u8', 'youtube', 'embed'],
      default: 'mp4',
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
    duration: {
      type: Number, // in minutes
      default: 45,
    },
    views: {
      type: Number,
      default: 0,
    },
    introStart: { type: Number, default: 0 },
    introEnd: { type: Number, default: 0 },
    outroStart: { type: Number, default: 0 },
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

// Ensure no duplicate episode numbers in the same season
EpisodeSchema.index({ season: 1, episodeNumber: 1 }, { unique: true });
EpisodeSchema.index({ series: 1, season: 1 });
EpisodeSchema.index({ series: 1, episodeNumber: 1 });

module.exports = mongoose.model('Episode', EpisodeSchema);

