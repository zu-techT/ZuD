const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { protect } = require('../middlewares/authMiddleware');

const rootUploadsDir = path.resolve(__dirname, '../../public/uploads');

// Ensure root and subdirectories exist
const subDirs = [
  'images',
  'images/movies',
  'images/series',
  'images/shorts',
  'images/actors',
  'images/payments',
  'images/avatars',
  'images/flags',
  'videos',
  'videos/shorts',
  'subtitles',
  'temp',
];

subDirs.forEach((sub) => {
  const full = path.join(rootUploadsDir, sub);
  if (!fs.existsSync(full)) {
    fs.mkdirSync(full, { recursive: true });
  }
});

/**
 * Validates real file type using binary magic bytes.
 * Returns { isValid: boolean, mime: string, ext: string }
 */
function validateMagicBytes(filePath) {
  try {
    const buffer = Buffer.alloc(512);
    const fd = fs.openSync(filePath, 'r');
    const bytesRead = fs.readSync(fd, buffer, 0, 512, 0);
    fs.closeSync(fd);

    if (bytesRead < 4) {
      return { isValid: false, reason: 'File is too small or empty' };
    }

    // JPEG
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { isValid: true, mime: 'image/jpeg', ext: '.jpg', type: 'image' };
    }

    // PNG
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return { isValid: true, mime: 'image/png', ext: '.png', type: 'image' };
    }

    // GIF
    const headerStr6 = buffer.toString('ascii', 0, 6);
    if (headerStr6 === 'GIF87a' || headerStr6 === 'GIF89a') {
      return { isValid: true, mime: 'image/gif', ext: '.gif', type: 'image' };
    }

    // WebP
    const riff = buffer.toString('ascii', 0, 4);
    const webp = buffer.toString('ascii', 8, 12);
    if (riff === 'RIFF' && webp === 'WEBP') {
      return { isValid: true, mime: 'image/webp', ext: '.webp', type: 'image' };
    }

    // PDF
    const headerStr5 = buffer.toString('ascii', 0, 5);
    if (headerStr5 === '%PDF-') {
      return { isValid: true, mime: 'application/pdf', ext: '.pdf', type: 'document' };
    }

    // MP4 / MOV
    if (bytesRead >= 12) {
      const ftyp = buffer.toString('ascii', 4, 8);
      if (ftyp === 'ftyp') {
        return { isValid: true, mime: 'video/mp4', ext: '.mp4', type: 'video' };
      }
    }

    // WebM / Matroska
    if (buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
      return { isValid: true, mime: 'video/webm', ext: '.webm', type: 'video' };
    }

    // Subtitles (VTT / SRT)
    const contentSample = buffer.toString('utf8', 0, bytesRead);
    // Strict XSS check: No HTML/script elements allowed in text files
    const dangerousPatterns = /<script|<html|<body|<iframe|<embed|<object|javascript:|onerror=|onload=/i;
    if (dangerousPatterns.test(contentSample)) {
      return { isValid: false, reason: 'Potentially malicious HTML or script tags detected in text file' };
    }

    if (contentSample.startsWith('WEBVTT')) {
      return { isValid: true, mime: 'text/vtt', ext: '.vtt', type: 'subtitle' };
    }

    // SRT subtitle pattern: starts with number followed by timestamp arrow
    if (/^\s*\d+\s+[\r\n]+\d{2}:\d{2}:\d{2}/.test(contentSample)) {
      return { isValid: true, mime: 'text/plain', ext: '.srt', type: 'subtitle' };
    }

    return { isValid: false, reason: 'File signature does not match any allowed media format.' };
  } catch (err) {
    return { isValid: false, reason: err.message };
  }
}

// Upload destination for initial temp write
const tempStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(rootUploadsDir, 'temp'));
  },
  filename: function (req, file, cb) {
    const randomHex = crypto.randomBytes(16).toString('hex');
    cb(null, `tmp_${Date.now()}_${randomHex}.upload`);
  },
});

const upload = multer({
  storage: tempStorage,
  limits: { fileSize: 2048 * 1024 * 1024 }, // 2GB
});

/**
 * @desc    Upload Single File (Images, Videos, Subtitles, Receipts)
 *          - Strictly validates binary magic bytes
 *          - Generates safe extension server-side
 *          - Enforces role-based permissions
 * @route   POST /api/v1/upload
 * @access  Private / Authenticated
 */
