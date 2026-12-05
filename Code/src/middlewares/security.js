const rateLimit = require('express-rate-limit');

/**
 * General API rate limiter (protects against DDoS / flooding)
 * Generous 3000 requests per 15 minutes, with localhost exempted
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const ip = req.ip || req.connection?.remoteAddress || '';
    return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1' || ip.includes('localhost');
  },
  message: {
    success: false,
    message: 'Too many requests from this IP address, please try again after 15 minutes.',
  },
});

/**
 * Strict Auth rate limiter (protects against Brute-Force password guessing)
 * 60 attempts per 15 minutes, with localhost exempted
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const ip = req.ip || req.connection?.remoteAddress || '';
    return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1' || ip.includes('localhost');
  },
  message: {
    success: false,
    message: 'Too many login or registration attempts. Please try again after 15 minutes.',
  },
});

/**
 * Prevent Privilege Escalation
 * Strips 'role' parameter from request bodies on public endpoints
 */
const preventRoleTampering = (req, res, next) => {
  if (req.body && req.body.role) {
    delete req.body.role;
  }
  next();
};

module.exports = {
  apiLimiter,
  authLimiter,
  preventRoleTampering,
};
