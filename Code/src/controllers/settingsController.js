const Settings = require('../models/Settings');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Filter out sensitive server credentials using a strict ALLOWLIST.
 * Only returns client-safe, public configuration.
 */
function sanitizePublicSettings(settingsDoc) {
  if (!settingsDoc) return {};
  const s = settingsDoc.toObject ? settingsDoc.toObject() : { ...settingsDoc };

  return {
    _id: s._id,
    siteName: s.siteName || 'Dramora',
    siteDescription: s.siteDescription || '',
    siteUrl: s.siteUrl || '',
    contactEmail: s.contactEmail || '',
    logoUrl: s.logoUrl || '',
    faviconUrl: s.faviconUrl || '',
    currency: s.currency || 'USD',
    currencySymbol: s.currencySymbol || '$',
    footerCopyright: s.footerCopyright || '',
    defaultLanguage: s.defaultLanguage || 'en',
    urlSlugMode: s.urlSlugMode || 'slug',

    // Platform features
    isShortDramasEnabled: s.isShortDramasEnabled !== false,
    isVipUpgradeBannerEnabled: s.isVipUpgradeBannerEnabled !== false,
    isVipHeaderBadgeEnabled: s.isVipHeaderBadgeEnabled !== false,
    freePlanConfig: s.freePlanConfig || { maxScreens: 1 },
    maxShortAdsPerDay: s.maxShortAdsPerDay || 5,
    defaultShortDramaCoinPrice: s.defaultShortDramaCoinPrice || 10,
    freeEpisodesCount: s.freeEpisodesCount || 3,

    // Public OAuth Client IDs
    isGoogleLoginEnabled: !!s.isGoogleLoginEnabled,
    googleClientId: s.googleClientId || '',
    isFacebookLoginEnabled: !!s.isFacebookLoginEnabled,
    facebookAppId: s.facebookAppId || '',
    isTwitterLoginEnabled: !!s.isTwitterLoginEnabled,
    twitterClientId: s.twitterClientId || '',
    isAppleLoginEnabled: !!s.isAppleLoginEnabled,
    appleClientId: s.appleClientId || '',
    isPhoneLoginEnabled: !!s.isPhoneLoginEnabled,

    // Public Payment Gateways
    isStripeEnabled: !!s.isStripeEnabled,
    stripePublishableKey: s.stripePublishableKey || s.stripePublicKey || '',
    stripePublicKey: s.stripePublishableKey || s.stripePublicKey || '',
    isPaypalEnabled: !!s.isPaypalEnabled,
    paypalClientId: s.paypalClientId || '',
    paypalMode: s.paypalMode || 'sandbox',
    isApplePayEnabled: !!s.isApplePayEnabled,
    applePayMerchantId: s.applePayMerchantId || '',
    isGooglePayEnabled: !!s.isGooglePayEnabled,
    googlePayMerchantId: s.googlePayMerchantId || '',
    isOfflinePaymentEnabled: s.isOfflinePaymentEnabled !== false,
    manualPaymentMethods: (s.manualPaymentMethods || []).filter((m) => m.isActive !== false),

    // Mobile App Public Config
    isForceLoginMobile: s.isForceLoginMobile === true,
    forceLoginMessage: s.forceLoginMessage || 'Please sign in to continue streaming.',
    androidPrivacyPolicy: s.androidPrivacyPolicy || '',
    iosPrivacyPolicy: s.iosPrivacyPolicy || '',
    androidTermsOfService: s.androidTermsOfService || '',
    iosTermsOfService: s.iosTermsOfService || '',
    androidRateUsLink: s.androidRateUsLink || '',
    iosRateUsLink: s.iosRateUsLink || '',
    androidUpdateLink: s.androidUpdateLink || '',
    iosUpdateLink: s.iosUpdateLink || '',
    androidVersionCode: s.androidVersionCode || 1,
    iosVersionCode: s.iosVersionCode || 1,
    androidVersionName: s.androidVersionName || '1.0.0',
    iosVersionName: s.iosVersionName || '1.0.0',

    // Mobile Ads Public Units
    isAndroidAdsEnabled: s.isAndroidAdsEnabled !== false,
    isIosAdsEnabled: s.isIosAdsEnabled !== false,
    androidAdmobAppId: s.androidAdmobAppId || '',
    iosAdmobAppId: s.iosAdmobAppId || '',
    androidBannerAdId: s.androidBannerAdId || '',
    iosBannerAdId: s.iosBannerAdId || '',
    androidInterstitialAdId: s.androidInterstitialAdId || '',
    iosInterstitialAdId: s.iosInterstitialAdId || '',
    androidRewardedAdId: s.androidRewardedAdId || '',
    iosRewardedAdId: s.iosRewardedAdId || '',
    androidInterstitialInterval: s.androidInterstitialInterval || 3,
    iosInterstitialInterval: s.iosInterstitialInterval || 3,

    // OneSignal Public App ID
    oneSignalAppId: s.oneSignalAppId || '',

    // WhatsApp Widget
    whatsappSupportNumber: s.whatsappSupportNumber || '',
    whatsappSupportMessage: s.whatsappSupportMessage || '',

    // Custom Pages (slug, title, content)
    customPages: Array.isArray(s.customPages)
      ? s.customPages.map((p) => ({
          title: p.title,
          slug: p.slug,
          content: p.content,
          isActive: p.isActive !== false,
        }))
      : [],

    // Public Recaptcha (siteKey & enabled flags)
    recaptcha: {
      enabled: !!s.recaptcha?.enabled,
      siteKey: s.recaptcha?.siteKey || '',
      version: s.recaptcha?.version || 'v2',
      showOnLogin: s.recaptcha?.showOnLogin !== false,
      showOnRegister: s.recaptcha?.showOnRegister !== false,
      showOnForgotPassword: s.recaptcha?.showOnForgotPassword !== false,
    },

    // Video Protection player flags
    videoProtection: {
      enabled: s.videoProtection?.enabled !== false,
      blockDirectAccess: s.videoProtection?.blockDirectAccess !== false,
      disableDevTools: !!s.videoProtection?.disableDevTools,
      showWatermark: !!s.videoProtection?.showWatermark,
      watermarkText: s.videoProtection?.watermarkText || '',
    },

    // Storage provider
    storage: {
      activeProvider: s.storage?.activeProvider || 'local',
    },
  };
}

