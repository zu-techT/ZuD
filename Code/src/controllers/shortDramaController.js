const mongoose = require('mongoose');
const ShortDrama = require('../models/ShortDrama');
const Settings = require('../models/Settings');
const User = require('../models/User');
const { maskMediaUrlsInDoc, unmaskStreamUrl } = require('../utils/streamSecurity');
const { applyKidsFilter, isKidsRequest, isTitleKidsSafe } = require('../utils/kidsFilter');

exports.getAllShortDramas = async (req, res, next) => {
  try {
    const filter = {};
    applyKidsFilter(filter, req);
    const dramas = await ShortDrama.find(filter).sort({ createdAt: -1 });
    // Apply streaming token protection if not an admin
    const maskedDramas = [];
    for (let d of dramas) {
      maskedDramas.push(await maskMediaUrlsInDoc(d, req));
    }
    let maxAds = 5;
    let adsWatchedToday = 0;
    const user = req.user;
    if (user) {
      const Settings = require('../models/Settings');
      let settings = await Settings.findOne();
      maxAds = settings ? settings.maxShortAdsPerDay : 5;
      
      const now = new Date();
      const adDate = user.adsWatchedForShorts?.date || new Date(0);
      const isSameDay = 
        adDate.getFullYear() === now.getFullYear() &&
        adDate.getMonth() === now.getMonth() &&
        adDate.getDate() === now.getDate();
      
      adsWatchedToday = isSameDay ? (user.adsWatchedForShorts?.count || 0) : 0;
    }
    res.status(200).json({ 
      success: true, 
      data: maskedDramas,
      maxAds,
      adsWatchedToday
    });
  } catch (error) {
    next(error);
  }
};

exports.getShortDramaById = async (req, res, next) => {
  try {
    const drama = await ShortDrama.findById(req.params.id);
    if (!drama) return res.status(404).json({ success: false, message: 'Short Drama not found' });
    
    if (isKidsRequest(req) && !isTitleKidsSafe(drama)) {
      return res.status(403).json({ success: false, message: 'This short drama is not available in Kids Safe Mode.' });
    }
    
    // Mask URLs
    let maskedDrama = await maskMediaUrlsInDoc(drama, req);
    
    // Convert to plain object if it's a mongoose document
    if (maskedDrama.toObject) {
      maskedDrama = maskedDrama.toObject();
    } else {
      maskedDrama = JSON.parse(JSON.stringify(maskedDrama));
    }

    const user = req.user;
    const isVip = Boolean(
      user && (
        (user.isVip && (!user.vipExpire || new Date(user.vipExpire) > Date.now())) ||
        (user.plan && (!user.planExpire || new Date(user.planExpire) > Date.now())) ||
        (user.vipExpireAt && new Date(user.vipExpireAt) > Date.now())
      )
    );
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
        // Server-Side Paywall Enforcement: Never return videoUrl for locked episodes
        if (!isUnlocked) {
          ep.videoUrl = '';
        }
      }
    }

    let maxAds = 5;
    let adsWatchedToday = 0;
    if (user) {
      const Settings = require('../models/Settings');
      let settings = await Settings.findOne();
      maxAds = settings ? settings.maxShortAdsPerDay : 5;
      
      const now = new Date();
      const adDate = user.adsWatchedForShorts?.date || new Date(0);
      const isSameDay = 
        adDate.getFullYear() === now.getFullYear() &&
        adDate.getMonth() === now.getMonth() &&
        adDate.getDate() === now.getDate();
      
      adsWatchedToday = isSameDay ? (user.adsWatchedForShorts?.count || 0) : 0;
    }

    res.status(200).json({ 
      success: true, 
      data: maskedDrama,
      maxAds,
      adsWatchedToday
    });
  } catch (error) {
    next(error);
  }
};