router.post('/', protect, upload.single('file'), async (req, res) => {
  const tempPath = req.file?.path;

  try {
    if (!req.file || !tempPath || !fs.existsSync(tempPath)) {
      return res.status(400).json({ success: false, message: 'No file uploaded or upload stream failed.' });
    }

    // Binary magic bytes validation
    const validation = validateMagicBytes(tempPath);
    if (!validation.isValid) {
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
      return res.status(400).json({
        success: false,
        message: `Invalid file content: ${validation.reason || 'Unsupported format'}. Only genuine images, videos, subtitles, and PDFs are permitted.`,
      });
    }

    const isAdmin = req.user && req.user.role === 'admin';
    const folder = (req.query.folder || req.body?.folder || '').toLowerCase().trim();

    // Role-based access control
    if (!isAdmin) {
      // Non-admins can only upload avatars or payment receipts
      if (folder !== 'avatars' && folder !== 'payments' && folder !== 'receipts') {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        return res.status(403).json({
          success: false,
          message: 'Access denied: Regular users may only upload profile avatars and payment receipts.',
        });
      }

      // Non-admins cannot upload video files
      if (validation.type === 'video') {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        return res.status(403).json({
          success: false,
          message: 'Video upload is restricted to administrative staff.',
        });
      }

      // Max 5MB for non-admin uploads
      const stats = fs.statSync(tempPath);
      if (stats.size > 5 * 1024 * 1024) {
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
        return res.status(400).json({
          success: false,
          message: 'File size exceeds maximum allowed 5MB limit for user uploads.',
        });
      }
    }

    // Resolve destination folder
    let destSubDir = 'images';
    let urlPrefix = '/uploads/images';

    if (validation.type === 'video') {
      if (folder === 'shorts' || folder === 'short-dramas') {
        destSubDir = 'videos/shorts';
        urlPrefix = '/uploads/videos/shorts';
      } else {
        destSubDir = 'videos';
        urlPrefix = '/uploads/videos';
      }
    } else if (validation.type === 'subtitle') {
      destSubDir = 'subtitles';
      urlPrefix = '/uploads/subtitles';
    } else if (validation.type === 'document' || folder === 'payments' || folder === 'receipts') {
      destSubDir = 'images/payments';
      urlPrefix = '/uploads/images/payments';
    } else if (folder === 'movies') {
      destSubDir = 'images/movies';
      urlPrefix = '/uploads/images/movies';
    } else if (folder === 'series') {
      destSubDir = 'images/series';
      urlPrefix = '/uploads/images/series';
    } else if (folder === 'shorts' || folder === 'short-dramas') {
      destSubDir = 'images/shorts';
      urlPrefix = '/uploads/images/shorts';
    } else if (folder === 'actors' || folder === 'cast') {
      destSubDir = 'images/actors';
      urlPrefix = '/uploads/images/actors';
    } else if (folder === 'avatars') {
      destSubDir = 'images/avatars';
      urlPrefix = '/uploads/images/avatars';
    } else if (folder === 'flags') {
      destSubDir = 'images/flags';
      urlPrefix = '/uploads/images/flags';
    }

    // Generate safe unique filename
    const targetDir = path.join(rootUploadsDir, destSubDir);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }

    const safePrefix = folder.replace(/[^a-z0-9_-]/g, '') || 'file';
    const randomHex = crypto.randomBytes(8).toString('hex');
    const safeFilename = `${safePrefix}_${Date.now()}_${randomHex}${validation.ext}`;
    const finalPath = path.join(targetDir, safeFilename);

    // Move file from temp to final destination
    fs.renameSync(tempPath, finalPath);

    const relativeUrl = `${urlPrefix}/${safeFilename}`;
    const stats = fs.statSync(finalPath);

    return res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        url: relativeUrl,
        filename: safeFilename,
        mimetype: validation.mime,
        size: stats.size,
      },
    });
  } catch (error) {
    if (tempPath && fs.existsSync(tempPath)) {
      try {
        fs.unlinkSync(tempPath);
      } catch (_) {}
    }
    console.error('[Upload Handler Error]:', error);
    return res.status(500).json({ success: false, message: error.message || 'File upload failed' });
  }
});

module.exports = router;
