/**
 * Require admin role middleware
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Administrator privileges required.',
    });
  }
  next();
};

/**
 * Require specific module permission middleware (RBAC)
 * @param {string} permissionKey - e.g. 'movies', 'series', 'users', 'settings', etc.
 */
const requirePermission = (permissionKey) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Administrator privileges required.',
      });
    }

    // Super administrator access
    if (req.user.isSuperAdmin === true) {
      return next();
    }

    const perms = Array.isArray(req.user.permissions) ? req.user.permissions : [];

    // Global permission access
    if (perms.includes('all')) {
      return next();
    }

    // Default unrestricted administrators
    if (perms.length === 0) {
      return next();
    }

    // Specific module permission
    if (perms.includes(permissionKey)) {
      return next();
    }

    // Inter-module permission aliases
    if (permissionKey === 'mobile' && perms.includes('settings')) {
      return next();
    }
    if (permissionKey === 'settings' && perms.includes('mobile')) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `Access denied. You do not have '${permissionKey}' permission.`,
    });
  };
};

module.exports = { requireAdmin, requirePermission };