/**
 * @desc    Get Settings
 *          - If requested by an authenticated Admin: returns full configuration
 *          - If requested publicly / unauthenticated: returns allowlisted public settings
 * @route   GET /api/v1/settings
 * @access  Public / Admin
 */
exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }

    // Check if requester is an authenticated Admin
    let isAdmin = req.user && req.user.role === 'admin';
    if (!isAdmin && req.headers.authorization?.startsWith('Bearer ')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        if (token && process.env.JWT_SECRET) {
          const decoded = jwt.verify(token, process.env.JWT_SECRET);
          const user = await User.findById(decoded.id);
          if (user && user.role === 'admin') {
            isAdmin = true;
          }
        }
      } catch (_) {}
    }

    if (isAdmin) {
      return res.status(200).json({ success: true, data: settings });
    }

    // Return allowlisted public settings
    const publicData = sanitizePublicSettings(settings);
    res.status(200).json({ success: true, data: publicData });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Settings (Admin only)
 * @route   PUT /api/v1/settings
 * @access  Private (Admin with 'settings' permission)
 */
exports.updateSettings = async (req, res, next) => {
  try {
    const updateData = { ...req.body };
    delete updateData._id;
    delete updateData.__v;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create(updateData);
    } else {
      settings = await Settings.findByIdAndUpdate(
        settings._id,
        { $set: updateData },
        { new: true, runValidators: false }
      );
    }
    res.status(200).json({ success: true, message: 'Settings updated successfully', data: settings });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Public Mobile Configuration for Flutter Mobile & TV App
 *          Returns only public flags, public payment keys, and public client IDs
 * @route   GET /api/v1/settings/mobile-config
 * @access  Public
 */
exports.getMobileConfig = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }

    res.status(200).json({
      success: true,
      data: {
        siteName: settings.siteName,
        siteUrl: settings.siteUrl,
        currency: settings.currency,
        currencySymbol: settings.currencySymbol,
        isShortDramasEnabled: settings.isShortDramasEnabled !== false,
        maxShortAdsPerDay: settings.maxShortAdsPerDay || 5,
        isForceLoginMobile: settings.isForceLoginMobile === true,
        isVipUpgradeBannerEnabled: settings.isVipUpgradeBannerEnabled !== false,
        isVipHeaderBadgeEnabled: settings.isVipHeaderBadgeEnabled !== false,
        forceLoginMessage: settings.forceLoginMessage || 'Please sign in to your account to continue streaming.',
        features: {
          isVipUpgradeBannerEnabled: settings.isVipUpgradeBannerEnabled !== false,
          isVipHeaderBadgeEnabled: settings.isVipHeaderBadgeEnabled !== false,
          isWhatsappSupportEnabled: !!settings.isWhatsappSupportEnabled,
          isForceLogin: settings.isForceLoginMobile === true,
          forceLoginMessage: settings.forceLoginMessage || 'Please sign in to your account to continue streaming.',
        },
        socialLogins: {
          isGoogleEnabled: !!settings.isGoogleLoginEnabled,
          googleClientId: settings.googleClientId || '',
          isFacebookEnabled: !!settings.isFacebookLoginEnabled,
          facebookAppId: settings.facebookAppId || '',
          isTwitterEnabled: !!settings.isTwitterLoginEnabled,
          twitterClientId: settings.twitterClientId || '',
          isAppleEnabled: !!settings.isAppleLoginEnabled,
          appleClientId: settings.appleClientId || '',
          isPhoneEnabled: !!settings.isPhoneLoginEnabled,
        },
        payments: {
          isStripeEnabled: !!settings.isStripeEnabled,
          stripePublicKey: settings.stripePublishableKey || settings.stripePublicKey || '',
          isPaypalEnabled: !!settings.isPaypalEnabled,
          paypalClientId: settings.paypalClientId || '',
          paypalMode: settings.paypalMode || 'sandbox',
          isApplePayEnabled: !!settings.isApplePayEnabled,
          applePayMerchantId: settings.applePayMerchantId || '',
          isGooglePayEnabled: !!settings.isGooglePayEnabled,
          googlePayMerchantId: settings.googlePayMerchantId || '',
          isOfflinePaymentEnabled: settings.isOfflinePaymentEnabled !== false,
          manualPaymentMethods: (settings.manualPaymentMethods || []).filter((m) => m.isActive !== false),
          isTestMode: !!settings.isPaymentTestMode,
        },
        android: {
          privacyPolicy: settings.androidPrivacyPolicy,
          termsOfService: settings.androidTermsOfService,
          rateUsLink: settings.androidRateUsLink,
          updateLink: settings.androidUpdateLink,
          versionCode: settings.androidVersionCode,
          versionName: settings.androidVersionName,
          isAdsEnabled: settings.isAndroidAdsEnabled !== false,
          admobAppId: settings.androidAdmobAppId || 'ca-app-pub-3940256099942544~3347511713',
          bannerAdId: settings.androidBannerAdId || 'ca-app-pub-3940256099942544/6300978111',
          interstitialAdId: settings.androidInterstitialAdId || 'ca-app-pub-3940256099942544/1033173712',
          rewardedAdId: settings.androidRewardedAdId || 'ca-app-pub-3940256099942544/5224354917',
          interstitialInterval: settings.androidInterstitialInterval || 3,
        },
        ios: {
          privacyPolicy: settings.iosPrivacyPolicy,
          termsOfService: settings.iosTermsOfService,
          rateUsLink: settings.iosRateUsLink,
          updateLink: settings.iosUpdateLink,
          versionCode: settings.iosVersionCode,
          versionName: settings.iosVersionName,
          isAdsEnabled: settings.isIosAdsEnabled !== false,
          admobAppId: settings.iosAdmobAppId || 'ca-app-pub-3940256099942544~1458602516',
          bannerAdId: settings.iosBannerAdId || 'ca-app-pub-3940256099942544/2934735716',
          interstitialAdId: settings.iosInterstitialAdId || 'ca-app-pub-3940256099942544/4411468910',
          rewardedAdId: settings.iosRewardedAdId || 'ca-app-pub-3940256099942544/1712485313',
          interstitialInterval: settings.iosInterstitialInterval || 3,
        },
        oneSignalAppId: settings.oneSignalAppId || '',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate new random API Access Key (Admin only)
 */
exports.generateApiKey = async (req, res, next) => {
  try {
    const crypto = require('crypto');
    const randomHex = crypto.randomBytes(8).toString('hex');
    const newKey = `dramora_${randomHex}`;

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({ apiAccessKey: newKey });
    } else {
      settings.apiAccessKey = newKey;
      await settings.save();
    }

    res.status(200).json({
      success: true,
      message: 'New API Access Key generated',
      apiAccessKey: newKey,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Dispatch Test Email (Admin only)
 */
exports.sendTestEmail = async (req, res, next) => {
  try {
    const sendEmail = require('../utils/sendEmail');
    const { toEmail, customSettings } = req.body || {};
    let settings = await Settings.findOne();

    const effectiveSettings = customSettings
      ? { ...(settings?.toObject ? settings.toObject() : settings || {}), ...customSettings }
      : settings;

    const recipient = toEmail || effectiveSettings?.smtpFromEmail || process.env.FROM_EMAIL || 'test@example.com';

    await sendEmail({
      email: recipient,
      subject: `[TEST] ${effectiveSettings?.siteName || 'Dramora'} Mail Dispatcher Confirmation`,
      message: `Hello! This is a test email sent from your ${effectiveSettings?.siteName || 'Dramora'} platform to verify that your email configuration (${(effectiveSettings?.emailDriver || 'SMTP').toUpperCase()}) is working properly.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 28px; background-color: #141414; color: #ffffff; border-radius: 16px; max-width: 560px; margin: 20px auto; border: 1px solid #2a2a2a;">
          <h1 style="color: #0ea5e9; margin: 0 0 16px; font-size: 22px; font-weight: 800;">Dramora</h1>
          <h3 style="color: #ffffff; margin: 0 0 12px; font-size: 17px;">Email Dispatcher Test Successful!</h3>
          <p style="font-size: 14px; color: #a1a1aa; line-height: 1.6; margin: 0 0 20px;">
            Your email delivery system (<strong>${(effectiveSettings?.emailDriver || 'SMTP').toUpperCase()}</strong>) is properly connected and functioning.
          </p>
          <div style="background-color: #1f1f23; padding: 14px 18px; border-radius: 10px; margin-bottom: 20px; border-left: 4px solid #0ea5e9;">
            <p style="margin: 0 0 6px; font-size: 13px; color: #d4d4d8;"><strong>Delivery Method:</strong> ${(effectiveSettings?.emailDriver || 'SMTP').toUpperCase()}</p>
            <p style="margin: 0 0 6px; font-size: 13px; color: #d4d4d8;"><strong>Sender:</strong> ${effectiveSettings?.smtpFromName || 'Dramora'} &lt;${effectiveSettings?.smtpFromEmail || 'system'}&gt;</p>
            <p style="margin: 0; font-size: 13px; color: #d4d4d8;"><strong>Recipient:</strong> ${recipient}</p>
          </div>
          <p style="font-size: 12px; color: #71717a; margin: 0; border-top: 1px solid #27272a; padding-top: 16px;">
            This automated test message was generated from Dramora Admin Panel &gt; Settings &gt; Email &amp; SMTP.
          </p>
        </div>
      `,
      customSettings: effectiveSettings,
    });

    res.status(200).json({
      success: true,
      message: `Test email sent successfully to ${recipient}`,
    });
  } catch (error) {
    console.error('[SendTestEmail Error]:', error.message);
    res.status(400).json({
      success: false,
      message: `Failed to dispatch test email: ${error.message}`,
    });
  }
};
