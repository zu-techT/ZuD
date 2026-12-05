const mongoose = require('mongoose');
const Movie = require('../models/Movie');
const Genre = require('../models/Genre');
const { maskMediaUrlsInDoc, unmaskStreamUrl } = require('../utils/streamSecurity');
const { deleteMediaFiles } = require('../utils/fileCleaner');
const { applyKidsFilter, isKidsRequest, isTitleKidsSafe } = require('../utils/kidsFilter');

/**
 * @desc    Get all movies with filtering, sorting, pagination
 * @route   GET /api/v1/movies
 * @access  Public
 */
exports.getMovies = async (req, res, next) => {
  try {
    const { genre, search, actor, sort, page = 1, limit = 20, year, minRating, quality, status, publishStatus } = req.query;
    const filter = {};

    // Filter by publish status (Draft vs Published)
    const targetPublishStatus = publishStatus || status;
    if (targetPublishStatus && targetPublishStatus !== 'all') {
      filter.publishStatus = targetPublishStatus.toLowerCase();
    } else if (!targetPublishStatus && (!req.user || req.user.role !== 'admin')) {
      // By default, public / mobile / website requests only see published items
      filter.publishStatus = { $ne: 'draft' };
    }

    // Filter by genre (supports ObjectId, slug, or name)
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

    // Filter by quality
    if (quality && quality !== 'all') {
      filter.quality = quality;
    }

    // Filter by actor name
    if (actor) {
      filter['cast.name'] = { $regex: actor, $options: 'i' };
    }

    // Search by title, description, or actor
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'cast.name': { $regex: search, $options: 'i' } },
      ];
    }

    // Apply Kids Safe Mode restrictions (ageRating: G, PG, TV-Y, TV-Y7, TV-G, TV-PG)
    applyKidsFilter(filter, req);

    // Sorting
    let sortBy = { createdAt: -1 };
    if (sort === 'rating') sortBy = { rating: -1 };
    if (sort === 'views' || sort === 'trending') sortBy = { isTrending: -1, views: -1 };
    if (sort === 'year' || sort === 'newest') sortBy = { releaseYear: -1, createdAt: -1 };
    if (sort === 'title') sortBy = { title: 1 };

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    const total = await Movie.countDocuments(filter);
    const movies = await Movie.find(filter)
      .populate('genres', 'name slug')
      .sort(sortBy)
      .skip(skip)
      .limit(limitNum);

    const maskedMovies = await Promise.all(movies.map((m) => maskMediaUrlsInDoc(m, req)));

    res.status(200).json({
      success: true,
      count: movies.length,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      data: maskedMovies,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get featured movies (for hero banner)
 * @route   GET /api/v1/movies/featured
 * @access  Public
 */
exports.getFeaturedMovies = async (req, res, next) => {
  try {
    const filter = { isFeatured: true, publishStatus: { $ne: 'draft' } };
    applyKidsFilter(filter, req);

    const movies = await Movie.find(filter)
      .populate('genres', 'name slug')
      .limit(6)
      .sort({ rating: -1 });

    const maskedMovies = await Promise.all(movies.map((m) => maskMediaUrlsInDoc(m, req)));

    res.status(200).json({
      success: true,
      count: movies.length,
      data: maskedMovies,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get trending movies
 * @route   GET /api/v1/movies/trending
 * @access  Public
 */
exports.getTrendingMovies = async (req, res, next) => {
  try {
    const filter = { isTrending: true, publishStatus: { $ne: 'draft' } };
    applyKidsFilter(filter, req);

    const movies = await Movie.find(filter)
      .populate('genres', 'name slug')
      .limit(10)
      .sort({ views: -1, rating: -1 });

    const maskedMovies = await Promise.all(movies.map((m) => maskMediaUrlsInDoc(m, req)));

    res.status(200).json({
      success: true,
      count: movies.length,
      data: maskedMovies,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single movie by ID or slug
 * @route   GET /api/v1/movies/:id
 * @access  Public
 */
exports.getMovie = async (req, res, next) => {
  try {
    const query = req.params.id.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: req.params.id }
      : { slug: req.params.id };

    const movie = await Movie.findOne(query).populate('genres', 'name slug icon');

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Movie not found',
      });
    }

    if (isKidsRequest(req) && !isTitleKidsSafe(movie)) {
      return res.status(403).json({
        success: false,
        message: 'This title is age-restricted and not available in Kids Safe Mode.',
      });
    }

    const maskedMovie = await maskMediaUrlsInDoc(movie, req);

    res.status(200).json({
      success: true,
      data: maskedMovie,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Increment movie view count
 * @route   POST /api/v1/movies/:id/view
 * @access  Public
 */
exports.incrementViews = async (req, res, next) => {
  try {
    const movie = await Movie.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!movie) {
      return res.status(404).json({ success: false, message: 'Movie not found' });
    }

    res.status(200).json({ success: true, views: movie.views });
  } catch (error) {
    next(error);
  }
};

const sanitizeMoviePayload = (body) => {
  if (body.videoUrl && typeof body.videoUrl === 'string') {
    body.videoUrl = unmaskStreamUrl(body.videoUrl);
  }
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
  if (body.subtitles && Array.isArray(body.subtitles)) {
    body.subtitles = body.subtitles
      .filter((s) => s && typeof s.url === 'string' && s.url.trim().length > 0)
      .map((s) => ({
        lang: s.lang || s.language || 'English',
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
};

/**
 * @desc    Create new movie
 * @route   POST /api/v1/movies
 * @access  Private (Admin only)
 */
exports.createMovie = async (req, res, next) => {
  try {
    sanitizeMoviePayload(req.body);

    const movieTitle = (req.body.title || '').trim();
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const existingMovie = movieTitle
      ? await Movie.findOne({
          title: { $regex: new RegExp(`^${escapeRegex(movieTitle)}$`, 'i') },
        })
      : null;
    if (existingMovie) {
      return res.status(400).json({
        success: false,
        message: `Movie "${existingMovie.title}" already exists`,
      });
    }

    const movie = await Movie.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Movie created successfully',
      data: movie,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update movie
 * @route   PUT /api/v1/movies/:id
 * @access  Private (Admin only)
 */
exports.updateMovie = async (req, res, next) => {
  try {
    sanitizeMoviePayload(req.body);
    const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('genres', 'name');

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Movie not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Movie updated successfully',
      data: movie,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete movie
 * @route   DELETE /api/v1/movies/:id
 * @access  Private (Admin only)
 */
exports.deleteMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);

    if (!movie) {
      return res.status(404).json({
        success: false,
        message: 'Movie not found',
      });
    }

    // Delete associated uploaded local media files from disk
    deleteMediaFiles(movie);

    await movie.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Movie and associated assets deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Execute bulk action on movies
 * @route   POST /api/v1/movies/bulk-action
 * @access  Private (Admin only)
 */
exports.bulkMovieAction = async (req, res, next) => {
  try {
    const { ids, action } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one movie.' });
    }

    if (action === 'delete') {
      const movies = await Movie.find({ _id: { $in: ids } });
      for (const m of movies) {
        deleteMediaFiles(m);
      }
      await Movie.deleteMany({ _id: { $in: ids } });
      return res.status(200).json({ success: true, message: `Deleted ${movies.length} movies and associated files.` });
    } else if (action === 'publish') {
      await Movie.updateMany({ _id: { $in: ids } }, { $set: { publishStatus: 'published' } });
      return res.status(200).json({ success: true, message: `Published ${ids.length} movies.` });
    } else if (action === 'draft') {
      await Movie.updateMany({ _id: { $in: ids } }, { $set: { publishStatus: 'draft' } });
      return res.status(200).json({ success: true, message: `Moved ${ids.length} movies to Draft.` });
    } else if (action === 'setTrending') {
      await Movie.updateMany({ _id: { $in: ids } }, { $set: { isTrending: true } });
      return res.status(200).json({ success: true, message: `Set ${ids.length} movies as Trending.` });
    } else if (action === 'unsetTrending') {
      await Movie.updateMany({ _id: { $in: ids } }, { $set: { isTrending: false } });
      return res.status(200).json({ success: true, message: `Removed ${ids.length} movies from Trending.` });
    } else if (action === 'setFeatured') {
      await Movie.updateMany({ _id: { $in: ids } }, { $set: { isFeatured: true } });
      return res.status(200).json({ success: true, message: `Set ${ids.length} movies as Hero Banner.` });
    } else if (action === 'unsetFeatured') {
      await Movie.updateMany({ _id: { $in: ids } }, { $set: { isFeatured: false } });
      return res.status(200).json({ success: true, message: `Removed ${ids.length} movies from Hero Banner.` });
    }

    return res.status(400).json({ success: false, message: 'Invalid action specified.' });
  } catch (error) {
    next(error);
  }
};
