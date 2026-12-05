const express = require('express');
const router = express.Router();
const { getSettings, updateSettings, getMobileConfig, generateApiKey, sendTestEmail } = require('../controllers/settingsController');
const { protect } = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/adminMiddleware');

const { testConnection } = require('../utils/storageService');

router.get('/mobile-config', getMobileConfig);
router.get('/', getSettings);
router.put('/', protect, requirePermission('settings'), updateSettings);
router.post('/', protect, requirePermission('settings'), updateSettings);
router.post('/generate-key', protect, requirePermission('settings'), generateApiKey);
router.post('/test-email', protect, requirePermission('settings'), sendTestEmail);

// Test Storage Connection
router.post('/test-storage', protect, requirePermission('settings'), async (req, res) => {
  try {
    const { provider, config } = req.body;
    const result = await testConnection(provider, config);
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;
