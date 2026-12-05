const crypto = require('crypto');
const Settings = require('../models/Settings');

// 15-second in-memory cache for settings to maximize streaming throughput
let cachedSettings = null;
let lastSettingsFetch = 0;

async function getStreamSettings() {
  const now = Date.now();
  if (cachedSettings && now - lastSettingsFetch < 15000) {
    return cachedSettings;
  }
  try {
    cachedSettings = await Settings.findOne();
    if (cachedSettings) {
      let needsSave = false;
      if (!cachedSettings.videoProtection) {
        cachedSettings.videoProtection = {
          enabled: true,
          tokenExpiryHours: 24,
          blockDirectAccess: true,
          restrictIp: false,
          antiDevTools: true,
          showWatermark: true,
          secretKey: crypto.randomBytes(32).toString('hex'),
        };
        needsSave = true;
      } else if (!cachedSettings.videoProtection.secretKey) {
        cachedSettings.videoProtection.secretKey = crypto.randomBytes(32).toString('hex');
        needsSave = true;
      }
      if (needsSave) {
        await cachedSettings.save().catch(() => {});
      }
    }
    lastSettingsFetch = now;
  } catch (err) {
    console.error('Error fetching stream settings:', err);
  }
  return cachedSettings || {};
}

/**
 * Checks if a URL is an external embed (e.g. YouTube, Vimeo)
 */
function isEmbedUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const lower = url.toLowerCase().trim();
  return (
    lower.includes('youtube.com') ||
    lower.includes('youtu.be') ||
    lower.startsWith('<iframe')
  );
}

/**
 * Normalizes a media URL: converts local host absolute URLs into relative uploads paths
 */
function normalizeMediaPath(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let clean = rawUrl.trim();

  // Strip host/protocol if it targets our local /uploads/
  const uploadsIdx = clean.indexOf('/uploads/');
  if (uploadsIdx !== -1) {
    clean = clean.substring(uploadsIdx);
  }

  return clean;
}

/**
 * Generates a signed stream token for a media URL
 */
function generateStreamToken(rawUrl, options = {}) {
  const {
    expiryHours = 24,
    clientIp = '',
    restrictIp = false,
    secretKey,
  } = options;

  if (!rawUrl || isEmbedUrl(rawUrl)) {
    return rawUrl;
  }

  // Refuse to sign tokens until a cryptographically random secret is configured
  if (!secretKey) {
    return rawUrl;
  }

  const target = normalizeMediaPath(rawUrl);
  const exp = Date.now() + Math.max(1, expiryHours) * 3600 * 1000;

  const payload = {
    t: target,
    exp,
    rnd: crypto.randomBytes(6).toString('hex'),
  };

  if (restrictIp && clientIp) {
    payload.ip = clientIp;
  }

  const payloadStr = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secretKey)
    .update(payloadStr)
    .digest('hex');

  return `${payloadStr}.${signature}`;
}

/**
 * Verifies a stream token
 */
function verifyStreamToken(token, clientIp = '', secretKey = '') {
  if (!secretKey) {
    return { valid: false, reason: 'Stream secret key is not configured' };
  }

  if (!token || typeof token !== 'string') {
    return { valid: false, reason: 'Token missing' };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Malformed token structure' };
  }

  const [payloadStr, providedSig] = parts;

  const expectedSig = crypto
    .createHmac('sha256', secretKey)
    .update(payloadStr)
    .digest('hex');

  // Constant-time comparison
  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return { valid: false, reason: 'Invalid token signature' };
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadStr, 'base64url').toString('utf8'));

    if (!payload.exp || Date.now() > payload.exp) {
      return { valid: false, reason: 'Stream link has expired' };
    }

    if (payload.ip && clientIp && payload.ip !== clientIp) {
      return { valid: false, reason: 'IP address mismatch for secure link' };
    }

    return { valid: true, target: payload.t };
  } catch (err) {
    return { valid: false, reason: 'Corrupted token payload' };
  }
}

/**
 * Builds the signed streaming URL to return to clients
 */
