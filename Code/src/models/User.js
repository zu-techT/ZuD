const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const ProfileSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 20 },
  avatar: { type: String, default: '/uploads/images/avatars/avatar-1.svg' },
  isKids: { type: Boolean, default: false },
  pin: { type: String, default: null }, // Optional, for locked profiles
  watchHistory: [{
    mediaId: { type: mongoose.Schema.Types.ObjectId, required: true, refPath: 'profiles.watchHistory.mediaType' },
    mediaType: { type: String, required: true, enum: ['Movie', 'Series'] },
    episodeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Episode', default: null },
    progress: { type: Number, default: 0 },
    duration: { type: Number, default: 0 },
    lastWatched: { type: Date, default: Date.now },
    poster: { type: String },
    title: { type: String },
    episodeInfo: { type: String }
  }]
}, { timestamps: true });

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,})+$/,
        'Please provide a valid email',
      ],
    },
    password: {
      type: String,
      required: function () {
        return !this.authProvider || this.authProvider === 'local';
      },
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    authProvider: {
      type: String,
      enum: ['local', 'google', 'facebook', 'twitter', 'phone'],
      default: 'local',
    },
    socialId: {
      type: String,
      default: null,
    },
    phoneNumber: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isSuperAdmin: {
      type: Boolean,
      default: false,
    },
    permissions: {
      type: [String],
      default: [],
    },
    adminTitle: {
      type: String,
      default: '',
    },
    avatar: {
      type: String,
      default: '/uploads/images/avatars/avatar-1.svg',
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'ar', 'fr', 'es'],
      default: 'en',
    },
    devices: [
      {
        deviceId: { type: String, required: true },
        deviceName: { type: String, default: 'Web Browser' },
        deviceType: { type: String, enum: ['browser', 'android', 'ios', 'tv'], default: 'browser' },
        ipAddress: { type: String, default: '' },
        lastActive: { type: Date, default: Date.now },
        userAgent: { type: String, default: '' },
      },
    ],
    profiles: {
      type: [ProfileSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVip: {
      type: Boolean,
      default: false,
    },
    vipExpire: {
      type: Date,
      default: null,
    },
    vipExpireAt: {
      type: Date,
      default: null,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      default: null,
    },
    planExpire: {
      type: Date,
      default: null,
    },
    currentPlan: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    unlockedShortEpisodes: [{ type: mongoose.Schema.Types.ObjectId }],
    coins: {
      type: Number,
      default: 100,
    },
    lastDailyCoinClaim: {
      type: Date,
      default: null,
    },
    adsWatchedForShorts: {
      count: { type: Number, default: 0 },
      date: { type: Date, default: Date.now }
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    passwordResetRequests: [
      {
        requestedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Auto-create default profile for new users
UserSchema.pre('save', async function (next) {
  if (this.isNew && this.profiles.length === 0) {
    this.profiles.push({
      name: this.name.split(' ')[0] || 'Profile 1',
      avatar: this.avatar
    });
  }
  next();
});

// Encrypt password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed password in DB
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate and return JWT Token
UserSchema.methods.getSignedJwtToken = function () {
  return jwt.sign(
    { id: this._id, role: this.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '30d' }
  );
};

// Generate and hash password reset token
UserSchema.methods.getResetPasswordToken = function () {
  const resetToken = crypto.randomBytes(20).toString('hex');

  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

  return resetToken;
};

module.exports = mongoose.model('User', UserSchema);
