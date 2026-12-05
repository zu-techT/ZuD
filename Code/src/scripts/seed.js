require('dotenv').config();
const mongoose = require('mongoose');
const Genre = require('../models/Genre');
const Movie = require('../models/Movie');
const Series = require('../models/Series');
const Season = require('../models/Season');
const Episode = require('../models/Episode');
const Plan = require('../models/Plan');
const ShortDrama = require('../models/ShortDrama');

const plansData = [
  {
    name: 'Standard Pro',
    slug: 'standard-pro',
    description: 'Full HD video on 2 screens simultaneously with no ads.',
    price: 9.99,
    interval: 'month',
    resolution: '1080p FHD',
    maxScreens: 2,
    adFree: true,
    canDownload: false,
    hasVipContent: true,
    tvAppAccess: true,
    prioritySupport: false,
    features: ['Full HD 1080p Quality', 'Watch on Mobile, Web & TV', 'Unlimited Movies & Series', 'Zero Advertisements'],
    badge: 'Popular',
    isPopular: true,
  },
  {
    name: 'Premium Ultra 4K',
    slug: 'premium-ultra-4k',
    description: 'Ultra 4K + HDR with Spatial Audio on up to 4 devices.',
    price: 19.99,
    interval: 'month',
    resolution: '4K UHD + HDR',
    maxScreens: 4,
    adFree: true,
    canDownload: true,
    hasVipContent: true,
    tvAppAccess: true,
    prioritySupport: true,
    features: ['4K UHD + HDR Streaming', 'Dolby Atmos Spatial Audio', 'Watch on 4 Devices at once', 'Offline Downloads', 'VIP Early Premieres'],
    badge: 'Best Value',
    isPopular: false,
  },
];

const genresData = [
  { name: 'Action', slug: 'action', icon: 'zap', description: 'High-octane excitement and adventures' },
  { name: 'Sci-Fi', slug: 'sci-fi', icon: 'compass', description: 'Futuristic and scientific wonder' },
  { name: 'Drama', slug: 'drama', icon: 'heart', description: 'Compelling stories and emotional journeys' },
  { name: 'Thriller', slug: 'thriller', icon: 'alert-circle', description: 'Heart-pounding suspense and mystery' },
  { name: 'Comedy', slug: 'comedy', icon: 'smile', description: 'Fun, humor, and entertainment' },
  { name: 'Horror', slug: 'horror', icon: 'eye', description: 'Terrifying tales and supernatural frights' },
];

const moviesData = [
  {
    title: 'CyberRunner 2099',
    description: 'In a dystopian neon city controlled by artificial intelligence, a rogue operative uncovers a conspiracy that threatens humanity.',
    posterUrl: '/placeholder-poster.svg',
    backdropUrl: '/placeholder-backdrop.svg',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    videoType: 'mp4',
    trailerUrl: 'https://www.youtube.com/watch?v=R2U85489RMg',
    duration: 128,
    releaseYear: 2024,
    rating: 8.9,
    ageRating: 'PG-13',
    quality: '4K UHD',
    isFeatured: true,
    isTrending: true,
    views: 14200,
    director: 'Denis Villeneuve',
    cast: ['Alex Mercer', 'Elena Rostova', 'Marcus Vance'],
  },
  {
    title: 'Interstellar Odyssey',
    description: 'A daring expedition journeys through a recently discovered wormhole to identify a viable habitable world for mankind.',
    posterUrl: '/placeholder-poster.svg',
    backdropUrl: '/placeholder-backdrop.svg',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    videoType: 'mp4',
    trailerUrl: 'https://www.youtube.com/watch?v=zSWdZVtXT7E',
    duration: 154,
    releaseYear: 2024,
    rating: 9.2,
    ageRating: 'PG-13',
    quality: '4K UHD',
    isFeatured: true,
    isTrending: true,
    views: 28500,
    director: 'Christopher Nolan',
    cast: ['John David', 'Jessica Chastain', 'Michael Caine'],
  },
  {
    title: 'Shadows of the Kingdom',
    description: 'An epic tale of deception, medieval honor, and rival factions fighting for supreme dominion over ancient lands.',
    posterUrl: '/placeholder-poster.svg',
    backdropUrl: '/placeholder-backdrop.svg',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    videoType: 'mp4',
    trailerUrl: 'https://www.youtube.com/watch?v=1g3_CFmnU7k',
    duration: 140,
    releaseYear: 2023,
    rating: 8.5,
    ageRating: '18+',
    quality: '4K UHD',
    isFeatured: false,
    isTrending: true,
    views: 19400,
    director: 'Ridley Scott',
    cast: ['Christian Bale', 'Eva Green', 'Liam Neeson'],
  },
  {
    title: 'Neon Drift: Tokyo Protocol',
    description: 'Underground high-stakes street racing collides with international corporate espionage across nighttime neon highways.',
    posterUrl: '/placeholder-poster.svg',
    backdropUrl: '/placeholder-backdrop.svg',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    videoType: 'mp4',
    trailerUrl: 'https://www.youtube.com/watch?v=0kQ8i2F74yY',
    duration: 110,
    releaseYear: 2024,
    rating: 7.9,
    ageRating: 'PG-13',
    quality: 'FHD',
    isFeatured: false,
    isTrending: false,
    views: 9200,
    director: 'Justin Lin',
    cast: ['Kenji Sato', 'Mia Toretto', 'Sung Kang'],
  },
];

