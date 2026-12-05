require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const Movie = require('../models/Movie');
const Series = require('../models/Series');
const Episode = require('../models/Episode');
const { unmaskStreamUrl } = require('../utils/streamSecurity');

async function runMigration() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dramora';
  console.log('Connecting to MongoDB...');
  await mongoose.connect(mongoUri);
  console.log('Connected successfully. Scanning for tokenized video URLs...\n');

  let updatedMovies = 0;
  let updatedEpisodes = 0;

  // Scan movies
  const movies = await Movie.find();
  for (const movie of movies) {
    let changed = false;

    if (movie.videoUrl && movie.videoUrl.includes('/api/v1/stream/video?token=')) {
      const restored = unmaskStreamUrl(movie.videoUrl);
      console.log(`[Movie] "${movie.title}" videoUrl:`);
      console.log(`  FROM: ${movie.videoUrl.substring(0, 50)}...`);
      console.log(`  TO:   ${restored}`);
      movie.videoUrl = restored;
      changed = true;
    }

    if (Array.isArray(movie.servers)) {
      movie.servers.forEach((srv, idx) => {
        if (srv.url && srv.url.includes('/api/v1/stream/video?token=')) {
          const restored = unmaskStreamUrl(srv.url);
          console.log(`[Movie Server] "${movie.title}" [${idx}]:`);
          console.log(`  TO: ${restored}`);
          srv.url = restored;
          changed = true;
        }
      });
    }

    if (changed) {
      await movie.save();
      updatedMovies++;
    }
  }

  // Scan episodes
  const episodes = await Episode.find();
  for (const ep of episodes) {
    let changed = false;

    if (ep.videoUrl && ep.videoUrl.includes('/api/v1/stream/video?token=')) {
      const restored = unmaskStreamUrl(ep.videoUrl);
      console.log(`[Episode] "${ep.title}" videoUrl:`);
      console.log(`  FROM: ${ep.videoUrl.substring(0, 50)}...`);
      console.log(`  TO:   ${restored}`);
      ep.videoUrl = restored;
      changed = true;
    }

    if (Array.isArray(ep.servers)) {
      ep.servers.forEach((srv, idx) => {
        if (srv.url && srv.url.includes('/api/v1/stream/video?token=')) {
          const restored = unmaskStreamUrl(srv.url);
          console.log(`[Episode Server] "${ep.title}" [${idx}]:`);
          console.log(`  TO: ${restored}`);
          srv.url = restored;
          changed = true;
        }
      });
    }

    if (changed) {
      await ep.save();
      updatedEpisodes++;
    }
  }

  console.log(`\n========================================`);
  console.log(`Migration Complete:`);
  console.log(`- Movies updated:   ${updatedMovies}`);
  console.log(`- Episodes updated: ${updatedEpisodes}`);
  console.log(`========================================\n`);

  await mongoose.disconnect();
  process.exit(0);
}

runMigration().catch((err) => {
  console.error('Migration failed with error:', err);
  process.exit(1);
});
