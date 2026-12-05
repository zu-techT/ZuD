const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Settings = require('../models/Settings');

async function updateSettings() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    console.error('Error: MONGODB_URI is not defined in .env');
    process.exit(1);
  }

  try {
    console.log('[Update] Connecting to MongoDB...');
    await mongoose.connect(uri);
    console.log('[Update] Connected to MongoDB.');

    const updateData = {
      siteName: 'Dramora',
      siteDescription: 'Next-Gen Short Dramas, Blockbuster Movies & TV Series Streaming Platform',
      siteUrl: process.env.SITE_URL || 'http://localhost:5000',
      logoUrl: '',
      faviconUrl: '/favicon.svg',
      metaTitle: 'Dramora - Next-Gen Short Dramas, Movies & TV Series',
      metaDescription: 'Watch trending vertical short dramas, blockbuster movies, and full TV series in 4K UHD.',
      metaKeywords: 'short drama, reels, streaming, movies, watch online, tv shows, cinema',
      footerCopyright: '© 2026 Dramora Stream. All rights reserved. Premium Short Drama & OTT Streaming Platform.',
      smtpFromName: 'Dramora Support',
      googlePayMerchantName: 'Dramora Stream',
      offlineCashPlusName: 'Dramora Media VIP Pass',
      whatsappSupportMessage: 'Hello! I need assistance with Dramora VIP streaming subscription.',
      forceLoginMessage: 'Please log in to your account to stream unlimited short dramas, movies & TV shows.',
      isShortDramasEnabled: true,
    };

    let settings = await Settings.findOne();
    if (settings) {
      Object.assign(settings, updateData);
      await settings.save();
      console.log('[Update] Settings document updated successfully to Dramora branding!');
    } else {
      await Settings.create(updateData);
      console.log('[Update] New Settings document created with Dramora branding!');
    }

    console.log('[Update] All branding settings synced successfully.');
    process.exit(0);
  } catch (err) {
    console.error('[Update] Error updating settings:', err.message);
    process.exit(1);
  }
}

updateSettings();
