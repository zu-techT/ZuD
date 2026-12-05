const mongoose = require('mongoose');

const LanguageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Language name is required'],
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Language code is required (e.g. en, ar, fr)'],
      trim: true,
      lowercase: true,
    },
    flag: {
      type: String,
      default: '/uploads/images/flags/us.svg',
      trim: true,
    },
    country: {
      type: String,
      default: '',
      trim: true,
    },
    direction: {
      type: String,
      enum: ['ltr', 'rtl'],
      default: 'ltr',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 0,
    },
    translations: {
      type: Object,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

LanguageSchema.index({ code: 1 });
LanguageSchema.index({ isActive: 1, order: 1 });

module.exports = mongoose.model('Language', LanguageSchema);
