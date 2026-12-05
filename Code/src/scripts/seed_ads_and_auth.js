const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const Settings = require('../models/Settings');

async function seedAdsAndAuth() {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/dramora';
    console.log('Connecting to MongoDB...');
    await mongoose.connect(mongoUri);

    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }

    // AdMob test unit identifiers
    settings.androidAdmobAppId = 'ca-app-pub-3940256099942544~3347511713';
    settings.androidBannerAdId = 'ca-app-pub-3940256099942544/6300978111';
    settings.androidInterstitialAdId = 'ca-app-pub-3940256099942544/1033173712';
    settings.androidRewardedAdId = 'ca-app-pub-3940256099942544/5224354917';
    settings.androidInterstitialInterval = 3;
    settings.isAndroidAdsEnabled = true;

    settings.iosAdmobAppId = 'ca-app-pub-3940256099942544~1458602516';
    settings.iosBannerAdId = 'ca-app-pub-3940256099942544/2934735716';
    settings.iosInterstitialAdId = 'ca-app-pub-3940256099942544/4411468910';
    settings.iosRewardedAdId = 'ca-app-pub-3940256099942544/1712485313';
    settings.iosInterstitialInterval = 3;
    settings.isIosAdsEnabled = true;

    // Platform access control and force login
    if (settings.isForceLoginWeb === undefined) settings.isForceLoginWeb = false;
    if (settings.isForceLoginMobile === undefined) settings.isForceLoginMobile = false;
    settings.forceLoginMessage = 'Please log in to your account to stream unlimited short dramas, movies & TV shows.';

    // Social logins and authentication defaults
    settings.isGoogleLoginEnabled = true;
    settings.googleClientId = settings.googleClientId || '';
    settings.isFacebookLoginEnabled = true;
    settings.facebookAppId = settings.facebookAppId || '';
    settings.isTwitterLoginEnabled = true;
    settings.twitterClientId = settings.twitterClientId || '';
    settings.isAppleLoginEnabled = true;
    settings.appleClientId = settings.appleClientId || '';
    settings.isPhoneLoginEnabled = true;
    settings.phoneAuthProvider = 'twilio';

    // Website interstitial advertisements
    settings.isAdsEnabled = true;
    settings.isInterstitialEnabled = true;

    await settings.save();
    console.log('Successfully seeded default configuration and AdMob test unit IDs.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err.message);
    process.exit(1);
  }
}

seedAdsAndAuth();
