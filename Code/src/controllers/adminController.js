const User = require('../models/User');
const Movie = require('../models/Movie');
const Series = require('../models/Series');
const Episode = require('../models/Episode');
const Genre = require('../models/Genre');
const ShortDrama = require('../models/ShortDrama');
const Subscription = require('../models/Subscription');
const OfflinePayment = require('../models/OfflinePayment');
const Settings = require('../models/Settings');

/**
 * @desc    Get dashboard statistics for Admin
 * @route   GET /api/v1/admin/stats
 * @access  Private (Admin only)
 */
exports.getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      vipUsers,
      totalMovies,
      movies4k,
      totalSeries,
      totalEpisodes,
      totalGenres,
      totalShortDramas,
      movieViewsAgg,
      seriesViewsAgg,
      shortDramaViewsAgg,
      recentUsers,
      recentMovies,
      recentSeries,
      topViewedMovies,
      activeSubscriptions,
      pendingOfflinePayments,
      subRevenueAgg,
      offlineRevenueAgg,
      settingsDoc,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isVip: true }),
      Movie.countDocuments(),
      Movie.countDocuments({ quality: { $regex: /4k/i } }),
      Series.countDocuments(),
      Episode.countDocuments(),
      Genre.countDocuments(),
      ShortDrama.countDocuments(),
      Movie.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]),
      Series.aggregate([{ $group: { _id: null, totalViews: { $sum: '$views' } } }]),
      ShortDrama.aggregate([{ $group: { _id: null, totalViews: { $sum: '$totalViews' } } }]),
      User.find().sort({ createdAt: -1 }).limit(6).select('-password'),
      Movie.find().sort({ createdAt: -1 }).limit(6).select('title views rating releaseYear posterUrl backdropUrl quality slug'),
      Series.find().sort({ createdAt: -1 }).limit(6).select('title views rating releaseYear posterUrl backdropUrl totalSeasons slug'),
      Movie.find().sort({ views: -1 }).limit(5).select('title views rating releaseYear posterUrl quality slug'),
      Subscription.countDocuments({ status: 'active' }).catch(() => 0),
      OfflinePayment.countDocuments({ status: 'pending' }).catch(() => 0),
      Subscription.aggregate([
        { $match: { status: 'active' } },
        { $group: { _id: null, total: { $sum: '$amountPaid' } } }
      ]).catch(() => []),
      OfflinePayment.aggregate([
        { $match: { status: 'approved' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]).catch(() => []),
      Settings.findOne().select('siteName siteUrl currency currencySymbol oneSignalAppId isAdsEnabled videoProtection'),
    ]);

    const totalViews = (movieViewsAgg[0]?.totalViews || 0) + (seriesViewsAgg[0]?.totalViews || 0) + (shortDramaViewsAgg[0]?.totalViews || 0);
    const totalRevenue = Number(((subRevenueAgg[0]?.total || 0) + (offlineRevenueAgg[0]?.total || 0)).toFixed(2));

    const systemInfo = {
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSeconds: Math.floor(process.uptime()),
      database: 'MongoDB Connected',
      oneSignalConfigured: Boolean(settingsDoc?.oneSignalAppId),
      videoProtectionActive: Boolean(settingsDoc?.videoProtection?.enabled !== false),
      adsEnabled: Boolean(settingsDoc?.isAdsEnabled),
      currency: settingsDoc?.currency || 'USD',
      currencySymbol: settingsDoc?.currencySymbol || '$',
    };

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        vipUsers,
        totalMovies,
        movies4k,
        totalSeries,
        totalEpisodes,
        totalGenres,
        totalShortDramas,
        totalViews,
        totalRevenue,
        activeSubscriptions,
        pendingOfflinePayments,
        recentUsers,
        recentMovies,
        recentSeries,
        topViewedMovies,
        systemInfo,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get list of users
 * @route   GET /api/v1/admin/users
 * @access  Private (Admin only)
 */
