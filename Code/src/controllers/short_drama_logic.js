const ShortDrama = require('../models/ShortDrama');
const Settings = require('../models/Settings');
const User = require('../models/User');
const { maskMediaUrlsInDoc } = require('../utils/streamSecurity');

exports.getShortDramaById = async (req, res, next) => {
  try {
    const drama = await ShortDrama.findById(req.params.id);
    if (!drama) return res.status(404).json({ success: false, message: 'Short Drama not found' });
    
    // Mask URLs
    let maskedDrama = await maskMediaUrlsInDoc(drama, req);
    
    // Convert to plain object if it's a mongoose document
    if (maskedDrama.toObject) {
      maskedDrama = maskedDrama.toObject();
    } else {
      maskedDrama = JSON.parse(JSON.stringify(maskedDrama));
    }

    const user = req.user;
    const isVip = user && user.plan && new Date(user.planExpire) > Date.now();
    const isAdmin = user && user.role === 'admin';
    const unlockedList = user && user.unlockedShortEpisodes ? user.unlockedShortEpisodes.map(id => id.toString()) : [];
    
    // Process episodes
    if (maskedDrama.episodes && maskedDrama.episodes.length > 0) {
      // Sort episodes by episodeNumber to ensure sequential logic works
      maskedDrama.episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
      
      for (let i = 0; i < maskedDrama.episodes.length; i++) {
        const ep = maskedDrama.episodes[i];
        
        // Check episode access permissions
        let isUnlocked = false;
        
        if (isAdmin || isVip) {
          isUnlocked = true;
        } else if (maskedDrama.freeEpisodesCount > 0 && i < maskedDrama.freeEpisodesCount) {
          isUnlocked = true;
        } else if (unlockedList.includes(ep._id.toString())) {
          isUnlocked = true;
        }
        
        // Enforce sequential unlock requirement
        let isLockedSequentially = false;
        if (i > 0 && !isAdmin && !isVip) {
          const prevEp = maskedDrama.episodes[i - 1];
          if (!prevEp.isUnlocked) {
            isLockedSequentially = true;
            isUnlocked = false;
          }
        }
        
        ep.isUnlocked = isUnlocked;
        ep.isLockedSequentially = isLockedSequentially;
      }
    }

    res.status(200).json({ success: true, data: maskedDrama });
  } catch (error) {
    next(error);
  }
};

exports.unlockEpisode = async (req, res, next) => {
  try {
    const { episodeId } = req.params;
    const user = req.user;

    // Check if user already has access
    if (user.unlockedShortEpisodes.includes(episodeId)) {
      return res.status(200).json({ success: true, message: 'Episode already unlocked' });
    }

    // Get settings for max ads
    let settings = await Settings.findOne();
    const maxAds = settings ? settings.maxShortAdsPerDay : 5;

    // Reset daily count if it's a new day
    const now = new Date();
    const adDate = user.adsWatchedForShorts.date || new Date(0);
    const isSameDay = 
      adDate.getFullYear() === now.getFullYear() &&
      adDate.getMonth() === now.getMonth() &&
      adDate.getDate() === now.getDate();

    if (!isSameDay) {
      user.adsWatchedForShorts.count = 0;
      user.adsWatchedForShorts.date = now;
    }

    if (user.adsWatchedForShorts.count >= maxAds) {
      return res.status(400).json({ success: false, message: `You have reached the daily limit of ${maxAds} reward ads.` });
    }

    user.adsWatchedForShorts.count += 1;
    user.unlockedShortEpisodes.push(episodeId);
    await user.save();

    res.status(200).json({ 
      success: true, 
      message: 'Episode unlocked successfully',
      adsUsed: user.adsWatchedForShorts.count,
      maxAds
    });
  } catch (error) {
    next(error);
  }
};
