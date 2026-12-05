const express = require('express');
const router = express.Router();
const {
  getPlans,
  subscribe,
  getMySubscription,
  cancelSubscription,
  createPlan,
  updatePlan,
  deletePlan,
  getAllSubscriptions,
  submitOfflinePayment,
  getMyOfflinePayments,
  getAdminOfflinePayments,
  approveOfflinePayment,
  verifySession,
  capturePayPalOrder,
  rejectOfflinePayment,
  updateFreePlanConfig,
  getCoinPackages,
  claimDailyCoins,
  purchaseCoins,
} = require('../controllers/subscriptionController');
const { protect } = require('../middlewares/authMiddleware');
const { requirePermission } = require('../middlewares/adminMiddleware');

// Public Plans and Packages
router.get('/plans', getPlans);
router.get('/coins/packages', getCoinPackages);

// Payment Verification (Authenticated)
router.get('/verify-session/:sessionId', protect, verifySession);
router.post('/paypal/capture-order', protect, capturePayPalOrder);

// User Protected Subscription & Coins
router.post('/subscribe', protect, subscribe);
router.get('/me', protect, getMySubscription);
router.post('/cancel', protect, cancelSubscription);
router.post('/offline-payment', protect, submitOfflinePayment);
router.get('/my-offline-payments', protect, getMyOfflinePayments);
router.post('/coins/claim-daily', protect, claimDailyCoins);
router.post('/coins/purchase', protect, purchaseCoins);

// Admin Protected
router.put('/admin/free-plan', protect, requirePermission('plans'), updateFreePlanConfig);
router.post('/admin/plans', protect, requirePermission('plans'), createPlan);
router.put('/admin/plans/:id', protect, requirePermission('plans'), updatePlan);
router.delete('/admin/plans/:id', protect, requirePermission('plans'), deletePlan);
router.get('/admin/all', protect, requirePermission('plans'), getAllSubscriptions);
router.get('/admin/offline-payments', protect, requirePermission('plans'), getAdminOfflinePayments);
router.put('/admin/offline-payments/:id/approve', protect, requirePermission('plans'), approveOfflinePayment);
router.put('/admin/offline-payments/:id/reject', protect, requirePermission('plans'), rejectOfflinePayment);

module.exports = router;
