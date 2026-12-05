const path = require('path');
const fs = require('fs');

const publicDir = path.resolve(__dirname, '../../public');
const uploadsDir = path.join(publicDir, 'uploads');

/**
 * Safely delete a local file from public/uploads/
 * Skips default fallback assets, system icons, and external URLs.
 */
function deleteLocalFile(url) {
  if (!url || typeof url !== 'string') return;

  let localPath = url.trim();

  // If it's an absolute URL pointing to local server, extract the /uploads/... part
  if (localPath.startsWith('http://') || localPath.startsWith('https://')) {
    const idx = localPath.indexOf('/uploads/');
    if (idx === -1) return; // External URL (e.g. youtube, s3, etc.)
    localPath = localPath.substring(idx);
  }

  // Must start with /uploads/ or uploads/
  if (!localPath.startsWith('/uploads/') && !localPath.startsWith('uploads/')) {
    return;
  }

  // Prevent deleting system default templates/avatars/flags
  const protectedKeywords = [
    'default_channel',
    'default-avatar',
    'avatar-',
    '/flags/',
    'placeholder',
    'no-poster',
    'logo-icon-'
  ];
  if (protectedKeywords.some((keyword) => localPath.includes(keyword))) {
    return;
  }

  try {
    const relativeClean = localPath.replace(/^\/+/, '');
    const absoluteFilePath = path.resolve(publicDir, relativeClean);

    // Security check: ensure path is strictly inside public/uploads
    if (!absoluteFilePath.startsWith(uploadsDir)) {
      return;
    }

    if (fs.existsSync(absoluteFilePath)) {
      const stat = fs.statSync(absoluteFilePath);
      if (stat.isFile()) {
        fs.unlinkSync(absoluteFilePath);
        console.log(`[FileCleaner] Successfully deleted local file: ${absoluteFilePath}`);
      }
    }
  } catch (err) {
    console.error(`[FileCleaner] Error deleting file (${localPath}):`, err.message);
  }
}

/**
 * Delete all associated media files for a movie, series, actor, channel, etc.
 */
function deleteMediaFiles(doc) {
  if (!doc) return;

  if (doc.posterUrl) deleteLocalFile(doc.posterUrl);
  if (doc.backdropUrl) deleteLocalFile(doc.backdropUrl);
  if (doc.videoUrl) deleteLocalFile(doc.videoUrl);
  if (doc.trailerUrl) deleteLocalFile(doc.trailerUrl);
  if (doc.downloadUrl) deleteLocalFile(doc.downloadUrl);
  if (doc.logoUrl) deleteLocalFile(doc.logoUrl);
  if (doc.avatar) deleteLocalFile(doc.avatar);
  if (doc.profileUrl) deleteLocalFile(doc.profileUrl);
  if (doc.icon) deleteLocalFile(doc.icon);
  if (doc.image) deleteLocalFile(doc.image);

  if (Array.isArray(doc.servers)) {
    doc.servers.forEach((s) => s && s.url && deleteLocalFile(s.url));
  }
  if (Array.isArray(doc.subtitles)) {
    doc.subtitles.forEach((s) => s && s.url && deleteLocalFile(s.url));
  }
}

module.exports = {
  deleteLocalFile,
  deleteMediaFiles,
};
