const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getUsers,
  createUser,
  updateUser,
  updateUserRole,
  toggleUserStatus,
  purgeCache,
  deleteUser,
  getActors,
  deleteActor,
} = require('../controllers/adminController');
const { protect } = require('../middlewares/authMiddleware');
const { requireAdmin, requirePermission } = require('../middlewares/adminMiddleware');

router.use(protect, requireAdmin); // All admin routes require admin role

router.get('/stats', getDashboardStats);

// User Management Routes (Protected by 'users' permission)
router.get('/users', requirePermission('users'), getUsers);
router.post('/users', requirePermission('users'), createUser);
router.put('/users/:id', requirePermission('users'), updateUser);
router.delete('/users/:id', requirePermission('users'), deleteUser);
router.put('/users/:id/role', requirePermission('users'), updateUserRole);
router.put('/users/:id/status', requirePermission('users'), toggleUserStatus);
router.post('/purge-cache', purgeCache);

// Cast & Actors Routes
router.get('/actors', getActors);
router.post('/actors/delete', deleteActor);

// Push Notifications
const { sendBroadcastPush } = require('../controllers/adminController');
router.post('/send-push', sendBroadcastPush);

module.exports = router;
