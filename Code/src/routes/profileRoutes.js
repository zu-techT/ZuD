const express = require('express');
const { getProfiles, createProfile, updateProfile, deleteProfile, verifyPin, getWatchProgress, saveWatchProgress, removeWatchProgress } = require('../controllers/profileController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect); // All profile routes require authentication

router
  .route('/')
  .get(getProfiles)
  .post(createProfile);

router
  .route('/:profileId')
  .put(updateProfile)
  .delete(deleteProfile);

router.post('/:profileId/verify-pin', verifyPin);

router
  .route('/:profileId/progress')
  .get(getWatchProgress)
  .post(saveWatchProgress);

router
  .route('/:profileId/progress/:mediaId')
  .delete(removeWatchProgress);

module.exports = router;
