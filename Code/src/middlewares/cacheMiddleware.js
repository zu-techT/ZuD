const memoryCache = new Map();

/**
 * In-Memory High-Speed API Response Cache
 * @param {number} defaultTtlSeconds - Cache duration in seconds (default: 60s)
 */
function apiCache(defaultTtlSeconds = 60) {
  return (req, res, next) => {
    // Automatically purge in-memory cache on any mutating operation
    if (['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
      clearApiCache();
      return next();
    }

    // Only cache GET requests
    if (req.method !== 'GET') {
      return next();
    }

    // Never cache private authenticated user requests
    if (req.headers.authorization) {
      return next();
    }

    // Skip caching for private, administrative, dynamic or user-specific routes
    const privateRoutes = ['/auth', '/users', '/admin', '/watchlist', '/subscriptions', '/upload'];
    if (privateRoutes.some((route) => req.originalUrl.includes(route))) {
      return next();
    }

    const key = req.originalUrl;
    const cachedItem = memoryCache.get(key);

    if (cachedItem && cachedItem.expiry > Date.now()) {
      res.setHeader('X-Cache', 'HIT');
      res.setHeader('X-Response-Time', '<1ms');
      return res.status(200).json(cachedItem.data);
    }

    // Intercept res.json
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      // Only cache successful 200 responses
      if (res.statusCode === 200 && body && body.success !== false) {
        memoryCache.set(key, {
          data: body,
          expiry: Date.now() + defaultTtlSeconds * 1000,
        });
      }
      res.setHeader('X-Cache', 'MISS');
      return originalJson(body);
    };

    next();
  };
}

/**
 * Clear all cached items or matching keys
 */
function clearApiCache() {
  const size = memoryCache.size;
  memoryCache.clear();
  return size;
}

module.exports = {
  apiCache,
  clearApiCache,
  memoryCache,
};
