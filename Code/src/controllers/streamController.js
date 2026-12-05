const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { getStreamSettings, verifyStreamToken } = require('../utils/streamSecurity');

// Allowed streaming extensions strictly limited to media files
const ALLOWED_STREAM_EXTENSIONS = new Set([
  '.mp4', '.m4v', '.webm', '.ogv', '.ogg', '.mkv',
  '.m3u8', '.ts', '.mp3', '.aac', '.vtt', '.srt'
]);

/**
 * Maps common file extensions to MIME types
 */
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.mp4':
    case '.m4v':
      return 'video/mp4';
    case '.webm':
      return 'video/webm';
    case '.ogg':
    case '.ogv':
      return 'video/ogg';
    case '.mkv':
      return 'video/x-matroska';
    case '.m3u8':
      return 'application/vnd.apple.mpegurl';
    case '.ts':
      return 'video/mp2t';
    case '.mp3':
      return 'audio/mpeg';
    case '.aac':
      return 'audio/aac';
    case '.vtt':
      return 'text/vtt';
    case '.srt':
      return 'text/plain';
    default:
      return 'video/mp4';
  }
}

/**
 * Validates and safely resolves a local media file path.
 * Guarantees zero path traversal outside public/uploads and blocks sensitive file access.
 */
function resolveLocalPath(relativePath) {
  if (!relativePath || typeof relativePath !== 'string') return null;

  // Extension validation
  const ext = path.extname(relativePath).toLowerCase();
  if (!ALLOWED_STREAM_EXTENSIONS.has(ext)) {
    console.warn(`[Stream Security] Blocked attempt to stream non-media file: ${relativePath}`);
    return null;
  }

  // Allowed root directory for streaming
  const allowedUploadsDir = path.resolve(__dirname, '../../public/uploads');

  // Strip leading slashes, backslashes, and redundant 'uploads/' prefix
  let clean = relativePath.trim().replace(/^[\\\/]+/, '');
  if (clean.toLowerCase().startsWith('uploads/') || clean.toLowerCase().startsWith('uploads\\')) {
    clean = clean.substring(8);
  }

  // Resolve absolute path from public/uploads
  const resolvedPath = path.resolve(allowedUploadsDir, clean);

  // Path traversal check
  if (!resolvedPath.startsWith(allowedUploadsDir + path.sep)) {
    console.warn(`[Stream Security] Path traversal blocked: ${relativePath} -> ${resolvedPath}`);
    return null;
  }

  if (fs.existsSync(resolvedPath) && !fs.statSync(resolvedPath).isDirectory()) {
    return resolvedPath;
  }

  // Fallback inside uploads/videos/
  const videoFallback = path.resolve(allowedUploadsDir, 'videos', path.basename(clean));
  if (
    videoFallback.startsWith(allowedUploadsDir + path.sep) &&
    fs.existsSync(videoFallback) &&
    !fs.statSync(videoFallback).isDirectory()
  ) {
    return videoFallback;
  }

  return null;
}

/**
 * Validates remote stream URL to strictly prevent Server-Side Request Forgery (SSRF)
 */
function isSsrfSafeUrl(remoteUrl) {
  try {
    const parsed = new URL(remoteUrl);
    // Only HTTP and HTTPS
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    // Disallow loopback, local domains, and AWS/cloud metadata services
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '::1' ||
      hostname.endsWith('.internal') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.lan')
    ) {
      return false;
    }

    // Disallow IPv4 private ranges (RFC 1918 & RFC 3927 link-local)
    const ipMatch = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ipMatch) {
      const b0 = parseInt(ipMatch[1], 10);
      const b1 = parseInt(ipMatch[2], 10);
      if (b0 === 10) return false;
      if (b0 === 127) return false;
      if (b0 === 169 && b1 === 254) return false; // AWS metadata IP 169.254.169.254
      if (b0 === 172 && b1 >= 16 && b1 <= 31) return false;
      if (b0 === 192 && b1 === 168) return false;
      if (b0 === 0) return false;
    }

    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Streams a local video file using HTTP 206 Partial Content
 */