exports.unlockEpisode = async (req, res, next) => {
  try {
    const { episodeId } = req.params;
    const { method = 'ad' } = req.body || {};
    const user = req.user;

    if (!user) {
      return res.status(401).json({ success: false, message: 'Please login to unlock episodes.' });
    }

    if (!user.unlockedShortEpisodes) {
      user.unlockedShortEpisodes = [];
    }

    // Fetch drama containing this episode
    const drama = await ShortDrama.findOne({ 'episodes._id': episodeId });
    if (!drama) {
      return res.status(404).json({ success: false, message: 'Episode not found in catalog.' });
    }

    // Sort episodes sequentially by episodeNumber
    const sortedEpisodes = [...drama.episodes].sort((a, b) => a.episodeNumber - b.episodeNumber);
    const epIndex = sortedEpisodes.findIndex((e) => e._id.toString() === episodeId.toString());
    if (epIndex === -1) {
      return res.status(404).json({ success: false, message: 'Episode not found in drama series.' });
    }
    const targetEp = sortedEpisodes[epIndex];

    // Check if naturally free
    if (targetEp.isFree || (drama.freeEpisodesCount > 0 && epIndex < drama.freeEpisodesCount)) {
      return res.status(200).json({ success: true, message: 'Episode is already free to stream.', episodeId });
    }

    // Check if already unlocked
    const alreadyUnlocked = user.unlockedShortEpisodes.some(
      (id) => id && id.toString() === episodeId.toString()
    );
    if (alreadyUnlocked) {
      return res.status(200).json({ success: true, message: 'Episode already unlocked', episodeId });
    }

    // Enforce sequential unlock order
    if (epIndex > 0) {
      const prevEp = sortedEpisodes[epIndex - 1];
      const prevIndex = epIndex - 1;
      const isPrevFree = prevEp.isFree || (drama.freeEpisodesCount > 0 && prevIndex < drama.freeEpisodesCount);
      const isPrevUnlocked = isPrevFree || user.unlockedShortEpisodes.some(
        (id) => id && id.toString() === prevEp._id.toString()
      );

      if (!isPrevUnlocked) {
        return res.status(400).json({
          success: false,
          message: `Episodes must be unlocked sequentially. Please unlock Episode ${prevEp.episodeNumber} first before unlocking Episode ${targetEp.episodeNumber}.`,
          requiredEpisodeId: prevEp._id,
          requiredEpisodeNumber: prevEp.episodeNumber,
        });
      }
    }

    // Fetch server configuration
    let settings = (await Settings.findOne()) || {};

    // Coin transaction flow
    if (method === 'coin') {
      const coinCost = drama.coinPrice || targetEp.coins || settings.defaultShortDramaCoinPrice || 10;
      const currentCoins = typeof user.coins === 'number' ? user.coins : 0;

      if (currentCoins < coinCost) {
        return res.status(400).json({
          success: false,
          message: `Insufficient coins. Required: ${coinCost}, Available: ${currentCoins}`,
          coinsRequired: coinCost,
          coinsAvailable: currentCoins,
        });
      }

      user.coins = currentCoins - coinCost;
      user.unlockedShortEpisodes.push(targetEp._id);
      await user.save();

      return res.status(200).json({
        success: true,
        message: 'Episode unlocked successfully',
        unlockMethod: 'coin',
        coinsDeducted: coinCost,
        remainingCoins: user.coins,
        episodeId: targetEp._id,
        videoUrl: targetEp.videoUrl,
      });
    }

    // Rewarded ad unlock flow
    const maxAds = settings.maxShortAdsPerDay || 5;

    if (!user.adsWatchedForShorts) {
      user.adsWatchedForShorts = { count: 0, date: new Date() };
    }

    const now = new Date();
    const adDate = user.adsWatchedForShorts.date ? new Date(user.adsWatchedForShorts.date) : new Date(0);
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
    user.unlockedShortEpisodes.push(targetEp._id);
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Episode unlocked successfully',
      unlockMethod: 'ad',
      adsUsed: user.adsWatchedForShorts.count,
      maxAds,
      episodeId: targetEp._id,
      videoUrl: targetEp.videoUrl,
    });
  } catch (error) {
    next(error);
  }
};

exports.createShortDrama = async (req, res, next) => {
  try {
    const drama = await ShortDrama.create(req.body);
    res.status(201).json({ success: true, data: drama });
  } catch (error) {
    next(error);
  }
};

exports.updateShortDrama = async (req, res, next) => {
  try {
    const drama = await ShortDrama.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!drama) return res.status(404).json({ success: false, message: 'Short Drama not found' });
    res.status(200).json({ success: true, data: drama });
  } catch (error) {
    next(error);
  }
};

exports.deleteShortDrama = async (req, res, next) => {
  try {
    const drama = await ShortDrama.findByIdAndDelete(req.params.id);
    if (!drama) return res.status(404).json({ success: false, message: 'Short Drama not found' });
    res.status(200).json({ success: true, data: {} });
  } catch (error) {
    next(error);
  }
};

exports.addEpisode = async (req, res, next) => {
  try {
    const drama = await ShortDrama.findById(req.params.id);
    if (!drama) return res.status(404).json({ success: false, message: 'Short Drama not found' });
    
    const epData = { ...req.body };
    if (epData.videoUrl) epData.videoUrl = unmaskStreamUrl(epData.videoUrl.trim());

    drama.episodes.push(epData);
    // sort episodes by number
    drama.episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
    await drama.save();
    
    res.status(200).json({ success: true, data: drama });
  } catch (error) {
    next(error);
  }
};

exports.deleteEpisode = async (req, res, next) => {
  try {
    const drama = await ShortDrama.findById(req.params.id);
    if (!drama) return res.status(404).json({ success: false, message: 'Short Drama not found' });
    
    drama.episodes = drama.episodes.filter(ep => ep._id.toString() !== req.params.episodeId);
    await drama.save();
    
    res.status(200).json({ success: true, data: drama });
  } catch (error) {
    next(error);
  }
};

