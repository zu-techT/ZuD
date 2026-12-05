const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const rootUploadsDir = path.join(__dirname, '../../public/uploads');

const targetDirs = {
  movies: path.join(rootUploadsDir, 'images/movies'),
  series: path.join(rootUploadsDir, 'images/series'),
  actors: path.join(rootUploadsDir, 'images/actors'),
  payments: path.join(rootUploadsDir, 'images/payments'),
  avatars: path.join(rootUploadsDir, 'images/avatars'),
  videos: path.join(rootUploadsDir, 'videos'),
  subtitles: path.join(rootUploadsDir, 'subtitles'),
};

// Ensure all subdirectories exist
Object.values(targetDirs).forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

async function migrateFilesAndDatabase() {
  console.log('--- Starting Uploads Organization & Migration ---');

  const files = fs.readdirSync(rootUploadsDir);
  const fileMoveMap = {}; // oldRelative -> newRelative

  for (const file of files) {
    const fullPath = path.join(rootUploadsDir, file);
    if (fs.statSync(fullPath).isDirectory()) continue;

    let targetSubdir = null;
    let targetRelative = null;

    if (file.startsWith('actor-') || file.startsWith('cast-')) {
      targetSubdir = targetDirs.actors;
      targetRelative = `/uploads/images/actors/${file}`;
    } else if (file.startsWith('poster-tv-') || file.startsWith('backdrop-tv-') || file.startsWith('ep-')) {
      targetSubdir = targetDirs.series;
      targetRelative = `/uploads/images/series/${file}`;
    } else if (file.startsWith('poster-') || file.startsWith('backdrop-')) {
      targetSubdir = targetDirs.movies;
      targetRelative = `/uploads/images/movies/${file}`;
    } else if (file.endsWith('.vtt') || file.endsWith('.srt')) {
      targetSubdir = targetDirs.subtitles;
      targetRelative = `/uploads/subtitles/${file}`;
    } else if (file.startsWith('logo-icon-') || file.startsWith('test_upload-')) {
      targetSubdir = path.join(rootUploadsDir, 'images');
      targetRelative = `/uploads/images/${file}`;
    }

    if (targetSubdir && targetRelative) {
      const destFile = path.join(targetSubdir, file);
      try {
        fs.renameSync(fullPath, destFile);
        fileMoveMap[`/uploads/${file}`] = targetRelative;
        console.log(`Moved: ${file} -> ${targetRelative}`);
      } catch (err) {
        console.error(`Error moving ${file}:`, err.message);
      }
    }
  }

  console.log(`Total files moved: ${Object.keys(fileMoveMap).length}`);

  // Connect to MongoDB and update documents
  if (process.env.MONGODB_URI) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('Connected to MongoDB. Updating database records...');

      const Movie = require('../models/Movie');
      const Series = require('../models/Series');
      const Episode = require('../models/Episode');

      // Update Movies
      const movies = await Movie.find({});
      for (const m of movies) {
        let modified = false;
        if (m.posterUrl && fileMoveMap[m.posterUrl]) {
          m.posterUrl = fileMoveMap[m.posterUrl];
          modified = true;
        }
        if (m.backdropUrl && fileMoveMap[m.backdropUrl]) {
          m.backdropUrl = fileMoveMap[m.backdropUrl];
          modified = true;
        }
        if (Array.isArray(m.cast)) {
          m.cast.forEach((c) => {
            if (c && c.profileUrl && fileMoveMap[c.profileUrl]) {
              c.profileUrl = fileMoveMap[c.profileUrl];
              modified = true;
            }
          });
        }
        if (modified) {
          m.markModified('cast');
          await m.save();
          console.log(`Updated Movie: ${m.title}`);
        }
      }

      // Update Series
      const allSeries = await Series.find({});
      for (const s of allSeries) {
        let modified = false;
        if (s.posterUrl && fileMoveMap[s.posterUrl]) {
          s.posterUrl = fileMoveMap[s.posterUrl];
          modified = true;
        }
        if (s.backdropUrl && fileMoveMap[s.backdropUrl]) {
          s.backdropUrl = fileMoveMap[s.backdropUrl];
          modified = true;
        }
        if (Array.isArray(s.cast)) {
          s.cast.forEach((c) => {
            if (c && c.profileUrl && fileMoveMap[c.profileUrl]) {
              c.profileUrl = fileMoveMap[c.profileUrl];
              modified = true;
            }
          });
        }
        if (modified) {
          s.markModified('cast');
          await s.save();
          console.log(`Updated Series: ${s.title}`);
        }
      }

      // Update Episodes
      const episodes = await Episode.find({});
      for (const ep of episodes) {
        let modified = false;
        if (ep.thumbnailUrl && fileMoveMap[ep.thumbnailUrl]) {
          ep.thumbnailUrl = fileMoveMap[ep.thumbnailUrl];
          modified = true;
        }
        if (modified) {
          await ep.save();
          console.log(`Updated Episode: ${ep.title}`);
        }
      }

      console.log('Database records updated successfully!');
      await mongoose.disconnect();
    } catch (dbErr) {
      console.error('Database migration error:', dbErr.message);
    }
  }

  console.log('--- Migration Completed Successfully ---');
}

migrateFilesAndDatabase();
