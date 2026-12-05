/**
 * Kids Safe Mode Content Filtering Utility
 * Restricts catalog queries strictly to child-safe age ratings: G, PG, TV-Y, TV-Y7, TV-G, TV-PG
 */

const KIDS_ALLOWED_AGE_RATINGS = ['G', 'PG', 'TV-Y', 'TV-Y7', 'TV-G', 'TV-PG'];

/**
 * Checks whether the current request is operating under Kids Safe Mode.
 * Checks query param (isKids=true or kids=true), header (X-Kids-Mode: true),
 * or active user profile if specified.
 */
function isKidsRequest(req) {
  if (req.query.isKids === 'true' || req.query.kids === 'true') return true;
  if (req.headers['x-kids-mode'] === 'true') return true;
  
  if (req.user && req.user.profiles && req.user.profiles.length > 0) {
    const activeProfileId = req.headers['x-profile-id'] || req.query.profileId;
    if (activeProfileId) {
      const activeProf = req.user.profiles.id(activeProfileId) || req.user.profiles.find(p => p._id.toString() === activeProfileId.toString());
      if (activeProf && activeProf.isKids) return true;
    }
  }

  return false;
}

/**
 * Applies Kids Mode filtering to a Mongoose query filter object.
 */
function applyKidsFilter(filter, req) {
  if (isKidsRequest(req)) {
    filter.ageRating = { $in: KIDS_ALLOWED_AGE_RATINGS };
  } else if (req.query.ageRating && req.query.ageRating !== 'all') {
    filter.ageRating = req.query.ageRating;
  }
  return filter;
}

/**
 * Verifies if an individual title is safe for kids.
 */
function isTitleKidsSafe(titleDoc) {
  if (!titleDoc) return false;
  if (titleDoc.isKidsSafe === true) return true;
  const rating = (titleDoc.ageRating || '').toUpperCase().trim();
  return KIDS_ALLOWED_AGE_RATINGS.includes(rating);
}

module.exports = {
  KIDS_ALLOWED_AGE_RATINGS,
  isKidsRequest,
  applyKidsFilter,
  isTitleKidsSafe,
};
