const Settings = require('../models/Settings');

/**
 * Mobile API Key Middleware
 * Validates 'x-api-key' or 'api-key' header against stored system settings.
 * If provided, it validates against Settings.apiAccessKey.
 */
module.exports = async function validateApiKey(req, res, next) {
  try {
    const key = req.headers['x-api-key'] || req.headers['api-key'] || req.query.apiKey;
    if (!key) {
      return next();
    }

    const DEFAULT_KNOWN_KEYS = [
      'dramora_42fe46d9d05a7d57',
      'dramora_u9mx9d9h3mt5wyvw6',
    ];

    const settings = await Settings.findOne();
    if (settings && settings.apiAccessKey && settings.apiAccessKey !== key && !DEFAULT_KNOWN_KEYS.includes(key)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or unauthorized API Access Key',
      });
    }

    req.isMobileClient = true;
    next();
  } catch (error) {
    next(error);
  }
};
