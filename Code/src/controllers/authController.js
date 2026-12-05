const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');
const crypto = require('crypto');
const { verifyRecaptcha } = require('../middlewares/recaptchaMiddleware');

/**
 * Helper to record / manage active device sessions per user
 */
const registerUserDeviceSession = async (user, req) => {
  try {
    const rawDeviceId = req.body?.deviceId || req.headers['x-device-id'] || req.cookies?.dramora_device_id;
    const userAgent = req.headers['user-agent'] || 'Unknown Browser';
    const ipAddress = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || req.connection?.remoteAddress || '';

    let deviceName = req.body?.deviceName || req.headers['x-device-name'];
    let deviceType = req.body?.deviceType || req.headers['x-device-type'] || 'browser';

    if (!deviceName) {
      if (/android/i.test(userAgent)) {
        deviceName = 'Android Device';
        deviceType = 'android';
      } else if (/iphone|ipad|ipod/i.test(userAgent)) {
        deviceName = 'Apple iOS Device';
        deviceType = 'ios';
      } else if (/smart-tv|googletv|appletv|hbbtv|pov_tv|netcast/i.test(userAgent)) {
        deviceName = 'Smart TV';
        deviceType = 'tv';
      } else if (/macintosh|mac os x/i.test(userAgent)) {
        deviceName = 'Mac Browser';
        deviceType = 'browser';
      } else if (/windows nt/i.test(userAgent)) {
        deviceName = 'Windows PC';
        deviceType = 'browser';
      } else if (/linux/i.test(userAgent)) {
        deviceName = 'Linux Desktop';
        deviceType = 'browser';
      } else {
        deviceName = 'Web Browser';
        deviceType = 'browser';
      }
    }

    const deviceId = rawDeviceId || crypto.createHash('md5').update(`${userAgent}_${ipAddress}_${user._id}`).digest('hex');

    const Subscription = require('../models/Subscription');
    const activeSub = await Subscription.findOne({
      user: user._id,
      status: 'active',
      endDate: { $gt: new Date() },
    }).populate('plan');

    const Settings = require('../models/Settings');
    const settings = (await Settings.findOne()) || {};
    const freePlan = settings.freePlanConfig || { maxScreens: 1 };

    const maxScreens = user.role === 'admin'
      ? 10
      : (activeSub?.plan?.maxScreens || freePlan.maxScreens || 1);

    user.devices = user.devices || [];

    // Check if user requested to disconnect a specific device or force login
    if (req.body?.kickDeviceId) {
      user.devices = user.devices.filter((d) => d.deviceId !== req.body.kickDeviceId);
    } else if (req.body?.force === true) {
      while (user.devices.length >= maxScreens) {
        user.devices.sort((a, b) => new Date(a.lastActive) - new Date(b.lastActive));
        user.devices.shift();
      }
    }

    const existingIdx = user.devices.findIndex((d) => d.deviceId === deviceId);
    if (existingIdx !== -1) {
      user.devices[existingIdx].lastActive = new Date();
      user.devices[existingIdx].ipAddress = ipAddress;
      user.devices[existingIdx].deviceName = deviceName;
      user.devices[existingIdx].deviceType = deviceType;
    } else {
      // If limit reached and not forced, return error with active devices list
      if (user.devices.length >= maxScreens) {
        return {
          error: 'DEVICE_LIMIT_REACHED',
          deviceLimitReached: true,
          maxScreens,
          activeDevices: user.devices.map((d) => ({
            deviceId: d.deviceId,
            deviceName: d.deviceName,
            deviceType: d.deviceType,
            ipAddress: d.ipAddress,
            lastActive: d.lastActive,
          })),
        };
      }

      user.devices.push({
        deviceId,
        deviceName,
        deviceType,
        ipAddress,
        userAgent: userAgent.substring(0, 150),
        lastActive: new Date(),
      });
    }

    await user.save({ validateBeforeSave: false });
    return { deviceId, deviceName, maxScreens, activeScreens: user.devices.length };
  } catch (err) {
    console.error('Device session tracking error:', err);
    return null;
  }
};


/**
 * @desc    Register a new user (First user automatically becomes 'admin')
 * @route   POST /api/v1/auth/register
 * @access  Public
 */
exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email, and password',
      });
    }

    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '';
    const recaptchaCheck = await verifyRecaptcha(req.body.recaptchaToken, clientIp, 'register');
    if (!recaptchaCheck.success) {
      return res.status(400).json({
        success: false,
        message: recaptchaCheck.message || 'reCAPTCHA verification failed',
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const userCount = await User.countDocuments();
    const isFirstUserBeforeInstall = (process.env.IS_INSTALLED !== 'true' && userCount === 0);
    const role = isFirstUserBeforeInstall ? 'admin' : 'user';

    const isSuperAdmin = role === 'admin';
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role,
      isSuperAdmin,
      permissions: isSuperAdmin ? ['all'] : [],
    });

    const token = user.getSignedJwtToken();
    const sessionInfo = await registerUserDeviceSession(user, req);

    res.status(201).json({
      success: true,
      message: role === 'admin' 
        ? 'Super Administrator account created successfully' 
        : 'Account created successfully',
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isSuperAdmin: user.isSuperAdmin,
        permissions: user.permissions,
        adminTitle: user.adminTitle,
        avatar: user.avatar,
        preferredLanguage: user.preferredLanguage || 'en',
        createdAt: user.createdAt,
        session: sessionInfo,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide an email and password',
      });
    }

    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '';
    const recaptchaCheck = await verifyRecaptcha(req.body.recaptchaToken, clientIp, 'login');
    if (!recaptchaCheck.success) {
      return res.status(400).json({
        success: false,
        message: recaptchaCheck.message || 'reCAPTCHA verification failed',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact support.',
      });
    }

    if (user.lockUntil && user.lockUntil > Date.now()) {
      const remainingMinutes = Math.ceil((user.lockUntil - Date.now()) / (60 * 1000));
      return res.status(403).json({
        success: false,
        message: `Account is temporarily locked due to too many failed login attempts. Please try again in ${remainingMinutes} minute(s).`,
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      const Settings = require('../models/Settings');
      let settings = null;
      try { settings = await Settings.findOne(); } catch (e) {}

      const maxAttempts = Number(settings?.maxFailedLoginAttempts) || 5;
      const lockoutMinutes = Number(settings?.lockoutDurationMinutes) || 15;

      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;

      if (user.failedLoginAttempts >= maxAttempts) {
        user.lockUntil = new Date(Date.now() + lockoutMinutes * 60 * 1000);
        user.failedLoginAttempts = 0;
        await user.save({ validateBeforeSave: false });

        return res.status(403).json({
          success: false,
          message: `Account locked for ${lockoutMinutes} minutes due to ${maxAttempts} consecutive failed login attempts.`,
        });
      }

      await user.save({ validateBeforeSave: false });
      const remaining = maxAttempts - user.failedLoginAttempts;
      return res.status(401).json({
        success: false,
        message: `Invalid credentials. ${remaining} attempt(s) remaining before temporary lockout.`,
      });
    }

    // Reset failed login attempts upon successful password match
    if (user.failedLoginAttempts > 0 || user.lockUntil) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save({ validateBeforeSave: false });
    }

    const sessionInfo = await registerUserDeviceSession(user, req);

    if (sessionInfo && sessionInfo.error === 'DEVICE_LIMIT_REACHED') {
      return res.status(403).json({
        success: false,
        deviceLimitReached: true,
        maxScreens: sessionInfo.maxScreens,
        activeDevices: sessionInfo.activeDevices,
        message: `Device screen limit reached. Your plan allows ${sessionInfo.maxScreens} simultaneous screen(s). Please disconnect an active device to continue.`,
      });
    }

    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isSuperAdmin: user.isSuperAdmin,
        permissions: user.permissions,
        adminTitle: user.adminTitle,
        avatar: user.avatar,
        preferredLanguage: user.preferredLanguage || 'en',
        createdAt: user.createdAt,
        session: sessionInfo,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current logged in user
 * @route   GET /api/v1/auth/me
 * @access  Private
 */
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('plan');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const userObj = user.toObject();

    // Check if active subscription exists in DB to guarantee real-time sync
    const Subscription = require('../models/Subscription');
    const activeSub = await Subscription.findOne({
      user: user._id,
      status: 'active',
      endDate: { $gt: new Date() },
    }).populate('plan');

    if (activeSub && activeSub.plan) {
      userObj.isVip = true;
      userObj.vipExpire = activeSub.endDate;
      userObj.vipExpireAt = activeSub.endDate;
      userObj.plan = activeSub.plan._id;
      userObj.currentPlan = {
        name: activeSub.plan.name,
        price: activeSub.plan.price,
        interval: activeSub.plan.interval,
        maxScreens: activeSub.plan.maxScreens || 1,
        maxProfiles: activeSub.plan.maxProfiles || 5,
        resolution: activeSub.plan.resolution || '1080p',
      };
    } else if (user.vipExpire && new Date(user.vipExpire) > new Date()) {
      userObj.isVip = true;
      userObj.vipExpireAt = user.vipExpire;
    } else if (user.vipExpireAt && new Date(user.vipExpireAt) > new Date()) {
      userObj.isVip = true;
    } else {
      userObj.isVip = false;
    }

    res.status(200).json({
      success: true,
      data: userObj,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user profile (Name, Avatar, Language, or Password)
 * @route   PUT /api/v1/auth/profile
 * @access  Private
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, avatar, preferredLanguage, oldPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (avatar) user.avatar = avatar;
    if (preferredLanguage && ['en', 'ar', 'fr', 'es'].includes(preferredLanguage)) {
      user.preferredLanguage = preferredLanguage;
    }

    // Password change support if provided
    if (newPassword) {
      if (user.authProvider !== 'local' && !user.password) {
        // Set new password for social user transitioning to local
        user.password = newPassword;
      } else {
        if (!oldPassword) {
          return res.status(400).json({ success: false, message: 'Current password is required to set a new password.' });
        }
        const isMatch = await user.matchPassword(oldPassword);
        if (!isMatch) {
          return res.status(400).json({ success: false, message: 'Current password does not match.' });
        }
        user.password = newPassword;
      }
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        role: user.role,
        preferredLanguage: user.preferredLanguage || 'en',
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get active devices / session info for logged-in user
 * @route   GET /api/v1/auth/devices
 * @access  Private
 */
exports.getDevices = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const Subscription = require('../models/Subscription');
    const activeSub = await Subscription.findOne({
      user: user._id,
      status: 'active',
      endDate: { $gt: new Date() },
    }).populate('plan');

    const maxScreens = activeSub?.plan?.maxScreens || 1;

    res.status(200).json({
      success: true,
      data: {
        devices: user.devices || [],
        maxScreens,
        activeScreens: (user.devices || []).length,
        planName: activeSub?.plan?.name || 'Free Account (No Plan)',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Revoke / log out a specific device
 * @route   DELETE /api/v1/auth/devices/:deviceId
 * @access  Private
 */
exports.revokeDevice = async (req, res, next) => {
  try {
    const { deviceId } = req.params;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.devices = (user.devices || []).filter((d) => d.deviceId !== deviceId);
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'Device session has been revoked',
      data: user.devices,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Log out of all other devices except the current session
 * @route   POST /api/v1/auth/devices/logout-others
 * @access  Private
 */
exports.revokeAllOtherDevices = async (req, res, next) => {
  try {
    const rawDeviceId = req.body?.deviceId || req.headers['x-device-id'] || req.cookies?.dramora_device_id;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (rawDeviceId) {
      user.devices = (user.devices || []).filter((d) => d.deviceId === rawDeviceId);
    } else if (user.devices && user.devices.length > 0) {
      user.devices.sort((a, b) => new Date(b.lastActive) - new Date(a.lastActive));
      user.devices = [user.devices[0]];
    }

    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'All other device sessions have been logged out successfully.',
      data: user.devices,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete user account and all personal data
 * @route   DELETE /api/v1/auth/account
 * @access  Private
 */
exports.deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete the only Super Administrator account.',
        });
      }
    }

    const Subscription = require('../models/Subscription');
    const Watchlist = require('../models/Watchlist');
    const Review = require('../models/Review');

    await Subscription.deleteMany({ user: userId });
    await Watchlist.deleteMany({ user: userId });
    await Review.deleteMany({ user: userId });
    await User.findByIdAndDelete(userId);

    res.status(200).json({
      success: true,
      message: 'Your account and personal data have been permanently deleted.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Forgot password
 * @route   POST /api/v1/auth/forgotpassword
 * @access  Public
 */
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email, recaptchaToken } = req.body || {};

    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide an email address' });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Google reCAPTCHA verification for Forgot Password
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '';
    const recaptchaCheck = await verifyRecaptcha(recaptchaToken, clientIp, 'forgotpassword');
    if (!recaptchaCheck.success) {
      return res.status(400).json({
        success: false,
        message: recaptchaCheck.message || 'reCAPTCHA security check failed. Please try again.',
      });
    }

    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      return res.status(404).json({ success: false, message: 'No registered user found with that email address.' });
    }

    // Check hourly password reset rate limit
    const Settings = require('../models/Settings');
    let settings = null;
    try { settings = await Settings.findOne(); } catch (e) {}

    const maxPerHour = Number(settings?.maxPasswordResetsPerHour) || 3;
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentResets = (user.passwordResetRequests || []).filter(
      (r) => r.requestedAt && new Date(r.requestedAt) > oneHourAgo
    );

    if (recentResets.length >= maxPerHour) {
      return res.status(429).json({
        success: false,
        message: `Too many password reset requests. Maximum ${maxPerHour} reset attempt(s) allowed per hour. Please try again later.`,
      });
    }

    // Track this request
    user.passwordResetRequests = [...recentResets, { requestedAt: new Date() }];

    // Get reset token
    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    // Build URL pointing to frontend reset password page
    const siteUrl = settings?.siteUrl || `${req.protocol}://${req.get('host')}`;
    const cleanSiteUrl = siteUrl.replace(/\/+$/, '');
    const resetUrl = `${cleanSiteUrl}/reset-password/${resetToken}`;
    const siteName = settings?.siteName || 'Dramora';

    const htmlMessage = `
      <div style="font-family: Arial, sans-serif; padding: 28px; background-color: #141414; color: #ffffff; border-radius: 16px; max-width: 560px; margin: 20px auto; border: 1px solid #2a2a2a;">
        <h1 style="color: #0ea5e9; margin: 0 0 16px; font-size: 24px; font-weight: 800;">🎬 ${siteName}</h1>
        <h3 style="color: #ffffff; margin: 0 0 12px; font-size: 18px;">Password Reset Request</h3>
        <p style="font-size: 14px; color: #a1a1aa; line-height: 1.6; margin: 0 0 20px;">
          You are receiving this email because a password reset was requested for your ${siteName} account. Click the button below to set a new password:
        </p>
        <div style="text-align: center; margin: 26px 0;">
          <a href="${resetUrl}" style="background-color: #0ea5e9; color: #ffffff; text-decoration: none; padding: 14px 28px; border-radius: 12px; font-weight: bold; font-size: 14px; display: inline-block;">
            Reset My Password
          </a>
        </div>
        <p style="font-size: 12px; color: #71717a; margin: 0 0 12px; line-height: 1.5;">
          This link will expire in <strong>10 minutes</strong>. If you did not request this, please ignore this email and your password will remain unchanged.
        </p>
        <p style="font-size: 11px; color: #52525b; margin: 16px 0 0; border-top: 1px solid #27272a; padding-top: 14px; word-break: break-all;">
          Or copy and paste this link in your browser:<br />
          <a href="${resetUrl}" style="color: #38bdf8;">${resetUrl}</a>
        </p>
      </div>
    `;

    try {
      await sendEmail({
        email: user.email,
        subject: `${siteName} - Password Reset Request`,
        message: `Please reset your password by visiting: ${resetUrl}`,
        html: htmlMessage,
      });

      res.status(200).json({ success: true, message: 'Password reset link sent to your email.' });
    } catch (err) {
      console.error('[Forgot Password Email Error]:', err);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });

      return res.status(500).json({
        success: false,
        message: 'Could not send reset email. Please try again later or contact support.',
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset password
 * @route   PUT /api/v1/auth/resetpassword/:resettoken
 * @access  Public
 */
exports.resetPassword = async (req, res, next) => {
  try {
    const crypto = require('crypto');
    // Get hashed token
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid token' });
    }

    // Set new password
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
      token,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get public active auth providers & access control settings
 * @route   GET /api/v1/auth/providers
 * @access  Public
 */
exports.getAuthProviders = async (req, res, next) => {
  try {
    const Settings = require('../models/Settings');
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }

    res.status(200).json({
      success: true,
      data: {
        isForceLoginWeb: settings.isForceLoginWeb === true,
        isForceLoginMobile: settings.isForceLoginMobile === true,
        forceLoginMessage: settings.forceLoginMessage || 'Please sign in to continue streaming.',
        google: {
          enabled: !!settings.isGoogleLoginEnabled,
          clientId: settings.googleClientId || '',
        },
        facebook: {
          enabled: !!settings.isFacebookLoginEnabled,
          appId: settings.facebookAppId || '',
        },
        twitter: {
          enabled: !!settings.isTwitterLoginEnabled,
          clientId: settings.twitterClientId || '',
        },
        phone: {
          enabled: !!settings.isPhoneLoginEnabled,
          provider: settings.phoneAuthProvider || 'firebase',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate OAuth authorization URL for social providers
 * @route   GET /api/v1/auth/:provider/url
 * @access  Public
 */
exports.getOAuthUrl = async (req, res, next) => {
  try {
    const { provider } = req.params;
    const { platform } = req.query;
    const isMobile = platform === 'mobile' || platform === 'app';
    const state = isMobile ? 'mobile' : 'web';
    const Settings = require('../models/Settings');
    const settings = await Settings.findOne();
    const origin = `${req.protocol}://${req.get('host')}`;

    if (provider === 'google') {
      if (!settings?.isGoogleLoginEnabled || !settings?.googleClientId) {
        return res.status(400).json({
          success: false,
          message: 'Google Sign-In is not enabled or not configured in Admin Settings.',
        });
      }
      const callback = `${origin}/api/v1/auth/google/callback`;
      const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(settings.googleClientId)}&redirect_uri=${encodeURIComponent(callback)}&response_type=code&scope=openid%20email%20profile&prompt=select_account&state=${encodeURIComponent(state)}`;
      return res.status(200).json({ success: true, url, provider: 'google' });
    }

    if (provider === 'facebook') {
      if (!settings?.isFacebookLoginEnabled || !settings?.facebookAppId) {
        return res.status(400).json({
          success: false,
          message: 'Facebook Login is not enabled or not configured in Admin Settings.',
        });
      }
      const callback = `${origin}/api/v1/auth/facebook/callback`;
      const url = `https://www.facebook.com/v19.0/dialog/oauth?client_id=${encodeURIComponent(settings.facebookAppId)}&redirect_uri=${encodeURIComponent(callback)}&scope=email,public_profile&response_type=code&state=${encodeURIComponent(state)}`;
      return res.status(200).json({ success: true, url, provider: 'facebook' });
    }

    if (provider === 'twitter') {
      if (!settings?.isTwitterLoginEnabled || !settings?.twitterClientId) {
        return res.status(400).json({
          success: false,
          message: 'X (Twitter) Login is not enabled or not configured in Admin Settings.',
        });
      }
      const callback = `${origin}/api/v1/auth/twitter/callback`;
      const url = `https://twitter.com/i/oauth2/authorize?client_id=${encodeURIComponent(settings.twitterClientId)}&redirect_uri=${encodeURIComponent(callback)}&response_type=code&scope=tweet.read%20users.read&state=${encodeURIComponent(state)}&code_challenge=challenge&code_challenge_method=plain`;
      return res.status(200).json({ success: true, url, provider: 'twitter' });
    }

    return res.status(400).json({
      success: false,
      message: `Provider '${provider}' does not support OAuth redirect.`,
    });
  } catch (error) {
    next(error);
  }
};

// Server-side in-memory OTP storage for phone verification
// Map: cleanPhoneNumber -> { code, expiresAt, attempts, lastRequestedAt }
const phoneOtpStore = new Map();

// Periodic cleanup of expired OTPs every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [phone, record] of phoneOtpStore.entries()) {
    if (record.expiresAt < now) {
      phoneOtpStore.delete(phone);
    }
  }
}, 5 * 60 * 1000).unref();

/**
 * @desc    Request SMS OTP verification code
 * @route   POST /api/v1/auth/phone/send-otp
 * @access  Public
 */
exports.sendPhoneOtp = async (req, res, next) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber || phoneNumber.trim().length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid phone number with country code (e.g. +1234567890).',
      });
    }

    const Settings = require('../models/Settings');
    const settings = await Settings.findOne();
    if (!settings?.isPhoneLoginEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Phone Authentication is disabled by administrator.',
      });
    }

    const cleanPhone = phoneNumber.replace(/[^0-9+]/g, '');

    // Rate-limiting: prevent requesting OTP more than once per 60 seconds
    const existingRecord = phoneOtpStore.get(cleanPhone);
    const now = Date.now();
    if (existingRecord && now - existingRecord.lastRequestedAt < 60 * 1000) {
      const waitSeconds = Math.ceil((60 * 1000 - (now - existingRecord.lastRequestedAt)) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSeconds} seconds before requesting a new verification code.`,
      });
    }

    // Generate cryptographic 6-digit OTP
    const otpCode = crypto.randomInt(100000, 999999).toString();

    // Store in-memory with 5-minute expiration
    phoneOtpStore.set(cleanPhone, {
      code: otpCode,
      expiresAt: now + 5 * 60 * 1000,
      attempts: 0,
      lastRequestedAt: now,
    });

    // Real SMS dispatch via Twilio Messages API
    const accountSid = settings.twilioAccountSid || process.env.TWILIO_ACCOUNT_SID;
    const authToken = settings.twilioAuthToken || process.env.TWILIO_AUTH_TOKEN;
    const fromPhone = settings.twilioPhoneNumber || settings.twilioServiceSid || process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !fromPhone) {
      return res.status(503).json({
        success: false,
        message: 'SMS verification service is temporarily unavailable. Please try again later.',
      });
    }

    try {
      const axios = require('axios');
      const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
      const postParams = new URLSearchParams({
        To: cleanPhone,
        From: fromPhone,
        Body: `Your ${settings.siteName || 'Dramora'} verification code is: ${otpCode}. Valid for 5 minutes. Do not share this code.`,
      });

      await axios.post(twilioUrl, postParams.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
        },
        timeout: 10000,
      });
      console.log(`[SMS Service] Dispatched verification code SMS to ${cleanPhone}`);
    } catch (smsErr) {
      console.error('[Twilio SMS Error]:', smsErr.response?.data || smsErr.message);
      return res.status(502).json({
        success: false,
        message: 'Failed to deliver SMS verification code. Please check phone number format.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Verification code sent successfully to your phone number.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate or register via Social Login (Google, Facebook, Twitter)
 * @route   POST /api/v1/auth/social
 * @access  Public
 */
exports.socialLogin = async (req, res, next) => {
  try {
    const { provider, socialId, email, name, avatar, accessToken, idToken } = req.body;

    if (!provider || !['google', 'facebook', 'twitter'].includes(provider)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or unsupported social provider. Supported: google, facebook, twitter.',
      });
    }

    const Settings = require('../models/Settings');
    const settings = await Settings.findOne();

    // Verify provider is active in admin configuration
    if (provider === 'google') {
      if (!settings?.isGoogleLoginEnabled || !settings?.googleClientId) {
        return res.status(400).json({
          success: false,
          message: 'Google Sign-In is not enabled or credentials not configured in Admin Settings.',
        });
      }
    } else if (provider === 'facebook') {
      if (!settings?.isFacebookLoginEnabled || !settings?.facebookAppId) {
        return res.status(400).json({
          success: false,
          message: 'Facebook Login is not enabled or credentials not configured in Admin Settings.',
        });
      }
    } else if (provider === 'twitter') {
      if (!settings?.isTwitterLoginEnabled || !settings?.twitterClientId) {
        return res.status(400).json({
          success: false,
          message: 'X (Twitter) Login is not enabled or credentials not configured in Admin Settings.',
        });
      }
    }

    const tokenToVerify = accessToken || idToken;
    if (!tokenToVerify) {
      return res.status(401).json({
        success: false,
        message: `Valid OAuth token from ${provider} is required.`,
      });
    }

    let verifiedSocialId = null;
    let verifiedEmail = null;
    let verifiedName = name || null;
    let verifiedAvatar = avatar || null;

    // Cryptographic verification with OAuth provider
    try {
      if (provider === 'facebook') {
        // Validate Facebook Token was issued specifically for our App
        const configuredFbAppId = (settings.facebookAppId || process.env.FACEBOOK_APP_ID || '').trim();
        if (configuredFbAppId) {
          const fbAppRes = await fetch(`https://graph.facebook.com/app?access_token=${encodeURIComponent(tokenToVerify)}`);
          const fbAppData = await fbAppRes.json();
          if (fbAppData.error || (fbAppData.id && fbAppData.id.toString() !== configuredFbAppId)) {
            return res.status(401).json({
              success: false,
              message: 'Invalid or unauthorized Facebook authentication token.',
            });
          }
        }

        const fbRes = await fetch(`https://graph.facebook.com/me?access_token=${encodeURIComponent(tokenToVerify)}&fields=id,name,email,picture.width(200)`);
        const fbData = await fbRes.json();
        if (fbData.error || !fbData.id) {
          return res.status(401).json({ success: false, message: 'Invalid or expired Facebook token.' });
        }
        verifiedSocialId = fbData.id;
        verifiedName = fbData.name || verifiedName;
        verifiedEmail = fbData.email ? fbData.email.toLowerCase().trim() : null;
        verifiedAvatar = fbData.picture?.data?.url || verifiedAvatar;
      } else if (provider === 'google') {
        const configuredGoogleClientIds = [
          settings.googleClientId,
          process.env.GOOGLE_CLIENT_ID,
          process.env.GOOGLE_CLIENT_ID_ANDROID,
          process.env.GOOGLE_CLIENT_ID_IOS,
        ].filter(Boolean).map(id => id.trim());

        if (idToken) {
          const gRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
          const gData = await gRes.json();
          if (gData.error_description || !gData.sub) {
            return res.status(401).json({ success: false, message: 'Invalid or expired Google ID token.' });
          }

          // Validate token audience against configured Google Client IDs
          if (configuredGoogleClientIds.length > 0) {
            const tokenAud = gData.aud || gData.azp;
            const matchesAudience = configuredGoogleClientIds.some((cid) =>
              cid.split(',').map(c => c.trim()).includes(tokenAud)
            );
            if (!matchesAudience) {
              return res.status(401).json({
                success: false,
                message: 'Invalid or unauthorized Google token.',
              });
            }
          }

          verifiedSocialId = gData.sub;
          verifiedName = gData.name || verifiedName;
          verifiedEmail = gData.email ? gData.email.toLowerCase().trim() : null;
          verifiedAvatar = gData.picture || verifiedAvatar;
        } else {
          // If access token is used, verify tokeninfo audience
          const gTokenInfoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(tokenToVerify)}`);
          const gTokenInfo = await gTokenInfoRes.json();
          if (gTokenInfo.error || !gTokenInfo.issued_to) {
            return res.status(401).json({ success: false, message: 'Invalid or expired Google access token.' });
          }

          if (configuredGoogleClientIds.length > 0) {
            const tokenAud = gTokenInfo.issued_to || gTokenInfo.audience;
            const matchesAudience = configuredGoogleClientIds.some((cid) =>
              cid.split(',').map(c => c.trim()).includes(tokenAud)
            );
            if (!matchesAudience) {
              return res.status(401).json({
                success: false,
                message: 'Invalid or unauthorized Google access token.',
              });
            }
          }

          const gRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${tokenToVerify}` },
          });
          const gData = await gRes.json();
          if (gData.error || !gData.id) {
            return res.status(401).json({ success: false, message: 'Failed to retrieve Google user profile.' });
          }
          verifiedSocialId = gData.id;
          verifiedName = gData.name || verifiedName;
          verifiedEmail = gData.email ? gData.email.toLowerCase().trim() : null;
          verifiedAvatar = gData.picture || verifiedAvatar;
        }
      } else if (provider === 'twitter') {
        const twRes = await fetch('https://api.twitter.com/2/users/me?user.fields=profile_image_url', {
          headers: { Authorization: `Bearer ${tokenToVerify}` },
        });
        const twData = await twRes.json();
        if (!twData?.data?.id) {
          return res.status(401).json({ success: false, message: 'Invalid or expired X (Twitter) token.' });
        }
        verifiedSocialId = twData.data.id;
        verifiedName = twData.data.name || verifiedName;
        verifiedAvatar = twData.data.profile_image_url || verifiedAvatar;
      }
    } catch (tokenErr) {
      console.error(`[OAuth Verification Error - ${provider}]:`, tokenErr.message);
      return res.status(401).json({ success: false, message: `Failed to verify credentials with ${provider}.` });
    }

    if (!verifiedSocialId) {
      return res.status(401).json({ success: false, message: 'Authentication failed. Provider did not return a valid user identity.' });
    }

    const safeEmail = verifiedEmail || `${provider}_${verifiedSocialId}@auth.local`;

    // Locate existing account by provider identity
    let user = await User.findOne({ socialId: verifiedSocialId, authProvider: provider });

    // Prevent linking to an existing account without explicit verification
    if (!user && verifiedEmail) {
      const existingEmailUser = await User.findOne({ email: safeEmail }).select('+password');
      if (existingEmailUser) {
        if (existingEmailUser.authProvider === 'local' || existingEmailUser.password) {
          return res.status(400).json({
            success: false,
            message: 'An account with this email address already exists. Please sign in using your email and password.',
          });
        }
        if (existingEmailUser.authProvider && existingEmailUser.authProvider !== provider) {
          return res.status(400).json({
            success: false,
            message: `This email is already associated with an account registered via ${existingEmailUser.authProvider}. Please sign in using ${existingEmailUser.authProvider}.`,
          });
        }
      }
    }

    if (user) {
      // Administrative accounts cannot be accessed via social login
      if (user.role === 'admin' || user.isSuperAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Administrative accounts cannot be accessed via social login. Please sign in using standard administrator credentials.',
        });
      }

      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Account is deactivated. Please contact support.',
        });
      }

      if (!user.socialId) {
        user.socialId = verifiedSocialId;
        user.authProvider = provider;
        await user.save();
      }
    } else {
      // Create new user account
      user = await User.create({
        name: verifiedName || `${provider.charAt(0).toUpperCase() + provider.slice(1)} User`,
        email: safeEmail,
        authProvider: provider,
        socialId: verifiedSocialId,
        avatar: verifiedAvatar || '/uploads/images/avatars/avatar-1.svg',
        role: 'user',
        isSuperAdmin: false,
      });
    }

    const sessionInfo = await registerUserDeviceSession(user, req);

    if (sessionInfo && sessionInfo.error === 'DEVICE_LIMIT_REACHED') {
      return res.status(403).json({
        success: false,
        deviceLimitReached: true,
        maxScreens: sessionInfo.maxScreens,
        activeDevices: sessionInfo.activeDevices,
        message: `Device screen limit reached. Your plan allows ${sessionInfo.maxScreens} simultaneous screen(s). Please disconnect an active device to continue.`,
      });
    }

    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: `Signed in successfully with ${provider}`,
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        preferredLanguage: user.preferredLanguage || 'en',
        authProvider: user.authProvider,
        session: sessionInfo,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Phone OTP verification and login
 * @route   POST /api/v1/auth/phone
 * @access  Public
 */
