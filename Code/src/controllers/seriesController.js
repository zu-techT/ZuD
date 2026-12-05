const mongoose = require('mongoose');
const Series = require('../models/Series');
const Season = require('../models/Season');
const Episode = require('../models/Episode');
const Genre = require('../models/Genre');
const { maskMediaUrlsInDoc, unmaskStreamUrl } = require('../utils/streamSecurity');
const { deleteMediaFiles } = require('../utils/fileCleaner');
const { applyKidsFilter, isKidsRequest, isTitleKidsSafe } = require('../utils/kidsFilter');

/**
 * @desc    Get all TV series with filters
 * @route   GET /api/v1/series
 * @access  Public
 */
exports.getSeries = async (req, res, next) => {
  try {
    const { genre, search, actor, sort, page = 1, limit = 20, year, minRating, status } = req.query;
    const filter = {};

    if (status && status !== 'all') {
      if (status.toLowerCase() === 'draft' || status.toLowerCase() === 'published') {
        filter.publishStatus = status.toLowerCase();
      } else {
        filter.status = new RegExp(`^${status}$`, 'i');
      }
    }

    if (req.query.publishStatus && req.query.publishStatus !== 'all') {
      filter.publishStatus = req.query.publishStatus.toLowerCase();
    } else if (!filter.publishStatus && (!req.user || req.user.role !== 'admin')) {
      // Exclude drafts for public / website / mobile requests
      filter.publishStatus = { $ne: 'draft' };
    }

    if (genre && genre !== 'all') {
      if (mongoose.Types.ObjectId.isValid(genre)) {
        filter.genres = genre;
      } else {
        const foundGenre = await Genre.findOne({
          $or: [{ slug: genre.toLowerCase() }, { name: new RegExp(`^${genre}$`, 'i') }],
        });
        if (foundGenre) {
          filter.genres = foundGenre._id;
        } else {
          filter.genres = genre;
        }
      }
    }

    // Filter by release year
    if (year && year !== 'all') {
      if (year.includes('-')) {
        const [startY, endY] = year.split('-').map(Number);
        if (startY && endY) {
          filter.releaseYear = { $gte: Math.min(startY, endY), $lte: Math.max(startY, endY) };
        }
      } else if (year.startsWith('pre-')) {
        const maxY = parseInt(year.replace('pre-', ''), 10);
        if (!isNaN(maxY)) filter.releaseYear = { $lt: maxY };
      } else {
        const yNum = parseInt(year, 10);
        if (!isNaN(yNum)) filter.releaseYear = yNum;
      }
    }

    // Filter by minimum rating
    if (minRating && parseFloat(minRating) > 0) {
      filter.rating = { $gte: parseFloat(minRating) };
    }

    // Filter by actor name
    if (actor) {
      filter['cast.name'] = { $regex: actor, $options: 'i' };
    }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'cast.name': { $regex: search, $options: 'i' } },
      ];
    }

    // Apply Kids Safe Mode restrictions (ageRating: G, PG, TV-Y, TV-Y7, TV-G, TV-PG)
    applyKidsFilter(filter, req);

    let sortBy = { createdAt: -1 };
    if (sort === 'rating') sortBy = { rating: -1 };
    if (sort === 'views' || sort === 'trending') sortBy = { isTrending: -1, views: -1 };
    if (sort === 'year' || sort === 'newest') sortBy = { releaseYear: -1, createdAt: -1 };
    if (sort === 'title') sortBy = { title: 1 };

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const total = await Series.countDocuments(filter);
    const seriesList = await Series.find(filter)
      .populate('genres', 'name slug')
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum);

    res.status(200).json({
      success: true,
      count: seriesList.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      data: seriesList,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get featured series
 * @route   GET /api/v1/series/featured
 * @access  Public
 */
exports.getFeaturedSeries = async (req, res, next) => {
  try {
    const filter = { isFeatured: true };
    applyKidsFilter(filter, req);

    const series = await Series.find(filter)
      .populate('genres', 'name slug')
      .limit(6)
      .sort({ rating: -1 });

    res.status(200).json({
      success: true,
      count: series.length,
      data: series,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single series with its seasons and episodes
 * @route   GET /api/v1/series/:id
 * @access  Public
 */
exports.getSeriesById = async (req, res, next) => {
  try {
    const query = req.params.id.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: req.params.id }
      : { slug: req.params.id };

    const series = await Series.findOne(query).populate('genres', 'name slug');

    if (!series) {
      return res.status(404).json({
        success: false,
        message: 'Series not found',
      });
    }

    if (isKidsRequest(req) && !isTitleKidsSafe(series)) {
      return res.status(403).json({
        success: false,
        message: 'This series is age-restricted and not available in Kids Safe Mode.',
      });
    }

    // Fetch separate Seasons collection
    const seasons = await Season.find({ series: series._id }).sort({ seasonNumber: 1 });

    // Fetch separate Episodes collection with populated season details
    const rawEpisodes = await Episode.find({ series: series._id })
      .populate('season', 'seasonNumber title');

    const episodes = rawEpisodes.map((ep) => {
      const epObj = ep.toObject();
      return {
        ...epObj,
        seasonNumber: ep.season?.seasonNumber || 1,
      };
    });

    // Sort by season number first, then episode number so S1E1 -> S1E2 -> S2E1
    episodes.sort((a, b) => {
      const sDiff = (a.seasonNumber || 1) - (b.seasonNumber || 1);
      if (sDiff !== 0) return sDiff;
      return (a.episodeNumber || 1) - (b.episodeNumber || 1);
    });

    const seasonsWithEpisodes = seasons.map((s) => {
      const sObj = s.toObject();
      sObj.episodes = episodes.filter(
        (e) => (e.season && String(e.season._id || e.season) === String(s._id)) || e.seasonNumber === s.seasonNumber
      );
      return sObj;
    });

    const payload = {
      ...series.toObject(),
      seasons: seasonsWithEpisodes,
      episodes,
    };
    const maskedSeries = await maskMediaUrlsInDoc(payload, req);

    res.status(200).json({
      success: true,
      data: maskedSeries,
    });
  } catch (error) {
    next(error);
  }
};

const sanitizeSeriesPayload = (body) => {
  if (body.views !== undefined) {
    body.views = Math.max(0, parseInt(body.views, 10) || 0);
  }
  if (body.likes !== undefined) {
    body.likes = Math.max(0, parseInt(body.likes, 10) || 0);
  }
  if (body.genres && Array.isArray(body.genres)) {
    body.genres = body.genres
      .map((g) => (typeof g === 'object' && g?._id ? g._id : g))
      .filter((g) => mongoose.Types.ObjectId.isValid(g));
  }
};

/**
 * @desc    Create series
 * @route   POST /api/v1/series
 * @access  Private (Admin only)
 */
exports.createSeries = async (req, res, next) => {
  try {
    sanitizeSeriesPayload(req.body);

    const seriesTitle = (req.body.title || '').trim();
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const existingSeries = seriesTitle
      ? await Series.findOne({
          title: { $regex: new RegExp(`^${escapeRegex(seriesTitle)}$`, 'i') },
        })
      : null;
    if (existingSeries) {
      return res.status(400).json({
        success: false,
        message: `TV Series "${existingSeries.title}" already exists`,
      });
    }

    const series = await Series.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Series created successfully',
      data: series,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update series
 * @route   PUT /api/v1/series/:id
 * @access  Private (Admin only)
 */
exports.updateSeries = async (req, res, next) => {
  try {
    sanitizeSeriesPayload(req.body);
    const series = await Series.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!series) {
      return res.status(404).json({ success: false, message: 'Series not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Series updated successfully',
      data: series,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete series and associated seasons & episodes
 * @route   DELETE /api/v1/series/:id
 * @access  Private (Admin only)
 */
exports.deleteSeries = async (req, res, next) => {
  try {
    const series = await Series.findById(req.params.id);

    if (!series) {
      return res.status(404).json({ success: false, message: 'Series not found' });
    }

    // Delete series poster & backdrop files
    deleteMediaFiles(series);

    // Cascade delete in separate collections with file cleanup
    const episodes = await Episode.find({ series: req.params.id });
    for (const ep of episodes) {
      deleteMediaFiles(ep);
    }
    await Season.deleteMany({ series: req.params.id });
    await Episode.deleteMany({ series: req.params.id });

    await series.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Series, episodes, and associated assets deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Execute bulk action on series
 * @route   POST /api/v1/series/bulk-action
 * @access  Private (Admin only)
 */
exports.bulkSeriesAction = async (req, res, next) => {
  try {
    const { ids, action } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one series.' });
    }

    if (action === 'delete') {
      const allSeries = await Series.find({ _id: { $in: ids } });
      for (const s of allSeries) {
        deleteMediaFiles(s);
      }
      const episodes = await Episode.find({ series: { $in: ids } });
      for (const ep of episodes) {
        deleteMediaFiles(ep);
      }
      await Season.deleteMany({ series: { $in: ids } });
      await Episode.deleteMany({ series: { $in: ids } });
      await Series.deleteMany({ _id: { $in: ids } });
      return res.status(200).json({ success: true, message: `Deleted ${allSeries.length} series and associated files.` });
    } else if (action === 'publish') {
      await Series.updateMany({ _id: { $in: ids } }, { $set: { publishStatus: 'published' } });
      return res.status(200).json({ success: true, message: `Published ${ids.length} series.` });
    } else if (action === 'draft') {
      await Series.updateMany({ _id: { $in: ids } }, { $set: { publishStatus: 'draft' } });
      return res.status(200).json({ success: true, message: `Moved ${ids.length} series to Draft.` });
    } else if (action === 'setTrending') {
      await Series.updateMany({ _id: { $in: ids } }, { $set: { isTrending: true } });
      return res.status(200).json({ success: true, message: `Set ${ids.length} series as Trending.` });
    } else if (action === 'unsetTrending') {
      await Series.updateMany({ _id: { $in: ids } }, { $set: { isTrending: false } });
      return res.status(200).json({ success: true, message: `Removed ${ids.length} series from Trending.` });
    } else if (action === 'setFeatured') {
      await Series.updateMany({ _id: { $in: ids } }, { $set: { isFeatured: true } });
      return res.status(200).json({ success: true, message: `Set ${ids.length} series as Hero Banner.` });
    } else if (action === 'unsetFeatured') {
      await Series.updateMany({ _id: { $in: ids } }, { $set: { isFeatured: false } });
      return res.status(200).json({ success: true, message: `Removed ${ids.length} series from Hero Banner.` });
    }

    return res.status(400).json({ success: false, message: 'Invalid action specified.' });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a season for a series
 * @route   POST /api/v1/series/:id/seasons
 * @access  Private (Admin only)
 */
exports.createSeason = async (req, res, next) => {
  try {
    const series = await Series.findById(req.params.id);
    if (!series) {
      return res.status(404).json({ success: false, message: 'Series not found' });
    }

    const seasonNumber = Number(req.body.seasonNumber) || 1;
    let season = await Season.findOne({ series: series._id, seasonNumber });
    if (!season) {
      season = await Season.create({
        ...req.body,
        series: series._id,
        seasonNumber,
      });
    } else {
      if (req.body.title) season.title = req.body.title;
      if (req.body.description) season.description = req.body.description;
      if (req.body.posterUrl) season.posterUrl = req.body.posterUrl;
      await season.save();
    }

    // Update totalSeasons count in series
    const totalSeasons = await Season.countDocuments({ series: series._id });
    await Series.findByIdAndUpdate(series._id, { totalSeasons });

    res.status(200).json({
      success: true,
      message: 'Season ready',
      data: season,
    });
  } catch (error) {
    next(error);
  }
};

const sanitizeEpisodePayload = (body) => {
  if (body.videoUrl && typeof body.videoUrl === 'string') {
    body.videoUrl = unmaskStreamUrl(body.videoUrl.trim());
  }
  if (body.subtitles && Array.isArray(body.subtitles)) {
    body.subtitles = body.subtitles
      .filter((s) => s && typeof s.url === 'string' && s.url.trim().length > 0)
      .map((s) => ({
        lang: s.lang || 'English',
        code: s.code || 'en',
        url: s.url.trim(),
        isDefault: !!s.isDefault,
      }));
  }
  if (body.servers && Array.isArray(body.servers)) {
    body.servers = body.servers
      .filter((s) => s && typeof s.url === 'string' && s.url.trim().length > 0)
      .map((s, idx) => ({
        name: s.name || `Server ${idx + 1}`,
        url: unmaskStreamUrl(s.url.trim()),
        quality: s.quality || '4K UHD',
      }));
  }
  if (body.videoUrl && typeof body.videoUrl === 'string' && body.videoUrl.trim()) {
    const trimmedVideoUrl = body.videoUrl.trim();
    if (!body.servers || body.servers.length === 0) {
      body.servers = [
        {
          name: 'Server 1 (Primary 4K)',
          url: trimmedVideoUrl,
          quality: '4K UHD',
        },
      ];
    } else if (body.servers[0]) {
      body.servers[0].url = trimmedVideoUrl;
    }
  }
};

/**
 * @desc    Create an episode in a season (Upsert to prevent duplicates)
 * @route   POST /api/v1/series/:seriesId/seasons/:seasonId/episodes
 * @access  Private (Admin only)
 */
exports.createEpisode = async (req, res, next) => {
  try {
    const { seriesId, seasonId } = req.params;
    const episodeNumber = Number(req.body.episodeNumber) || 1;

    sanitizeEpisodePayload(req.body);

    let episode = await Episode.findOne({ season: seasonId, episodeNumber });
    if (episode) {
      Object.assign(episode, req.body, { series: seriesId, season: seasonId, episodeNumber });
      await episode.save();
    } else {
      episode = await Episode.create({
        ...req.body,
        series: seriesId,
        season: seasonId,
        episodeNumber,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Episode saved successfully',
      data: episode,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single episode details
 * @route   GET /api/v1/episodes/:id
 * @access  Public
 */
exports.getEpisode = async (req, res, next) => {
  try {
    const episode = await Episode.findById(req.params.id)
      .populate('series', 'title posterUrl')
      .populate('season', 'seasonNumber title');

    if (!episode) {
      return res.status(404).json({ success: false, message: 'Episode not found' });
    }

    // Increment views
    episode.views += 1;
    await episode.save();

    const maskedEpisode = await maskMediaUrlsInDoc(episode, req);

    res.status(200).json({
      success: true,
      data: maskedEpisode,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete episode
 * @route   DELETE /api/v1/series/episodes/:id
 * @access  Private (Admin only)
 */
exports.deleteEpisode = async (req, res, next) => {
  try {
    const episode = await Episode.findByIdAndDelete(req.params.id);
    if (!episode) {
      return res.status(404).json({ success: false, message: 'Episode not found' });
    }
    res.status(200).json({
      success: true,
      message: 'Episode deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update episode
 * @route   PUT /api/v1/series/episodes/:id
 * @access  Private (Admin only)
 */
exports.updateEpisode = async (req, res, next) => {
  try {
    sanitizeEpisodePayload(req.body);
    const episode = await Episode.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!episode) {
      return res.status(404).json({ success: false, message: 'Episode not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Episode updated successfully',
      data: episode,
    });
  } catch (error) {
    next(error);
  }
};


exports.incrementViews = async (req, res, next) => {
  try {
    const series = await Series.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!series) {
      return res.status(404).json({ success: false, message: "Series not found" });
    }
    res.status(200).json({ success: true, data: { views: series.views } });
  } catch (error) {
    next(error);
  }
};
