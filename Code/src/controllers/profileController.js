const User = require('../models/User');

// @desc    Get all profiles for logged in user
// @route   GET /api/v1/profiles
// @access  Private
exports.getProfiles = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    res.status(200).json({ success: true, data: user.profiles });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new profile
// @route   POST /api/v1/profiles
// @access  Private
exports.createProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const Subscription = require('../models/Subscription');
    const Settings = require('../models/Settings');

    const activeSub = await Subscription.findOne({
      user: user._id,
      status: 'active',
      endDate: { $gt: new Date() },
    }).populate('plan');

    const settings = (await Settings.findOne()) || {};
    const freePlan = settings.freePlanConfig || { maxProfiles: 2 };

    const maxProfiles = user.role === 'admin'
      ? 10
      : (activeSub?.plan?.maxProfiles || freePlan.maxProfiles || 2);

    if (user.profiles.length >= maxProfiles) {
      return res.status(400).json({
        success: false,
        message: `Maximum limit of ${maxProfiles} profile(s) reached for your current plan (${activeSub?.plan?.name || 'Free Tier'}). Upgrade your plan to add more profiles.`,
      });
    }

    const { name, avatar, isKids, pin } = req.body;
    const profileName = (name && name.trim()) || `Profile ${user.profiles.length + 1}`;
    const profileAvatar = avatar || `/uploads/images/avatars/avatar-${(user.profiles.length % 20) + 1}.svg`;

    const newProfile = {
      name: profileName,
      avatar: profileAvatar,
      isKids: !!isKids,
      pin: pin && pin.trim() ? pin.trim() : null,
    };

    user.profiles.push(newProfile);
    await user.save();
    res.status(201).json({ success: true, data: user.profiles[user.profiles.length - 1], profiles: user.profiles });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a profile
// @route   PUT /api/v1/profiles/:profileId
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const profile = user.profiles.id(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    const { name, avatar, isKids, pin } = req.body;
    if (name) profile.name = name.trim();
    if (avatar) profile.avatar = avatar;
    if (typeof isKids !== 'undefined') profile.isKids = !!isKids;
    if (typeof pin !== 'undefined') {
      profile.pin = pin && pin.trim() ? pin.trim() : null;
    }

    await user.save();
    res.status(200).json({ success: true, data: profile, profiles: user.profiles });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify profile PIN code
// @route   POST /api/v1/profiles/:profileId/verify-pin
// @access  Private
exports.verifyPin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const profile = user.profiles.id(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    const { pin } = req.body;
    if (!profile.pin) {
      return res.status(200).json({ success: true, verified: true });
    }
    if (profile.pin === (pin || '').toString().trim()) {
      return res.status(200).json({ success: true, verified: true });
    }
    return res.status(400).json({ success: false, verified: false, message: 'Incorrect PIN code. Please try again.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a profile
// @route   DELETE /api/v1/profiles/:profileId
// @access  Private
exports.deleteProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const profile = user.profiles.id(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    if (user.profiles.length === 1) {
      return res.status(400).json({ success: false, message: 'Cannot delete the last profile.' });
    }
    profile.deleteOne();
    await user.save();
    res.status(200).json({ success: true, data: {}, profiles: user.profiles });
  } catch (error) {
    next(error);
  }
};

// @desc    Get watch progress for a profile
// @route   GET /api/v1/profiles/:profileId/progress
// @access  Private
exports.getWatchProgress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const profile = user.profiles.id(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    res.status(200).json({ success: true, data: profile.watchHistory || [] });
  } catch (error) {
    next(error);
  }
};

// @desc    Save/Update watch progress
// @route   POST /api/v1/profiles/:profileId/progress
// @access  Private
exports.saveWatchProgress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const profile = user.profiles.id(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    
    const { mediaId, mediaType, episodeId, progress, duration, poster, title, episodeInfo } = req.body;
    
    if (!mediaId || !mediaType) {
       return res.status(400).json({ success: false, message: 'mediaId and mediaType are required' });
    }

    if (!profile.watchHistory) {
      profile.watchHistory = [];
    }

    // Find existing entry
    let historyItem = profile.watchHistory.find(item => item.mediaId.toString() === mediaId);

    if (historyItem) {
      historyItem.progress = progress;
      historyItem.duration = duration;
      historyItem.lastWatched = Date.now();
      if (episodeId) historyItem.episodeId = episodeId;
      if (poster) historyItem.poster = poster;
      if (title) historyItem.title = title;
      if (episodeInfo) historyItem.episodeInfo = episodeInfo;
    } else {
      profile.watchHistory.push({
        mediaId,
        mediaType,
        episodeId,
        progress,
        duration,
        poster,
        title,
        episodeInfo,
        lastWatched: Date.now()
      });
    }

    await user.save();
    res.status(200).json({ success: true, data: profile.watchHistory });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a watch progress entry
// @route   DELETE /api/v1/profiles/:profileId/progress/:mediaId
// @access  Private
exports.removeWatchProgress = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const profile = user.profiles.id(req.params.profileId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }
    
    if (profile.watchHistory) {
      profile.watchHistory = profile.watchHistory.filter(item => item.mediaId.toString() !== req.params.mediaId);
      await user.save();
    }
    
    res.status(200).json({ success: true, data: profile.watchHistory });
  } catch (error) {
    next(error);
  }
};
