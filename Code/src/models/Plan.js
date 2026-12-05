const mongoose = require('mongoose');

const PlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide plan name'],
      trim: true,
      unique: true,
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Please provide plan price'],
      default: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    interval: {
      type: String,
      enum: ['month', 'year', 'lifetime'],
      default: 'month',
    },
    durationDays: {
      type: Number,
      default: 30,
    },
    resolution: {
      type: String,
      default: '1080p FHD',
    },
    maxScreens: {
      type: Number,
      default: 2,
    },
    maxProfiles: {
      type: Number,
      default: 4,
    },
    adFree: {
      type: Boolean,
      default: true,
    },
    canDownload: {
      type: Boolean,
      default: false,
    },
    hasVipContent: {
      type: Boolean,
      default: true,
    },
    tvAppAccess: {
      type: Boolean,
      default: true,
    },
    prioritySupport: {
      type: Boolean,
      default: false,
    },
    features: {
      type: [String],
      default: [],
    },
    badge: {
      type: String,
      default: '',
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    googleProductId: {
      type: String,
      default: '',
      trim: true,
    },
    appleProductId: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

PlanSchema.pre('validate', function (next) {
  if (this.name && !this.slug) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }
  next();
});

module.exports = mongoose.model('Plan', PlanSchema);
