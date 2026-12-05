const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
  getAuthProviders,
  socialLogin,
  phoneLogin,
  sendPhoneOtp,
  getOAuthUrl,
  oauthCallback,
  getDevices,
  revokeDevice,
  revokeAllOtherDevices,
  deleteAccount,
} = require('../controllers/authController');
const { protect } = require('../middlewares/authMiddleware');
const { authLimiter, preventRoleTampering } = require('../middlewares/security');

// Public Auth Provider Configuration & Access Control
router.get('/providers', getAuthProviders);

// Strict brute-force rate limiter on login & registration
router.post('/register', authLimiter, preventRoleTampering, register);
router.post('/login', authLimiter, login);

// Social Logins (Google, Facebook, X, Phone)
router.get('/:provider/url', getOAuthUrl);
router.post('/social', authLimiter, socialLogin);
router.post('/phone/send-otp', authLimiter, sendPhoneOtp);
router.post('/phone', authLimiter, phoneLogin);
router.get('/:provider/callback', oauthCallback);

router.get('/me', protect, getMe);
router.put('/profile', protect, preventRoleTampering, updateProfile);
router.delete('/account', protect, deleteAccount);

// Connected Device Session Management
router.get('/devices', protect, getDevices);
router.delete('/devices/:deviceId', protect, revokeDevice);
router.post('/devices/logout-others', protect, revokeAllOtherDevices);

router.post('/forgotpassword', authLimiter, forgotPassword);
router.post('/forgot-password', authLimiter, forgotPassword);
router.put('/resetpassword/:resettoken', authLimiter, resetPassword);
router.put('/reset-password/:resettoken', authLimiter, resetPassword);

module.exports = router;