exports.getUsers = async (req, res, next) => {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user role
 * @route   PUT /api/v1/admin/users/:id/role
 * @access  Private (Admin only)
 */
exports.updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    // Prevent changing your own role
    if (req.user.id === req.params.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own admin role',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new user / admin from Admin CMS
 * @route   POST /api/v1/admin/users
 * @access  Private (Admin only)
 */
exports.createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, isSuperAdmin, permissions, adminTitle, avatar } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    const effectiveIsSuper = role === 'admin' ? (isSuperAdmin === true || isSuperAdmin === undefined || (!permissions?.length && !adminTitle)) : false;
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: role || 'user',
      isSuperAdmin: effectiveIsSuper,
      permissions: effectiveIsSuper ? ['all'] : (Array.isArray(permissions) ? permissions : []),
      adminTitle: adminTitle || '',
      avatar: avatar || '/uploads/images/avatars/avatar-1.svg',
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isSuperAdmin: user.isSuperAdmin,
        permissions: user.permissions,
        adminTitle: user.adminTitle,
        avatar: user.avatar,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile & permissions from Admin CMS
 * @route   PUT /api/v1/admin/users/:id
 * @access  Private (Admin only)
 */
exports.updateUser = async (req, res, next) => {
  try {
    const { name, email, avatar, password, role, isSuperAdmin, permissions, adminTitle, isActive } = req.body;

    const user = await User.findById(req.params.id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (email) {
      const emailCheck = await User.findOne({ email: email.toLowerCase().trim(), _id: { $ne: user._id } });
      if (emailCheck) {
        return res.status(400).json({ success: false, message: 'Email already in use by another user' });
      }
      user.email = email.toLowerCase().trim();
    }
    if (avatar) user.avatar = avatar.trim();
    if (password && password.trim().length >= 6) {
      user.password = password.trim();
    }
    if (role && ['user', 'admin'].includes(role)) {
      user.role = role;
    }
    if (typeof isSuperAdmin === 'boolean') {
      user.isSuperAdmin = isSuperAdmin;
    }
    if (Array.isArray(permissions)) {
      user.permissions = permissions;
    }
    if (user.role === 'admin' && user.isSuperAdmin && (!user.permissions || user.permissions.length === 0)) {
      user.permissions = ['all'];
    }
    if (typeof adminTitle === 'string') {
      user.adminTitle = adminTitle.trim();
    }
    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        isSuperAdmin: user.isSuperAdmin,
        permissions: user.permissions,
        adminTitle: user.adminTitle,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle user active status
 * @route   PUT /api/v1/admin/users/:id/status
 * @access  Private (Admin only)
 */
exports.toggleUserStatus = async (req, res, next) => {
  try {
    if (req.user.id === req.params.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account',
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User account has been ${user.isActive ? 'activated' : 'deactivated'}`,
      data: { id: user._id, isActive: user.isActive },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Purge and clear in-memory API query cache
 * @route   POST /api/v1/admin/purge-cache
 * @access  Private (Admin only)
 */
exports.purgeCache = async (req, res, next) => {
  try {
    const { clearApiCache } = require('../middlewares/cacheMiddleware');
    const count = clearApiCache();
    res.status(200).json({
      success: true,
      message: `Cache cleared successfully. ${count} entries purged.`,
      purgedCount: count,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a user account
 * @route   DELETE /api/v1/admin/users/:id
 * @access  Private (Admin only)
 */
exports.deleteUser = async (req, res, next) => {
  try {
    if (req.user && req.user.id === req.params.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all actors / cast members across Movies and Series
 * @route   GET /api/v1/admin/actors
 * @access  Private (Admin only)
 */
exports.getActors = async (req, res, next) => {
  try {
    const movies = await Movie.find({}, 'title posterUrl cast releaseYear rating');
    const series = await Series.find({}, 'title posterUrl cast releaseYear rating');

    const actorsMap = new Map();

    const processItem = (item, type) => {
      if (Array.isArray(item.cast)) {
        item.cast.forEach((c) => {
          if (!c || !c.name) return;
          const key = c.name.trim().toLowerCase();
          if (!actorsMap.has(key)) {
            actorsMap.set(key, {
              id: `actor_${key.replace(/[^a-z0-9]/g, '_')}`,
              name: c.name.trim(),
              character: c.character || 'Starring',
              profileUrl: c.profileUrl || '',
              appearances: [],
            });
          }
          const actorObj = actorsMap.get(key);
          if (!actorObj.profileUrl && c.profileUrl) {
            actorObj.profileUrl = c.profileUrl;
          }
          actorObj.appearances.push({
            id: item._id,
            title: item.title,
            type,
            posterUrl: item.posterUrl,
            character: c.character || 'Cast Member',
            rating: item.rating || null,
            year: item.releaseYear || null,
          });
        });
      }
    };

    movies.forEach((m) => processItem(m, 'movie'));
    series.forEach((s) => processItem(s, 'series'));

    const actors = Array.from(actorsMap.values()).sort((a, b) => b.appearances.length - a.appearances.length);

    res.status(200).json({
      success: true,
      count: actors.length,
      data: actors,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete/Remove an actor across all Movies and Series
 * @route   POST /api/v1/admin/actors/delete
 * @access  Private (Admin only)
 */
exports.deleteActor = async (req, res, next) => {
  try {
    const { actorName } = req.body;
    if (!actorName) {
      return res.status(400).json({ success: false, message: 'Actor name is required' });
    }

    const regex = new RegExp(`^${actorName.trim()}$`, 'i');
    await Promise.all([
      Movie.updateMany({}, { $pull: { cast: { name: regex } } }),
      Series.updateMany({}, { $pull: { cast: { name: regex } } }),
    ]);

    res.status(200).json({
      success: true,
      message: `Actor "${actorName}" removed from all movies and series.`,
    });
  } catch (error) {
    next(error);
  }
};

const { sendPushNotification } = require('../services/notificationService');

/**
 * @desc    Send broadcast push notification via OneSignal
 * @route   POST /api/v1/admin/send-push
 * @access  Private (Admin only)
 */
exports.sendBroadcastPush = async (req, res, next) => {
  try {
    const { title, message, url, imageUrl } = req.body;
    if (!title || !message) {
      return res.status(400).json({ success: false, message: 'Title and message are required.' });
    }

    const result = await sendPushNotification({ title, message, url, imageUrl });
    if (!result.success) {
      return res.status(400).json(result);
    }

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};