function buildSignedStreamUrl(rawUrl, options = {}) {
  if (!rawUrl || isEmbedUrl(rawUrl)) {
    return rawUrl;
  }

  if (!options.secretKey) {
    return rawUrl;
  }

  const token = generateStreamToken(rawUrl, options);
  if (!token || token === rawUrl) {
    return rawUrl;
  }
  return `/api/v1/stream/video?token=${encodeURIComponent(token)}`;
}

/**
 * Masks media URLs in movie / episode / series document
 */
async function maskMediaUrlsInDoc(doc, req) {
  if (!doc) return doc;

  const settings = await getStreamSettings();
  const protection = settings.videoProtection || {};

  // If protection is explicitly disabled, return unmodified doc
  if (protection.enabled === false) {
    return doc;
  }

  const secretKey = protection.secretKey || process.env.STREAM_SECRET_KEY;
  // Refuse to sign tokens until a secret is configured
  if (!secretKey) {
    return doc;
  }

  const clientIp = req?.headers['x-forwarded-for']?.split(',')[0]?.trim() || req?.ip || '';
  const options = {
    expiryHours: protection.tokenExpiryHours || 24,
    clientIp,
    restrictIp: protection.restrictIp === true,
    secretKey,
  };

  const isMongoose = typeof doc.toObject === 'function';
  const data = isMongoose ? doc.toObject() : { ...doc };

  // Mask primary videoUrl
  if (data.videoUrl && !isEmbedUrl(data.videoUrl)) {
    data.videoUrl = buildSignedStreamUrl(data.videoUrl, options);
  }

  // Mask servers list
  if (Array.isArray(data.servers)) {
    data.servers = data.servers.map((s) => {
      const serverObj = typeof s.toObject === 'function' ? s.toObject() : { ...s };
      if (serverObj.url && !isEmbedUrl(serverObj.url)) {
        serverObj.url = buildSignedStreamUrl(serverObj.url, options);
      }
      return serverObj;
    });
  }

  // If this is a Series with seasons and episodes
  if (Array.isArray(data.seasons)) {
    data.seasons = data.seasons.map((season) => {
      if (Array.isArray(season.episodes)) {
        season.episodes = season.episodes.map((ep) => {
          const epObj = { ...ep };
          if (epObj.videoUrl && !isEmbedUrl(epObj.videoUrl)) {
            epObj.videoUrl = buildSignedStreamUrl(epObj.videoUrl, options);
          }
          if (Array.isArray(epObj.servers)) {
            epObj.servers = epObj.servers.map((srv) => ({
              ...srv,
              url: isEmbedUrl(srv.url) ? srv.url : buildSignedStreamUrl(srv.url, options),
            }));
          }
          return epObj;
        });
      }
      return season;
    });
  }

  if (Array.isArray(data.episodes)) {
    data.episodes = data.episodes.map((ep) => {
      const epObj = { ...ep };
      if (epObj.videoUrl && !isEmbedUrl(epObj.videoUrl)) {
        epObj.videoUrl = buildSignedStreamUrl(epObj.videoUrl, options);
      }
      if (Array.isArray(epObj.servers)) {
        epObj.servers = epObj.servers.map((srv) => ({
          ...srv,
          url: isEmbedUrl(srv.url) ? srv.url : buildSignedStreamUrl(srv.url, options),
        }));
      }
      return epObj;
    });
  }

  return data;
}

/**
 * Unmasks a tokenized stream URL back to its raw path.
 * If it's already a raw path or embed, returns it unmodified.
 */
function unmaskStreamUrl(url) {
  if (!url || typeof url !== 'string') return url;
  try {
    const urlObj = new URL(url, 'http://localhost');
    const token = urlObj.searchParams.get('token');
    if (!token) return url;
    
    const parts = token.split('.');
    if (parts.length !== 2) return url;
    
    const payloadStr = parts[0];
    const payload = JSON.parse(Buffer.from(payloadStr, 'base64url').toString('utf8'));
    return payload.t || url;
  } catch (err) {
    return url;
  }
}

module.exports = {
  getStreamSettings,
  isEmbedUrl,
  normalizeMediaPath,
  generateStreamToken,
  verifyStreamToken,
  buildSignedStreamUrl,
  maskMediaUrlsInDoc,
  unmaskStreamUrl,
};