const seedDatabase = async () => {
  try {
    console.log('[Seeder] Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[Seeder] Connected.');

    console.log('[Seeder] Clearing old catalog data (preserving Users)...');
    await mongoose.connection.collection('genres').drop().catch(() => {});
    await mongoose.connection.collection('movies').drop().catch(() => {});
    await mongoose.connection.collection('series').drop().catch(() => {});
    await mongoose.connection.collection('seasons').drop().catch(() => {});
    await mongoose.connection.collection('episodes').drop().catch(() => {});
    await mongoose.connection.collection('plans').drop().catch(() => {});

    console.log('[Seeder] Inserting Subscription Plans...');
    await Plan.insertMany(plansData);

    console.log('[Seeder] Inserting Genres...');
    const createdGenres = await Genre.insertMany(genresData);
    const actionGenre = createdGenres.find((g) => g.name === 'Action');
    const sciFiGenre = createdGenres.find((g) => g.name === 'Sci-Fi');
    const dramaGenre = createdGenres.find((g) => g.name === 'Drama');

    console.log('[Seeder] Inserting Movies...');
    const moviesWithGenres = moviesData.map((m, idx) => ({
      ...m,
      genres: idx % 2 === 0 ? [actionGenre._id, sciFiGenre._id] : [dramaGenre._id, sciFiGenre._id],
    }));
    await Movie.insertMany(moviesWithGenres);

    console.log('[Seeder] Inserting Series, Seasons & Episodes in separate collections...');
    const sampleSeries = await Series.create({
      title: 'Echoes of the Quantum Void',
      description: 'A squad of astrophysicists detect anomalous spatial signals originating from an abandoned deep-space relay.',
      posterUrl: '/placeholder-poster.svg',
      backdropUrl: '/placeholder-backdrop.svg',
      trailerUrl: 'https://www.youtube.com/watch?v=R2U85489RMg',
      genres: [sciFiGenre._id, dramaGenre._id],
      totalSeasons: 1,
      releaseYear: 2024,
      rating: 9.1,
      ageRating: 'TV-MA',
      quality: '4K UHD',
      isFeatured: true,
      isTrending: true,
      views: 31200,
      status: 'Ongoing',
      cast: ['David Harbour', 'Winona Ryder', 'Finn Wolfhard'],
    });

    const season1 = await Season.create({
      series: sampleSeries._id,
      seasonNumber: 1,
      title: 'Season 1: The Signal',
      description: 'The discovery of the signal triggers unprecedented worldwide events.',
      releaseYear: 2024,
    });

    await Episode.create([
      {
        series: sampleSeries._id,
        season: season1._id,
        episodeNumber: 1,
        title: 'Episode 1: First Contact',
        description: 'The listening station detects an unmistakable harmonic sequence.',
        thumbnailUrl: '/placeholder-poster.svg',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
        duration: 52,
      },
      {
        series: sampleSeries._id,
        season: season1._id,
        episodeNumber: 2,
        title: 'Episode 2: Deep Transit',
        description: 'The crew embarks on an emergency reconnaissance sortie.',
        thumbnailUrl: '/placeholder-poster.svg',
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
        duration: 48,
      },
    ]);

    console.log('[Seeder] Inserting Short Dramas (Vertical Drama style)...');
    await mongoose.connection.collection('shortdramas').drop().catch(() => {});
    await ShortDrama.create([
      {
        title: "Billionaire's Secret Bride",
        description: "Forced into an arranged marriage with the reclusive tech tycoon, she discovers his secret double life.",
        posterUrl: '/uploads/images/avatars/avatar-5.svg',
        backdropUrl: '/placeholder-backdrop.svg',
        releaseYear: 2024,
        genres: [dramaGenre._id],
        status: 'Ongoing',
        isPremium: false,
        freeEpisodesCount: 3,
        totalViews: 45200,
        totalLikes: 12400,
        episodes: [
          {
            title: 'Episode 1: The Encounter',
            episodeNumber: 1,
            videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
            duration: 120,
            isFree: true,
            views: 24000,
            likes: 6200
          },
          {
            title: 'Episode 2: The Contract',
            episodeNumber: 2,
            videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
            duration: 115,
            isFree: true,
            views: 18000,
            likes: 4800
          },
          {
            title: 'Episode 3: The Mask Falls',
            episodeNumber: 3,
            videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
            duration: 130,
            isFree: false,
            views: 12000,
            likes: 3100
          }
        ]
      },
      {
        title: "Revenge of the Fallen Heiress",
        description: "Betrayed by her fiancé and disowned by her family, she returns five years later with a global empire.",
        posterUrl: '/placeholder-poster.svg',
        backdropUrl: '/placeholder-backdrop.svg',
        releaseYear: 2024,
        genres: [dramaGenre._id, actionGenre._id],
        status: 'Ongoing',
        isPremium: false,
        freeEpisodesCount: 2,
        totalViews: 38900,
        totalLikes: 9800,
        episodes: [
          {
            title: 'Episode 1: Cast Away',
            episodeNumber: 1,
            videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyBlazes.mp4',
            duration: 110,
            isFree: true,
            views: 21000,
            likes: 5400
          },
          {
            title: 'Episode 2: The Grand Gala',
            episodeNumber: 2,
            videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
            duration: 125,
            isFree: true,
            views: 17000,
            likes: 4200
          }
        ]
      }
    ]);

    console.log('[Seeder] Database successfully seeded with rich streaming content!');
    process.exit(0);
  } catch (error) {
    console.error('[Seeder] Error seeding database:', error.message);
    process.exit(1);
  }
};

seedDatabase();
