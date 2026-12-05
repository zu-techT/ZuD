const express = require('express');
const router = express.Router();
const { handleSecureStream } = require('../controllers/streamController');

// Standard query token route: /api/v1/stream/video?token=...
router.get('/video', handleSecureStream);

// Path param token route: /api/v1/stream/video/:token
router.get('/video/:token', (req, res, next) => {
  req.query.token = req.params.token;
  handleSecureStream(req, res, next);
});

// HLS and chunk proxy route: /api/v1/stream/hls
router.get('/hls', handleSecureStream);

module.exports = router;
