const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const genreRoutes = require('./genreRoutes');
const movieRoutes = require('./movieRoutes');
const seriesRoutes = require('./seriesRoutes');
const watchlistRoutes = require('./watchlistRoutes');
const adminRoutes = require('./adminRoutes');
const subscriptionRoutes = require('./subscriptionRoutes');
const settingsRoutes = require('./settingsRoutes');
const reviewRoutes = require('./reviewRoutes');
const uploadRoutes = require('./uploadRoutes');
const languageRoutes = require('./languageRoutes');
const profileRoutes = require('./profileRoutes');
const validateApiKey = require('../middlewares/apiKeyMiddleware');
const { apiCache } = require('../middlewares/cacheMiddleware');

// API Health Check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Dramora API is active and operational',
    timestamp: new Date().toISOString(),
  });
});

// High-Speed In-Memory Cache (60s TTL)
router.use(apiCache(60));

// Validate API Key for mobile clients
router.use(validateApiKey);

// Mount modular sub-routers
router.use('/auth', authRoutes);
router.use('/genres', genreRoutes);
router.use('/movies', movieRoutes);
router.use('/series', seriesRoutes);
router.use('/watchlist', watchlistRoutes);
router.use('/admin', adminRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/settings', settingsRoutes);
router.use('/reviews', reviewRoutes);
router.use('/upload', uploadRoutes);
router.use('/languages', languageRoutes);
router.use('/profiles', profileRoutes);

const shortDramaRoutes = require('./shortDramaRoutes');
router.use('/short-dramas', shortDramaRoutes);

module.exports = router;
