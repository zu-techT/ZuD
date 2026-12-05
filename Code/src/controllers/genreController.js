const Genre = require('../models/Genre');
const Movie = require('../models/Movie');
const Series = require('../models/Series');

/**
 * @desc    Get all genres
 * @route   GET /api/v1/genres
 * @access  Public
 */
exports.getGenres = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.all !== 'true') {
      filter.isActive = true;
    }
    if (req.query.featured === 'true') {
      filter.isFeatured = true;
    }

    const genres = await Genre.find(filter).sort({ order: 1, name: 1 }).lean();

    // Optionally include movies and series for each genre (e.g. for Home Page carousels)
    if (req.query.includeContent === 'true') {
      for (const g of genres) {
        const [genreMovies, genreSeries] = await Promise.all([
          Movie.find({ genres: g._id }).select('title slug posterUrl backdropUrl rating releaseYear quality duration genres').limit(12).lean(),
          Series.find({ genres: g._id }).select('title slug posterUrl backdropUrl rating releaseYear totalSeasons genres').limit(12).lean(),
        ]);
        g.movies = genreMovies;
        g.series = genreSeries;
        g.totalTitles = genreMovies.length + genreSeries.length;
      }
    }

    res.status(200).json({
      success: true,
      count: genres.length,
      data: genres,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single genre by ID or slug
 * @route   GET /api/v1/genres/:id
 * @access  Public
 */
exports.getGenre = async (req, res, next) => {
  try {
    const query = req.params.id.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: req.params.id }
      : { slug: req.params.id };

    const genre = await Genre.findOne(query);

    if (!genre) {
      return res.status(404).json({
        success: false,
        message: 'Genre not found',
      });
    }

    res.status(200).json({
      success: true,
      data: genre,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new genre
 * @route   POST /api/v1/genres
 * @access  Private (Admin only)
 */
exports.createGenre = async (req, res, next) => {
  try {
    const { name, slug, isFeatured, icon, description, order } = req.body;
    let customSlug = slug;
    if (customSlug && typeof customSlug === 'string' && customSlug.trim()) {
      customSlug = customSlug.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    } else if (name) {
      customSlug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    }

    const genre = await Genre.create({
      name: name?.trim(),
      slug: customSlug,
      isFeatured: isFeatured === true || isFeatured === 'true',
      icon: icon || 'film',
      description: description || '',
      order: Number(order) || 0,
    });

    res.status(201).json({
      success: true,
      message: 'Genre created successfully',
      data: genre,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update genre
 * @route   PUT /api/v1/genres/:id
 * @access  Private (Admin only)
 */
exports.updateGenre = async (req, res, next) => {
  try {
    const { name, slug, isFeatured, icon, description, order, isActive } = req.body;
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (slug !== undefined) {
      updateData.slug = slug ? slug.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') : undefined;
    }
    if (isFeatured !== undefined) updateData.isFeatured = isFeatured === true || isFeatured === 'true';
    if (icon !== undefined) updateData.icon = icon;
    if (description !== undefined) updateData.description = description;
    if (order !== undefined) updateData.order = Number(order) || 0;
    if (isActive !== undefined) updateData.isActive = isActive;

    const genre = await Genre.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!genre) {
      return res.status(404).json({
        success: false,
        message: 'Genre not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Genre updated successfully',
      data: genre,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete genre
 * @route   DELETE /api/v1/genres/:id
 * @access  Private (Admin only)
 */
exports.deleteGenre = async (req, res, next) => {
  try {
    const genre = await Genre.findByIdAndDelete(req.params.id);

    if (!genre) {
      return res.status(404).json({
        success: false,
        message: 'Genre not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Genre deleted successfully',
      data: {},
    });
  } catch (error) {
    next(error);
  }
};