function streamLocalFile(req, res, filePath) {
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch (err) {
    return res.status(404).json({ success: false, message: 'Stream file not found' });
  }

  const fileSize = stat.size;
  const range = req.headers.range;
  const mimeType = getMimeType(filePath);

  // Prevent caching of protected stream chunks
  res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

    if (start >= fileSize || end >= fileSize || start > end) {
      res.setHeader('Content-Range', `bytes */${fileSize}`);
      return res.status(416).json({ success: false, message: 'Requested range not satisfiable' });
    }

    const chunkSize = end - start + 1;
    const fileStream = fs.createReadStream(filePath, { start, end });

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': mimeType,
    });

    fileStream.pipe(res);
    fileStream.on('error', (streamErr) => {
      console.error('Local stream pipe error:', streamErr);
      if (!res.headersSent) res.status(500).end();
    });
  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Accept-Ranges': 'bytes',
      'Content-Type': mimeType,
    });

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
    fileStream.on('error', (streamErr) => {
      console.error('Local stream pipe error:', streamErr);
      if (!res.headersSent) res.status(500).end();
    });
  }
}

/**
 * Proxies verified remote stream with Range forwarding and SSRF protection
 */
function streamRemoteUrl(req, res, remoteUrl) {
  if (!isSsrfSafeUrl(remoteUrl)) {
    console.warn(`[SSRF Protection] Blocked proxy request to unsafe target: ${remoteUrl}`);
    return res.status(403).json({ success: false, message: 'Streaming from target address is forbidden.' });
  }

  try {
    const parsedUrl = new URL(remoteUrl);
    const client = parsedUrl.protocol === 'https:' ? https : http;

    const headers = {
      'User-Agent': req.headers['user-agent'] || 'Dramora-Stream-Proxy/2.0',
    };

    if (req.headers.range) {
      headers.range = req.headers.range;
    }

    const proxyReq = client.get(remoteUrl, { headers, timeout: 15000 }, (remoteRes) => {
      const statusCode = remoteRes.statusCode || 200;

      const forwardHeaders = ['content-type', 'content-length', 'content-range', 'accept-ranges'];
      forwardHeaders.forEach((h) => {
        if (remoteRes.headers[h]) {
          res.setHeader(h, remoteRes.headers[h]);
        }
      });

      res.setHeader('Cache-Control', 'private, no-cache, no-store');
      res.writeHead(statusCode);

      remoteRes.pipe(res);
      remoteRes.on('error', (err) => {
        console.error('Remote stream pipe error:', err);
        if (!res.headersSent) res.status(502).end();
      });
    });

    proxyReq.on('error', (err) => {
      console.error('Remote stream connection error:', err);
      if (!res.headersSent) {
        res.status(502).json({ success: false, message: 'Failed to connect to remote stream server' });
      }
    });

    proxyReq.on('timeout', () => {
      proxyReq.destroy();
      if (!res.headersSent) {
        res.status(504).json({ success: false, message: 'Remote stream gateway timeout' });
      }
    });

    req.on('close', () => {
      proxyReq.destroy();
    });
  } catch (err) {
    console.error('Stream proxy error:', err);
    res.status(400).json({ success: false, message: 'Invalid remote stream URL' });
  }
}

/**
 * Main Secure Stream Handler
 * @route GET /api/v1/stream/video
 */
exports.handleSecureStream = async (req, res, next) => {
  try {
    const token = req.query.token || req.headers['x-stream-token'];

    // Signed token verification
    if (!token) {
      return res.status(403).json({
        success: false,
        message: 'Stream access denied: valid token required',
      });
    }

    const settings = await getStreamSettings();
    const protection = settings.videoProtection || {};
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || '';
    const secretKey = protection.secretKey || process.env.STREAM_SECRET_KEY;

    if (!secretKey) {
      return res.status(500).json({
        success: false,
        message: 'Stream security secret is not configured on the server.',
      });
    }

    const verification = verifyStreamToken(token, clientIp, secretKey);

    if (!verification.valid) {
      return res.status(403).json({
        success: false,
        message: `Stream access denied: ${verification.reason || 'Invalid token'}`,
      });
    }

    const target = verification.target;

    // Check if target is remote URL
    if (target.startsWith('http://') || target.startsWith('https://')) {
      return streamRemoteUrl(req, res, target);
    }

    // Local media stream
    const localFilePath = resolveLocalPath(target);
    if (!localFilePath) {
      return res.status(404).json({
        success: false,
        message: 'Media file not found',
      });
    }

    return streamLocalFile(req, res, localFilePath);
  } catch (error) {
    next(error);
  }
};
