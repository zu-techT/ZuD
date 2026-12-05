const mongoose = require('mongoose');
const crypto = require('crypto');

const SettingsSchema = new mongoose.Schema(
  {
    // General & Branding
    siteName: {
      type: String,
      default: 'Dramora',
    },
    siteDescription: {
      type: String,
      default: 'Stream Unlimited Short Dramas, Movies & TV Shows in 4K Ultra HD',
    },
    siteUrl: {
      type: String,
      default: 'http://localhost:5000',
    },
    contactEmail: {
      type: String,
      default: 'support@dramora.stream',
    },
    logoUrl: {
      type: String,
      default: '',
    },
    faviconUrl: {
      type: String,
      default: '',
    },
    currency: {
      type: String,
      default: 'USD',
    },
    currencySymbol: {
      type: String,
      default: '$',
    },
    footerCopyright: {
      type: String,
      default: '© 2026 Dramora Stream. All rights reserved. World-Class Video Streaming CMS.',
    },
    defaultLanguage: {
      type: String,
      default: 'en',
    },
    urlSlugMode: {
      type: String,
      enum: ['slug', 'id'],
      default: 'slug',
    },

    // Performance & Optimization Settings
    enableGzip: {
      type: Boolean,
      default: true,
    },
    enableBrowserCache: {
      type: Boolean,
      default: true,
    },
    staticCacheDays: {
      type: Number,
      default: 30,
    },
    enableWebpConvert: {
      type: Boolean,
      default: true,
    },
    enableApiQueryCache: {
      type: Boolean,
      default: true,
    },
    apiCacheTtlSeconds: {
      type: Number,
      default: 120,
    },
    enableLazyLoading: {
      type: Boolean,
      default: true,
    },

    // SEO & Metadata
    metaTitle: {
      type: String,
      default: 'Dramora - Watch Short Dramas, Movies & TV Shows Online in 4K UHD',
    },
    metaDescription: {
      type: String,
      default: 'Stream thousands of trending vertical short dramas, blockbuster movies, and full TV series seasons.',
    },
    metaKeywords: {
      type: String,
      default: 'short drama, reels, streaming, movies, watch online, tv shows, cinema',
    },
    googleAnalyticsId: {
      type: String,
      default: '',
    },
    ogImageUrl: {
      type: String,
      default: '',
    },
    robotsTxtContent: {
      type: String,
      default: '', // If empty, server.js falls back to default
    },

    // Email & SMTP Configuration
    emailDriver: {
      type: String,
      enum: ['smtp', 'sendmail'],
      default: 'smtp',
    },
    smtpHost: {
      type: String,
      default: 'smtp.mailgun.org',
    },
    smtpPort: {
      type: Number,
      default: 587,
    },
    smtpUser: {
      type: String,
      default: '',
    },
    smtpPass: {
      type: String,
      default: '',
    },
    smtpSecure: {
      type: Boolean,
      default: false,
    },
    smtpFromName: {
      type: String,
      default: 'Dramora VIP Streaming',
    },
    smtpFromEmail: {
      type: String,
      default: 'no-reply@dramora.stream',
    },

    // Payment Gateways
    // Stripe
    isStripeEnabled: {
      type: Boolean,
      default: true,
    },
    stripePublishableKey: {
      type: String,
      default: '',
    },
    stripePublicKey: {
      type: String,
      default: '',
    },
    stripeSecretKey: {
      type: String,
      default: '',
    },
    stripeWebhookSecret: {
      type: String,
      default: '',
    },
    stripeLogoUrl: {
      type: String,
      default: '',
    },

    // PayPal
    isPaypalEnabled: {
      type: Boolean,
      default: false,
    },
    paypalClientId: {
      type: String,
      default: '',
    },
    paypalSecretKey: {
      type: String,
      default: '',
    },
    paypalWebhookId: {
      type: String,
      default: '',
    },
    paypalMode: {
      type: String,
      enum: ['sandbox', 'live'],
      default: 'sandbox',
    },
    paypalLogoUrl: {
      type: String,
      default: '',
    },

    // Razorpay
    isRazorpayEnabled: {
      type: Boolean,
      default: false,
    },
    razorpayKeyId: {
      type: String,
      default: '',
    },
    razorpayKeySecret: {
      type: String,
      default: '',
    },
    razorpayWebhookSecret: {
      type: String,
      default: '',
    },
    razorpayLogoUrl: {
      type: String,
      default: '',
    },

    // Cashfree
    isCashfreeEnabled: {
      type: Boolean,
      default: false,
    },
    cashfreeAppId: {
      type: String,
      default: '',
    },
    cashfreeSecretKey: {
      type: String,
      default: '',
    },
    cashfreeMode: {
      type: String,
      enum: ['sandbox', 'production'],
      default: 'sandbox',
    },
    cashfreeLogoUrl: {
      type: String,
      default: '',
    },

    // PayU
    isPayuEnabled: {
      type: Boolean,
      default: false,
    },
    payuMerchantKey: {
      type: String,
      default: '',
    },
    payuMerchantSalt: {
      type: String,
      default: '',
    },
    payuMode: {
      type: String,
      enum: ['test', 'secure'],
      default: 'test',
    },
    payuLogoUrl: {
      type: String,
      default: '',
    },

    // Flutterwave
    isFlutterwaveEnabled: {
      type: Boolean,
      default: false,
    },
    flutterwavePublicKey: {
      type: String,
      default: '',
    },
    flutterwaveSecretKey: {
      type: String,
      default: '',
    },
    flutterwaveEncryptionKey: {
      type: String,
      default: '',
    },
    flutterwaveWebhookSecret: {
      type: String,
      default: '',
    },
    flutterwaveLogoUrl: {
      type: String,
      default: '',
    },

    // Google Pay (In-App - Android Only)
    isGooglePayEnabled: {
      type: Boolean,
      default: false,
    },
    googlePayMerchantId: {
      type: String,
      default: '',
    },
    googlePayMerchantName: {
      type: String,
      default: 'Dramora Stream',
    },
    googlePayEnvironment: {
      type: String,
      enum: ['TEST', 'PRODUCTION'],
      default: 'TEST',
    },
    googlePayLogoUrl: {
      type: String,
      default: '',
    },

    // Apple Pay (In-App - iOS Only)
    isApplePayEnabled: {
      type: Boolean,
      default: false,
    },
    applePayMerchantId: {
      type: String,
      default: '',
    },
    applePayMerchantDomain: {
      type: String,
      default: '',
    },
    applePayLogoUrl: {
      type: String,
      default: '',
    },

    isPaymentTestMode: {
      type: Boolean,
      default: true,
    },
    // Offline / Manual Local Payments (Custom Dynamic Methods)
    isOfflinePaymentEnabled: {
      type: Boolean,
      default: true,
    },
    manualPaymentMethods: [
      {
        id: { type: String, required: true },
        name: { type: String, required: true },
        logoUrl: { type: String, default: '' },
        instructions: { type: String, default: '' },
        requirementType: { type: String, enum: ['both', 'screenshot', 'text'], default: 'both' },
        isActive: { type: Boolean, default: true },
      },
    ],
    offlineCihRip: {
      type: String,
      default: '',
    },
    offlineCashPlusName: {
      type: String,
      default: '',
    },
    offlineUsdtAddress: {
      type: String,
      default: '',
    },
    offlinePaymentInstructions: {
      type: String,
      default: '',
    },

    // Push Notifications (OneSignal API)
    oneSignalAppId: {
      type: String,
      default: '',
    },
    oneSignalRestApiKey: {
      type: String,
      default: '',
    },

    // Monetization & Advertisements
    isAdsEnabled: {
      type: Boolean,
      default: false,
    },
    adBannerHeader: {
      type: String,
      default: '',
    },
    adBannerFooter: {
      type: String,
      default: '',
    },
    adPrerollVideo: {
      type: String,
      default: '',
    },
    adPrerollSkipSeconds: {
      type: Number,
      default: 5,
    },
    adPopunderScript: {
      type: String,
      default: '',
    },
    isInterstitialEnabled: {
      type: Boolean,
      default: false,
    },
    adInterstitialCode: {
      type: String,
      default: '',
    },
    adInterstitialFrequency: {
      type: Number,
      default: 1,
    },

    // Player & Security Settings
    playerWatermarkUrl: {
      type: String,
      default: '',
    },
    playerAutoPlay: {
      type: Boolean,
      default: true,
    },
    playerDefaultQuality: {
      type: String,
      default: '4K UHD',
    },
    disableDevTools: {
      type: Boolean,
      default: false,
    },

    // Mobile Application Configuration
    apiAccessKey: {
      type: String,
      default: 'dramora_u9mx9d9h3mt5wyvw6',
    },
    // Android App Settings
    androidPrivacyPolicy: {
      type: String,
      default: '/privacy-policy',
    },
    androidTermsOfService: {
      type: String,
      default: '/terms',
    },
    androidRateUsLink: {
      type: String,
      default: 'https://play.google.com/store/apps/details?id=com.devsnaplix.dramora',
    },
    androidUpdateLink: {
      type: String,
      default: 'https://play.google.com/store/apps/details?id=com.devsnaplix.dramora',
    },
    androidVersionCode: {
      type: Number,
      default: 1,
    },
    androidVersionName: {
      type: String,
      default: '1.0.0',
    },
    androidAdmobAppId: {
      type: String,
      default: 'ca-app-pub-3940256099942544~3347511713',
    },
    androidBannerAdId: {
      type: String,
      default: 'ca-app-pub-3940256099942544/6300978111',
    },
    androidInterstitialAdId: {
      type: String,
      default: 'ca-app-pub-3940256099942544/1033173712',
    },
    androidRewardedAdId: {
      type: String,
      default: 'ca-app-pub-3940256099942544/5224354917',
    },
    androidInterstitialInterval: {
      type: Number,
      default: 3,
    },
    isAndroidAdsEnabled: {
      type: Boolean,
      default: true,
    },
    isVipUpgradeBannerEnabled: {
      type: Boolean,
      default: true,
    },
    // iOS App Settings
    iosPrivacyPolicy: {
      type: String,
      default: '/privacy-policy',
    },
    iosTermsOfService: {
      type: String,
      default: '/terms',
    },
    iosRateUsLink: {
      type: String,
      default: 'https://apps.apple.com/app/dramora/id123456789',
    },
    iosUpdateLink: {
      type: String,
      default: 'https://apps.apple.com/app/dramora/id123456789',
    },
    iosVersionCode: {
      type: Number,
      default: 1,
    },
    iosVersionName: {
      type: String,
      default: '1.0.0',
    },
    iosAdmobAppId: {
      type: String,
      default: 'ca-app-pub-3940256099942544~1458602516',
    },
    iosBannerAdId: {
      type: String,
      default: 'ca-app-pub-3940256099942544/2934735716',
    },
    iosInterstitialAdId: {
      type: String,
      default: 'ca-app-pub-3940256099942544/4411468910',
    },
    iosRewardedAdId: {
      type: String,
      default: 'ca-app-pub-3940256099942544/1712485313',
    },
    iosInterstitialInterval: {
      type: Number,
      default: 3,
    },
    isIosAdsEnabled: {
      type: Boolean,
      default: true,
    },

    // Custom Static & Legal Pages
    customPages: [
      {
        title: { type: String, default: 'Terms of Service' },
        slug: { type: String, default: 'terms' },
        status: { type: String, enum: ['published', 'draft'], default: 'published' },
        content: {
          type: String,
          default: 'Welcome to our platform. By accessing or using our streaming services, you agree to comply with our Terms of Service.'
        },
        updatedAt: { type: Date, default: Date.now },
      },
      {
        title: { type: String, default: 'Privacy Policy' },
        slug: { type: String, default: 'privacy' },
        status: { type: String, enum: ['published', 'draft'], default: 'published' },
        content: {
          type: String,
          default: 'We value your privacy and are committed to safeguarding your personal data in accordance with international standards.'
        },
        updatedAt: { type: Date, default: Date.now },
      },
      {
        title: { type: String, default: 'DMCA Copyright Policy' },
        slug: { type: String, default: 'dmca' },
        status: { type: String, enum: ['published', 'draft'], default: 'published' },
        content: {
          type: String,
          default: 'We respect intellectual property rights and respond promptly to verified DMCA takedown requests.'
        },
        updatedAt: { type: Date, default: Date.now },
      },
      {
        title: { type: String, default: 'About Us' },
        slug: { type: String, default: 'about' },
        status: { type: String, enum: ['published', 'draft'], default: 'published' },
        content: {
          type: String,
          default: 'Dramora is a next-generation high definition video streaming platform designed for movie and series enthusiasts.'
        },
        updatedAt: { type: Date, default: Date.now },
      },
      {
        title: { type: String, default: 'Contact Us' },
        slug: { type: String, default: 'contact' },
        status: { type: String, enum: ['published', 'draft'], default: 'published' },
        content: {
          type: String,
          default: 'Need assistance or have feedback? Reach out to our dedicated 24/7 support team.'
        },
        updatedAt: { type: Date, default: Date.now },
      },
    ],

    // Support & Chat (WhatsApp / Telegram)
    whatsappSupportNumber: {
      type: String,
      default: '',
    },
    isWhatsappSupportEnabled: {
      type: Boolean,
      default: false,
    },
    whatsappSupportMessage: {
      type: String,
      default: 'Hello! I need assistance with Dramora VIP streaming subscription.',
    },
    telegramSupportUsername: {
      type: String,
      default: '',
    },

    // Platform Feature Modules
    isShortDramasEnabled: {
      type: Boolean,
      default: true,
    },

    // Access Control & Force Login
    isForceLoginWeb: {
      type: Boolean,
      default: false,
    },
    isForceLoginMobile: {
      type: Boolean,
      default: false,
    },
    forceLoginMessage: {
      type: String,
      default: 'Please log in to your account to stream unlimited movies & TV shows.',
    },

    // Social Login Providers & OAuth
    isGoogleLoginEnabled: {
      type: Boolean,
      default: false,
    },
    googleClientId: {
      type: String,
      default: '',
    },
    googleClientSecret: {
      type: String,
      default: '',
    },
    isFacebookLoginEnabled: {
      type: Boolean,
      default: false,
    },
    facebookAppId: {
      type: String,
      default: '',
    },
    facebookAppSecret: {
      type: String,
      default: '',
    },
    isTwitterLoginEnabled: {
      type: Boolean,
      default: false,
    },
    twitterClientId: {
      type: String,
      default: '',
    },
    twitterClientSecret: {
      type: String,
      default: '',
    },
    isPhoneLoginEnabled: {
      type: Boolean,
      default: false,
    },
    phoneAuthProvider: {
      type: String,
      default: 'firebase',
    },
    twilioAccountSid: {
      type: String,
      default: '',
    },
    twilioAuthToken: {
      type: String,
      default: '',
    },
    twilioPhoneNumber: {
      type: String,
      default: '',
    },
    isAppleLoginEnabled: {
      type: Boolean,
      default: false,
    },
    appleClientId: {
      type: String,
      default: '',
    },
    twilioServiceSid: {
      type: String,
      default: '',
    },

    // Free Tier Configuration
    freePlanConfig: {
      name: {
        type: String,
        default: 'Free / Guest Tier',
      },
      maxProfiles: {
        type: Number,
        default: 2,
      },
      maxScreens: {
        type: Number,
        default: 1,
      },
      resolution: {
        type: String,
        default: '720p HD',
      },
      adFree: {
        type: Boolean,
        default: false,
      },
      canDownload: {
        type: Boolean,
        default: false,
      },
      features: {
        type: [String],
        default: [
          '720p Standard Resolution',
          'Stream on 1 Screen at a time',
          'Up to 2 User Profiles',
          'Standard Content Library',
          'Ad-Supported Viewing Experience',
        ],
      },
    },

    // VIP Plans Header Badge Display
    isVipHeaderBadgeEnabled: {
      type: Boolean,
      default: true,
    },

    // Video Protection & Watermarking
    videoProtection: {
      enabled: {
        type: Boolean,
        default: true,
      },
      tokenExpiryHours: {
        type: Number,
        default: 24, // 1h, 6h, 12h, 24h (1 day), 168h (1 week), 720h (1 month)
      },
      blockDirectAccess: {
        type: Boolean,
        default: true, // Blocks direct HTTP access to /uploads/videos/*
      },
      restrictIp: {
        type: Boolean,
        default: false, // Binds token to client IP address
      },
      antiDevTools: {
        type: Boolean,
        default: true, // Disables right-click and devtool hotkeys in player
      },
      showWatermark: {
        type: Boolean,
        default: true, // Displays subtle floating email/IP watermark
      },
      watermarkText: {
        type: String,
        default: '',
      },
      secretKey: {
        type: String,
        default: () => crypto.randomBytes(32).toString('hex'),
      },
    },

    // Google reCAPTCHA Verification
    recaptcha: {
      enabled: {
        type: Boolean,
        default: false,
      },
      version: {
        type: String,
        enum: ['v2', 'v3'],
        default: 'v2', // 'v2' (Checkbox) or 'v3' (Invisible)
      },
      siteKey: {
        type: String,
        default: '',
      },
      secretKey: {
        type: String,
        default: '',
      },
      showOnLogin: {
        type: Boolean,
        default: true,
      },
      showOnRegister: {
        type: Boolean,
        default: true,
      },
      showOnContact: {
        type: Boolean,
        default: true,
      },
      showOnForgotPassword: {
        type: Boolean,
        default: true,
      },
    },

    // Authentication Brute Force & Rate Limit Protection
    maxFailedLoginAttempts: {
      type: Number,
      default: 5,
      min: 1,
      max: 50,
    },
    lockoutDurationMinutes: {
      type: Number,
      default: 15,
      min: 1,
      max: 1440,
    },
    maxPasswordResetsPerHour: {
      type: Number,
      default: 3,
      min: 1,
      max: 50,
    },

    // Cloud Storage Configuration
    storage: {
      activeProvider: {
        type: String,
        enum: ['local', 's3', 'digitalocean', 'gcs', 'b2', 'bunny'],
        default: 'local'
      },
      maxUploadSizeMB: {
        type: Number,
        default: 2048
      },
      s3: {
        accessKeyId: { type: String, default: '' },
        secretAccessKey: { type: String, default: '' },
        region: { type: String, default: '' },
        bucket: { type: String, default: '' }
      },
      digitalocean: {
        accessKeyId: { type: String, default: '' },
        secretAccessKey: { type: String, default: '' },
        region: { type: String, default: '' },
        bucket: { type: String, default: '' },
        endpoint: { type: String, default: '' }
      },
      b2: {
        keyId: { type: String, default: '' },
        applicationKey: { type: String, default: '' },
        region: { type: String, default: '' },
        bucket: { type: String, default: '' },
        endpoint: { type: String, default: '' }
      },
      bunny: {
        storageZoneName: { type: String, default: '' },
        apiKey: { type: String, default: '' },
        region: { type: String, default: '' },
        pullZoneUrl: { type: String, default: '' }
      },
      gcs: {
        projectId: { type: String, default: '' },
        clientEmail: { type: String, default: '' },
        privateKey: { type: String, default: '' },
        bucket: { type: String, default: '' }
      }
    },
    maxShortAdsPerDay: {
      type: Number,
      default: 5
    },
    defaultShortDramaCoinPrice: {
      type: Number,
      default: 10
    },
    freeEpisodesCount: {
      type: Number,
      default: 3
    },
    isInstalled: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Settings', SettingsSchema);