exports.updateEpisode = async (req, res, next) => {
  try {
    const drama = await ShortDrama.findById(req.params.id);
    if (!drama) return res.status(404).json({ success: false, message: 'Short Drama not found' });
    
    const epIndex = drama.episodes.findIndex(ep => ep._id.toString() === req.params.episodeId);
    if (epIndex === -1) return res.status(404).json({ success: false, message: 'Episode not found' });
    
    const epData = { ...req.body };
    if (epData.videoUrl) epData.videoUrl = unmaskStreamUrl(epData.videoUrl.trim());

    drama.episodes[epIndex] = { ...drama.episodes[epIndex].toObject(), ...epData };
    await drama.save();
    
    res.status(200).json({ success: true, data: drama });
  } catch (error) {
    next(error);
  }
};
exports.incrementViews = async (req, res, next) => {
  try {
    const episodeId = req.query.episodeId || req.body?.episodeId;
    const mongoose = require('mongoose');

    if (episodeId && mongoose.Types.ObjectId.isValid(episodeId)) {
      const drama = await ShortDrama.findOneAndUpdate(
        { _id: req.params.id, 'episodes._id': episodeId },
        { 
          $inc: { 
            totalViews: 1, 
            'episodes.$.views': 1 
          } 
        },
        { new: true }
      );
      if (!drama) return res.status(404).json({ success: false, message: 'Short drama or episode not found' });
      return res.status(200).json({ success: true, data: drama });
    }

    const drama = await ShortDrama.findByIdAndUpdate(
      req.params.id,
      { $inc: { totalViews: 1 } },
      { new: true }
    );
    if (!drama) return res.status(404).json({ success: false, message: 'Short drama not found' });
    res.status(200).json({ success: true, data: drama });
  } catch (error) {
    next(error);
  }
};

exports.toggleEpisodeLike = async (req, res, next) => {
  try {
    const { episodeId } = req.params;
    const { increment = true } = req.body;
    const incVal = increment ? 1 : -1;
    const mongoose = require('mongoose');

    if (!mongoose.Types.ObjectId.isValid(episodeId)) {
      return res.status(400).json({ success: false, message: 'Invalid episode ID' });
    }

    const drama = await ShortDrama.findOneAndUpdate(
      { _id: req.params.id, 'episodes._id': episodeId },
      { 
        $inc: { 
          totalLikes: incVal, 
          'episodes.$.likes': incVal 
        } 
      },
      { new: true }
    );

    if (!drama) return res.status(404).json({ success: false, message: 'Short drama or episode not found' });
    res.status(200).json({ success: true, data: drama });
  } catch (error) {
    next(error);
  }
};
// Reorder short drama episodes
exports.reorderEpisodes = async (req, res, next) => {
  try {
    const { episodeIds } = req.body;
    const drama = await ShortDrama.findById(req.params.id);
    if (!drama) return res.status(404).json({ success: false, message: 'Short Drama not found' });
    
    const newEpisodes = [];
    episodeIds.forEach((id, index) => {
      const ep = drama.episodes.find(e => e._id.toString() === id);
      if (ep) {
        ep.episodeNumber = index + 1;
        newEpisodes.push(ep);
      }
    });
    
    // Append any episodes not included in the reorder request at the end
    drama.episodes.forEach(ep => {
      if (!episodeIds.includes(ep._id.toString())) {
        newEpisodes.push(ep);
      }
    });

    drama.episodes = newEpisodes;
    // ensure sorted by episodeNumber
    drama.episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
    
    await drama.save();
    res.status(200).json({ success: true, data: drama });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Handle Google AdMob Server-Side Verification (SSV) callback
 * @route   GET/POST /api/v1/short-dramas/admob-ssv
 * @access  Public (Google AdMob server callback)
 */
exports.handleAdMobSSV = async (req, res, next) => {
  try {
    const { user_id, custom_data, reward_amount } = { ...req.query, ...req.body };
    const targetUserId = user_id || custom_data;

    console.log('[AdMob SSV] Received callback for user:', targetUserId);

    if (targetUserId && mongoose.Types.ObjectId.isValid(targetUserId)) {
      const user = await User.findById(targetUserId);
      if (user) {
        const coinsToAdd = parseInt(reward_amount) || 10;
        user.coins = (user.coins || 0) + coinsToAdd;
        await user.save();
        console.log(`[AdMob SSV] Successfully credited ${coinsToAdd} coins to user ${targetUserId}`);
      }
    }

    return res.status(200).send('OK');
  } catch (err) {
    console.error('[AdMob SSV Error]:', err.message);
    return res.status(200).send('OK');
  }
};