exports.phoneLogin = async (req, res, next) => {
  try {
    const { phoneNumber, otpCode, name } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required',
      });
    }

    const Settings = require('../models/Settings');
    const settings = await Settings.findOne();
    if (!settings?.isPhoneLoginEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Phone Authentication is disabled by administrator.',
      });
    }

    if (!otpCode || otpCode.trim().length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid OTP verification code.',
      });
    }

    const cleanPhone = phoneNumber.replace(/[^0-9+]/g, '');

    // Server-side OTP validation against phoneOtpStore
    const record = phoneOtpStore.get(cleanPhone);
    if (!record) {
      return res.status(400).json({
        success: false,
        message: 'No verification code was requested for this phone number or the code has expired.',
      });
    }

    if (Date.now() > record.expiresAt) {
      phoneOtpStore.delete(cleanPhone);
      return res.status(400).json({
        success: false,
        message: 'The verification code has expired. Please request a new code.',
      });
    }

    record.attempts = (record.attempts || 0) + 1;
    if (record.attempts > 5) {
      phoneOtpStore.delete(cleanPhone);
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. Please request a new verification code.',
      });
    }

    if (record.code !== otpCode.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code. Please check and try again.',
      });
    }

    // OTP successfully verified - invalidate immediately to prevent replay
    phoneOtpStore.delete(cleanPhone);

    const virtualEmail = `phone_${cleanPhone.replace('+', '')}@dramora.auth`;

    let user = await User.findOne({ phoneNumber: cleanPhone });
    if (!user) {
      user = await User.findOne({ email: virtualEmail });
    }

    if (user) {
      // Administrative accounts cannot be accessed via phone login
      if (user.role === 'admin' || user.isSuperAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Administrative accounts cannot be accessed via phone authentication.',
        });
      }

      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          message: 'Account is deactivated.',
        });
      }
    } else {
      // New users created via phone authentication default to standard role
      user = await User.create({
        name: name || `User ${cleanPhone.slice(-4)}`,
        email: virtualEmail,
        phoneNumber: cleanPhone,
        authProvider: 'phone',
        role: 'user',
        isSuperAdmin: false,
      });
    }

    const sessionInfo = await registerUserDeviceSession(user, req);

    if (sessionInfo && sessionInfo.error === 'DEVICE_LIMIT_REACHED') {
      return res.status(403).json({
        success: false,
        deviceLimitReached: true,
        maxScreens: sessionInfo.maxScreens,
        activeDevices: sessionInfo.activeDevices,
        message: `Device screen limit reached. Your plan allows ${sessionInfo.maxScreens} simultaneous screen(s). Please disconnect an active device to continue.`,
      });
    }

    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      message: 'Signed in successfully via phone verification',
      token,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        avatar: user.avatar,
        preferredLanguage: user.preferredLanguage || 'en',
        session: sessionInfo,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.oauthCallback = async (req, res) => {
  const { provider } = req.params;
  const { code, error, error_description, state } = req.query;
  const isMobile = (state && state.startsWith('mobile')) || req.query.platform === 'mobile';
  const Settings = require('../models/Settings');
  const settings = await Settings.findOne();
  const siteUrl = settings?.siteUrl?.replace(/\/$/, '') || `${req.protocol}://${req.get('host')}`;
  const origin = `${req.protocol}://${req.get('host')}`;

  if (error) {
    const errMsg = error_description || error;
    if (isMobile) {
      return res.redirect(`dramora://login-callback?error=${encodeURIComponent(errMsg)}`);
    }
    return res.redirect(`${siteUrl}/login?error=${encodeURIComponent(errMsg)}`);
  }

  if (!code) {
    if (isMobile) {
      return res.redirect('dramora://login-callback?error=Missing+authorization+code');
    }
    return res.redirect(`${siteUrl}/login?error=Missing+authorization+code`);
  }

  try {
    let socialId = null;
    let name = null;
    let email = null;
    let avatar = null;

    if (provider === 'facebook') {
      const redirectUri = `${origin}/api/v1/auth/facebook/callback`;
      const tokenUrl = `https://graph.facebook.com/v19.0/oauth/access_token?client_id=${settings.facebookAppId}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${settings.facebookAppSecret}&code=${encodeURIComponent(code)}`;
      const tokenRes = await fetch(tokenUrl);
      const tokenData = await tokenRes.json();

      if (tokenData.access_token) {
        const userRes = await fetch(`https://graph.facebook.com/me?access_token=${tokenData.access_token}&fields=id,name,email,picture.width(200)`);
        const userData = await userRes.json();
        socialId = userData.id;
        name = userData.name;
        email = userData.email;
        avatar = userData.picture?.data?.url;
      }
    } else if (provider === 'google') {
      const redirectUri = `${origin}/api/v1/auth/google/callback`;
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: settings.googleClientId,
          client_secret: settings.googleClientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      const tokenData = await tokenRes.json();

      if (tokenData.access_token) {
        const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const userData = await userRes.json();
        socialId = userData.id;
        name = userData.name;
        email = userData.email;
        avatar = userData.picture;
      }
    } else if (provider === 'twitter') {
      const redirectUri = `${origin}/api/v1/auth/twitter/callback`;
      const basicAuth = Buffer.from(`${settings.twitterClientId}:${settings.twitterClientSecret}`).toString('base64');
      const tokenRes = await fetch('https://api.twitter.com/2/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${basicAuth}`,
        },
        body: new URLSearchParams({
          code,
          grant_type: 'authorization_code',
          client_id: settings.twitterClientId,
          redirect_uri: redirectUri,
          code_verifier: 'challenge',
        }),
      });
      const tokenData = await tokenRes.json();

      if (tokenData.access_token) {
        const userRes = await fetch('https://api.twitter.com/2/users/me?user.fields=profile_image_url', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        const userData = await userRes.json();
        if (userData?.data) {
          socialId = userData.data.id;
          name = userData.data.name || userData.data.username;
          email = `${userData.data.username || socialId}@twitter.local`;
          avatar = userData.data.profile_image_url;
        }
      }
    }

    if (!socialId) {
      if (isMobile) {
        return res.redirect('dramora://login-callback?error=Failed+to+exchange+OAuth+credentials');
      }
      return res.redirect(`${siteUrl}/login?error=Failed+to+exchange+OAuth+credentials`);
    }

    const safeEmail = email ? email.toLowerCase().trim() : `${provider}_${socialId}@auth.local`;
    let user = await User.findOne({ socialId, authProvider: provider });
    if (!user && email) {
      user = await User.findOne({ email: safeEmail });
    }

    if (!user) {
      const userCount = await User.countDocuments();
      user = await User.create({
        name: name || `${provider.toUpperCase()} User`,
        email: safeEmail,
        authProvider: provider,
        socialId,
        avatar: avatar || '/uploads/images/avatars/avatar-1.svg',
        role: userCount === 0 ? 'admin' : 'user',
      });
    }

    await registerUserDeviceSession(user, req);
    const jwtToken = user.getSignedJwtToken();

    if (isMobile) {
      return res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Dramora - Authentication Successful</title>
  <style>
    * { box-sizing: border-box; }
    body {
      background: #0b0d13;
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 24px;
      text-align: center;
    }
    .card {
      background: #141721;
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 24px;
      padding: 40px 28px;
      max-width: 420px;
      width: 100%;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
    }
    .icon-badge {
      width: 64px;
      height: 64px;
      border-radius: 20px;
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid rgba(16, 185, 129, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 20px;
      color: #10b981;
      font-size: 28px;
      font-weight: bold;
    }
    h1 {
      font-size: 20px;
      font-weight: 800;
      margin: 0 0 8px;
      letter-spacing: -0.5px;
    }
    p {
      font-size: 13px;
      color: #94a3b8;
      line-height: 1.5;
      margin: 0 0 28px;
    }
    .btn-primary {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: 14px 20px;
      background: #0ea5e9;
      color: #ffffff;
      text-decoration: none;
      font-size: 14px;
      font-weight: 700;
      border-radius: 14px;
      box-shadow: 0 10px 25px -5px rgba(14, 165, 233, 0.5);
      margin-bottom: 12px;
    }
    .btn-secondary {
      display: block;
      color: #64748b;
      text-decoration: none;
      font-size: 12px;
      margin-top: 14px;
    }
    .spinner {
      display: inline-block;
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin-right: 8px;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
  <script>
    var token = "${jwtToken}";
    var appUrl = "dramora://login-callback?token=" + encodeURIComponent(token);
    function openApp() {
      window.location.href = appUrl;
    }
    window.onload = function() {
      openApp();
      setTimeout(openApp, 500);
    };
  </script>
</head>
<body>
  <div class="card">
    <div class="icon-badge">✓</div>
    <h1>Authentication Successful!</h1>
    <p>Opening Dramora mobile app automatically...</p>
    <a href="dramora://login-callback?token=${jwtToken}" class="btn-primary">
      <span class="spinner"></span>
      Open in Dramora App
    </a>
    <a href="${siteUrl}/login?token=${jwtToken}" class="btn-secondary">
      Or continue in web browser →
    </a>
  </div>
</body>
</html>`);
    }

    return res.redirect(`${siteUrl}/login?token=${jwtToken}`);
  } catch (err) {
    if (isMobile) {
      return res.redirect(`dramora://login-callback?error=${encodeURIComponent(err.message || 'OAuth error')}`);
    }
    return res.redirect(`${siteUrl}/login?error=${encodeURIComponent(err.message || 'OAuth error')}`);
  }
};
