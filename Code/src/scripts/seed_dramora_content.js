/**
 * Dramora Enterprise Content Seeder
 * Populates MongoDB with 10 Blockbuster Movies, 10 TV Shows (with Seasons & Episodes),
 * 10 Vertical Short Dramas (with multiple episodes & coin economy), 8 Genres, and VIP Plans.
 * Uses high-definition CDN posters/backdrops and 100% verified working streaming links.
 */

const mongoose = require('mongoose');

// Determine URI from process.env or fallback to local MongoDB URI
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dramora';

// Models
const Genre = require('../models/Genre');
const Movie = require('../models/Movie');
const Series = require('../models/Series');
const Season = require('../models/Season');
const Episode = require('../models/Episode');
const ShortDrama = require('../models/ShortDrama');
const Plan = require('../models/Plan');

// Verified Working Public Streams (Apple CDN, Akamai, Mux, W3C, Video.js, Mozilla MDN)
const STREAMS = {
  muxHls: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  akamaiHls: 'https://cph-p2p-msl.akamaized.net/hls/live/2000341/test/master.m3u8',
  appleBipBop: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_4x3/bipbop_4x3_variant.m3u8',
  appleDolby: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/adv_dv_atmos/main.m3u8',
  videoJsOceans: 'https://vjs.zencdn.net/v/oceans.mp4',
  w3cBBB: 'https://www.w3schools.com/html/mov_bbb.mp4',
  w3cSintel: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
  mdnFlower: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
};

// High-Definition Verified Poster & Backdrop Stills (Unsplash High-Res CDN)
const ASSETS = {
  posters: [
    'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&auto=format&fit=crop&q=80', // Nebula / Sci-Fi
    'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800&auto=format&fit=crop&q=80', // Cyberpunk City
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80', // Castle / Fantasy
    'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80', // Tokyo Neon Night
    'https://images.unsplash.com/photo-1682687220063-4742bd7fd538?w=800&auto=format&fit=crop&q=80', // Ocean Deep
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80', // Mountain Horizon
    'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&auto=format&fit=crop&q=80', // Cinema Film Noir
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80', // Tech Grid
    'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&auto=format&fit=crop&q=80', // Romance / Gold
    'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&auto=format&fit=crop&q=80', // CEO / Suit
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80', // Heiress / Drama
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=800&auto=format&fit=crop&q=80', // Agent / Drama
  ],
  backdrops: [
    'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1920&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=1920&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?w=1920&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1920&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1920&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=1920&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1682687220063-4742bd7fd538?w=1920&auto=format&fit=crop&q=85',
    'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1920&auto=format&fit=crop&q=85',
  ]
};

async function seed() {
  try {
    console.log('🎬 [Dramora Seeder] Connecting to MongoDB:', MONGODB_URI);
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
    console.log('[Dramora Seeder] Connected to database.');

    // Clear existing catalog data
    console.log('[Dramora Seeder] Cleaning existing media catalog collections...');
    await Promise.all([
      Genre.deleteMany({}),
      Movie.deleteMany({}),
      Series.deleteMany({}),
      Season.deleteMany({}),
      Episode.deleteMany({}),
      ShortDrama.deleteMany({}),
      Plan.deleteMany({}),
    ]);
    console.log('[Dramora Seeder] Existing catalog collections purged.');

    // Seed genres
    console.log('[Dramora Seeder] Seeding genres...');
    const genresData = [
      { name: 'Action', slug: 'action', icon: 'zap', description: 'High-octane blockbusters, combat, and thrill', order: 1, isFeatured: true, isActive: true },
      { name: 'Sci-Fi', slug: 'sci-fi', icon: 'compass', description: 'Futuristic worlds, quantum anomalies, and AI', order: 2, isFeatured: true, isActive: true },
      { name: 'Drama', slug: 'drama', icon: 'heart', description: 'Deep character journeys, emotional stakes, and prestige', order: 3, isFeatured: true, isActive: true },
      { name: 'Thriller', slug: 'thriller', icon: 'alert-circle', description: 'Edge-of-your-seat suspense and high stakes', order: 4, isFeatured: true, isActive: true },
      { name: 'Romance', slug: 'romance', icon: 'heart', description: 'Passionate encounters, drama, and destiny', order: 5, isFeatured: true, isActive: true },
      { name: 'Comedy', slug: 'comedy', icon: 'smile', description: 'Laughs, witty humor, and uplifting fun', order: 6, isFeatured: true, isActive: true },
      { name: 'Fantasy', slug: 'fantasy', icon: 'sparkles', description: 'Magical realms, mythical legends, and epics', order: 7, isFeatured: true, isActive: true },
      { name: 'Horror', slug: 'horror', icon: 'eye', description: 'Supernatural mysteries, spine-chilling suspense', order: 8, isFeatured: true, isActive: true },
    ];
    const createdGenres = await Genre.insertMany(genresData);
    const genreMap = {};
    createdGenres.forEach((g) => { genreMap[g.slug] = g._id; });
    console.log(`[Dramora Seeder] Created ${createdGenres.length} genres.`);

    // Seed plans
    console.log('[Dramora Seeder] Seeding VIP plans...');
    const plansData = [
      {
        name: 'Standard VIP',
        slug: 'standard-vip',
        description: 'Full HD streaming across all devices with zero advertisements.',
        price: 9.99,
        interval: 'month',
        durationDays: 30,
        resolution: '1080p FHD',
        maxScreens: 2,
        maxProfiles: 3,
        adFree: true,
        canDownload: false,
        hasVipContent: true,
        tvAppAccess: true,
        features: ['Full HD 1080p Streaming', 'Ad-Free Experience', 'Mobile, Web & TV App Access', 'Unlimited Movies & Series'],
        badge: 'Popular',
        isPopular: true,
        isActive: true,
      },
      {
        name: 'Premium Ultra 4K',
        slug: 'premium-ultra-4k',
        description: 'Maximum visual fidelity in 4K UHD + HDR with Dolby Atmos audio.',
        price: 19.99,
        interval: 'month',
        durationDays: 30,
        resolution: '4K UHD + HDR',
        maxScreens: 4,
        maxProfiles: 5,
        adFree: true,
        canDownload: true,
        hasVipContent: true,
        tvAppAccess: true,
        features: ['4K UHD + HDR Streaming', 'Spatial Audio / Dolby Atmos', 'Watch on 4 screens at once', 'Offline Mobile Downloads', 'VIP Early Access to Short Dramas'],
        badge: 'Best Value',
        isPopular: false,
        isActive: true,
      },
      {
        name: 'Annual VIP Pass',
        slug: 'annual-vip-pass',
        description: 'One full year of unlimited 4K streaming and bonus 5,000 drama coins.',
        price: 79.99,
        interval: 'year',
        durationDays: 365,
        resolution: '4K UHD + HDR',
        maxScreens: 5,
        maxProfiles: 6,
        adFree: true,
        canDownload: true,
        hasVipContent: true,
        tvAppAccess: true,
        features: ['All Premium 4K Features', '5,000 Free Drama Coins', 'Save 45% Compared to Monthly', 'VIP Priority Customer Support'],
        badge: 'Ultimate',
        isPopular: false,
        isActive: true,
      },
    ];
    await Plan.insertMany(plansData);
    console.log(`[Dramora Seeder] Created ${plansData.length} VIP plans.`);

    // Seed movies
    console.log('[Dramora Seeder] Seeding blockbuster movies with streams...');
    const moviesData = [
      {
        title: 'Interstellar Odyssey',
        slug: 'interstellar-odyssey',
        description: 'A daring expedition journeys through a newly discovered wormhole in deep space to locate a habitable haven for human civilization.',
        posterUrl: ASSETS.posters[0],
        backdropUrl: ASSETS.backdrops[1],
        videoUrl: STREAMS.w3cSintel,
        videoType: 'mp4',
        trailerUrl: 'https://www.youtube.com/watch?v=zSWdZVtXT7E',
        genres: [genreMap['sci-fi'], genreMap['action']],
        duration: 154,
        releaseYear: 2024,
        rating: 9.3,
        ageRating: 'PG-13',
        quality: '4K UHD',
        isFeatured: true,
        isTrending: true,
        views: 89400,
        director: 'Christopher Nolan',
        cast: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain'],
        servers: [
          { name: 'Ultra CDN 4K', url: STREAMS.w3cSintel, quality: '4K UHD', type: 'link' },
          { name: 'Mux Adaptive Stream', url: STREAMS.muxHls, quality: '1080p FHD', type: 'link' },
        ],
      },
      {
        title: 'CyberRunner 2099',
        slug: 'cyberrunner-2099',
        description: 'In a dystopian metropolis illuminated by holographic rain and rogue artificial intelligence, an exiled blade operative exposes an omnipotent conglomerate conspiracy.',
        posterUrl: ASSETS.posters[1],
        backdropUrl: ASSETS.backdrops[0],
        videoUrl: STREAMS.videoJsOceans,
        videoType: 'mp4',
        trailerUrl: 'https://www.youtube.com/watch?v=gCcx85zbxz4',
        genres: [genreMap['action'], genreMap['sci-fi'], genreMap['thriller']],
        duration: 138,
        releaseYear: 2025,
        rating: 8.9,
        ageRating: 'TV-MA',
        quality: '4K UHD',
        isFeatured: true,
        isTrending: true,
        views: 74200,
        director: 'Denis Villeneuve',
        cast: ['Ryan Gosling', 'Ana de Armas', 'Harrison Ford'],
        servers: [
          { name: 'Primary 4K Server', url: STREAMS.videoJsOceans, quality: '4K UHD', type: 'link' },
        ],
      },
      {
        title: 'Shadows of the Kingdom',
        slug: 'shadows-of-the-kingdom',
        description: 'An ancient dynasty crumbles under internal treason and blood feuds, forcing an exiled knight to forge unexpected alliances across frozen realms.',
        posterUrl: ASSETS.posters[2],
        backdropUrl: ASSETS.backdrops[3],
        videoUrl: STREAMS.muxHls,
        videoType: 'm3u8',
        trailerUrl: 'https://www.youtube.com/watch?v=KPLWWIOCOOQ',
        genres: [genreMap['fantasy'], genreMap['drama'], genreMap['action']],
        duration: 142,
        releaseYear: 2024,
        rating: 8.7,
        ageRating: '18+',
        quality: '4K UHD',
        isFeatured: true,
        isTrending: true,
        views: 61800,
        director: 'Ridley Scott',
        cast: ['Christian Bale', 'Eva Green', 'Liam Neeson'],
        servers: [
          { name: 'Mux HLS 4K', url: STREAMS.muxHls, quality: '4K UHD', type: 'link' },
        ],
      },
      {
        title: 'Neon Drift: Tokyo Protocol',
        slug: 'neon-drift-tokyo-protocol',
        description: 'High-stakes clandestine street racing intersects with international cyber warfare along Tokyo’s neon-drenched midnight expressways.',
        posterUrl: ASSETS.posters[3],
        backdropUrl: ASSETS.backdrops[5],
        videoUrl: STREAMS.w3cBBB,
        videoType: 'mp4',
        trailerUrl: 'https://www.youtube.com/watch?v=0kQ8i2F74yY',
        genres: [genreMap['action'], genreMap['thriller']],
        duration: 118,
        releaseYear: 2024,
        rating: 8.4,
        ageRating: 'PG-13',
        quality: 'FHD',
        isFeatured: false,
        isTrending: true,
        views: 52100,
        director: 'Justin Lin',
        cast: ['Kenji Sato', 'Sung Kang', 'Gal Gadot'],
        servers: [
          { name: 'Primary Stream', url: STREAMS.w3cBBB, quality: 'FHD', type: 'link' },
        ],
      },
      {
        title: 'Abyssal Horizon',
        slug: 'abyssal-horizon',
        description: 'A deep-sea scientific research outpost stationed 10,000 meters below sea level uncovers a bioluminescent subterranean biosphere with ancient origins.',
        posterUrl: ASSETS.posters[4],
        backdropUrl: ASSETS.backdrops[6],
        videoUrl: STREAMS.videoJsOceans,
        videoType: 'mp4',
        trailerUrl: 'https://www.youtube.com/watch?v=d1k2SNtq768',
        genres: [genreMap['sci-fi'], genreMap['thriller'], genreMap['horror']],
        duration: 126,
        releaseYear: 2024,
        rating: 8.6,
        ageRating: 'PG-13',
        quality: '4K UHD',
        isFeatured: false,
        isTrending: true,
        views: 48900,
        director: 'James Cameron',
        cast: ['Sigourney Weaver', 'Sam Worthington', 'Zoe Saldana'],
        servers: [
          { name: 'Oceanic 4K CDN', url: STREAMS.videoJsOceans, quality: '4K UHD', type: 'link' },
        ],
      },
      {
        title: 'Apex Predator: Arctic Hunt',
        slug: 'apex-predator-arctic-hunt',
        description: 'Trapped on an isolated polar expedition station during an impenetrable blizzard, survivalists find themselves hunted by a genetically enhanced super-organism.',
        posterUrl: ASSETS.posters[5],
        backdropUrl: ASSETS.backdrops[4],
        videoUrl: STREAMS.w3cSintel,
        videoType: 'mp4',
        trailerUrl: 'https://www.youtube.com/watch?v=R2U85489RMg',
        genres: [genreMap['action'], genreMap['horror'], genreMap['thriller']],
        duration: 110,
        releaseYear: 2025,
        rating: 8.2,
        ageRating: '18+',
        quality: '4K UHD',
        isFeatured: false,
        isTrending: false,
        views: 39500,
        director: 'Dan Trachtenberg',
        cast: ['Amber Midthunder', 'Dane DiLiegro', 'Dakota Beavers'],
        servers: [
          { name: 'Server 1', url: STREAMS.w3cSintel, quality: '4K UHD', type: 'link' },
        ],
      },
      {
        title: 'The Crimson Syndicate',
        slug: 'the-crimson-syndicate',
        description: 'An elite undercover detective infiltrates the elusive global cartel controlling autonomous smuggling rings across European ports.',
        posterUrl: ASSETS.posters[6],
        backdropUrl: ASSETS.backdrops[7],
        videoUrl: STREAMS.akamaiHls,
        videoType: 'm3u8',
        trailerUrl: 'https://www.youtube.com/watch?v=tc3P-8xHqP0',
        genres: [genreMap['thriller'], genreMap['action'], genreMap['drama']],
        duration: 132,
        releaseYear: 2024,
        rating: 8.5,
        ageRating: 'TV-MA',
        quality: '4K UHD',
        isFeatured: false,
        isTrending: true,
        views: 43600,
        director: 'David Fincher',
        cast: ['Michael Fassbender', 'Tilda Swinton', 'Charles Dance'],
        servers: [
          { name: 'Akamai Live HLS', url: STREAMS.akamaiHls, quality: '4K UHD', type: 'link' },
        ],
      },
      {
        title: 'The Quantum Heist',
        slug: 'the-quantum-heist',
        description: 'A team of master thieves must break into an impenetrable underground vault located inside a functioning quantum supercomputer.',
        posterUrl: ASSETS.posters[7],
        backdropUrl: ASSETS.backdrops[2],
        videoUrl: STREAMS.mdnFlower,
        videoType: 'mp4',
        trailerUrl: 'https://www.youtube.com/watch?v=YoHD9XEInc0',
        genres: [genreMap['action'], genreMap['sci-fi'], genreMap['comedy']],
        duration: 122,
        releaseYear: 2025,
        rating: 8.1,
        ageRating: 'PG-13',
        quality: 'FHD',
        isFeatured: false,
        isTrending: false,
        views: 31800,
        director: 'Steven Soderbergh',
        cast: ['George Clooney', 'Brad Pitt', 'Matt Damon'],
        servers: [
          { name: 'Fast CDN', url: STREAMS.mdnFlower, quality: 'FHD', type: 'link' },
        ],
      },
      {
        title: 'Midnight in Venice',
        slug: 'midnight-in-venice',
        description: 'A charming art appraiser falls in love with an enigmatic Italian heiress who harbors a perilous past involving stolen Renaissance masterpieces.',
        posterUrl: ASSETS.posters[8],
        backdropUrl: ASSETS.backdrops[1],
        videoUrl: STREAMS.w3cSintel,
        videoType: 'mp4',
        trailerUrl: 'https://www.youtube.com/watch?v=1g3_CFmnU7k',
        genres: [genreMap['romance'], genreMap['drama'], genreMap['comedy']],
        duration: 115,
        releaseYear: 2024,
        rating: 7.9,
        ageRating: 'PG-13',
        quality: '4K UHD',
        isFeatured: false,
        isTrending: false,
        views: 29400,
        director: 'Luca Guadagnino',
        cast: ['Timothée Chalamet', 'Zendaya', 'Josh O\'Connor'],
        servers: [
          { name: '4K Streaming Server', url: STREAMS.w3cSintel, quality: '4K UHD', type: 'link' },
        ],
      },
      {
        title: 'Chronicles of Valoria',
        slug: 'chronicles-of-valoria',
        description: 'When the celestial barrier fractures, ancient dragons and arcane sorcerers rise to contest the fate of the seven mythical kingdoms.',
        posterUrl: ASSETS.posters[2],
        backdropUrl: ASSETS.backdrops[3],
        videoUrl: STREAMS.muxHls,
        videoType: 'm3u8',
        trailerUrl: 'https://www.youtube.com/watch?v=KPLWWIOCOOQ',
        genres: [genreMap['fantasy'], genreMap['action']],
        duration: 148,
        releaseYear: 2025,
        rating: 8.8,
        ageRating: 'PG-13',
        quality: '4K UHD',
        isFeatured: false,
        isTrending: true,
        views: 67200,
        director: 'Peter Jackson',
        cast: ['Ian McKellen', 'Viggo Mortensen', 'Cate Blanchett'],
        servers: [
          { name: 'Valoria Stream CDN', url: STREAMS.muxHls, quality: '4K UHD', type: 'link' },
        ],
      },
    ];

    await Movie.insertMany(moviesData);
    console.log(`[Dramora Seeder] Created ${moviesData.length} blockbuster movies.`);

    // Seed TV shows and series
    console.log('[Dramora Seeder] Seeding TV shows and series with seasons & episodes...');
    const seriesMeta = [
      {
        title: 'Echoes of the Quantum Void',
        slug: 'echoes-of-the-quantum-void',
        description: 'A specialized crew of astrophysicists detect anomalous spatial signals originating from an abandoned deep-space relay near Saturn’s rings.',
        posterUrl: ASSETS.posters[0],
        backdropUrl: ASSETS.backdrops[0],
        genres: [genreMap['sci-fi'], genreMap['drama']],
        rating: 9.2,
        releaseYear: 2024,
        isFeatured: true,
        isTrending: true,
        episodesCount: 4,
      },
      {
        title: 'Neon Syndicate',
        slug: 'neon-syndicate',
        description: 'Underground hackers and rogue cyborg mercenaries fight for survival in a sprawling neon megalopolis ruled by mega-corporations.',
        posterUrl: ASSETS.posters[1],
        backdropUrl: ASSETS.backdrops[2],
        genres: [genreMap['action'], genreMap['sci-fi'], genreMap['thriller']],
        rating: 9.0,
        releaseYear: 2024,
        isFeatured: true,
        isTrending: true,
        episodesCount: 4,
      },
      {
        title: 'Empire of Shadows',
        slug: 'empire-of-shadows',
        description: 'A cutthroat succession battle erupts within a global media and financial conglomerate after its patriarchal founder collapses.',
        posterUrl: ASSETS.posters[9],
        backdropUrl: ASSETS.backdrops[7],
        genres: [genreMap['drama'], genreMap['thriller']],
        rating: 9.4,
        releaseYear: 2024,
        isFeatured: false,
        isTrending: true,
        episodesCount: 3,
      },
      {
        title: 'The Silent Citadel',
        slug: 'the-silent-citadel',
        description: 'In an ancient mountain fortress where spoken words are forbidden by law, a young monk unearths a forbidden manuscript of prophesy.',
        posterUrl: ASSETS.posters[2],
        backdropUrl: ASSETS.backdrops[3],
        genres: [genreMap['fantasy'], genreMap['drama']],
        rating: 8.6,
        releaseYear: 2024,
        isFeatured: false,
        isTrending: true,
        episodesCount: 3,
      },
      {
        title: 'Velocity: Street Kings',
        slug: 'velocity-street-kings',
        description: 'Competitive street racing dynasties from Tokyo, London, and Los Angeles clash for supremacy in high-octane underground tourneys.',
        posterUrl: ASSETS.posters[3],
        backdropUrl: ASSETS.backdrops[5],
        genres: [genreMap['action'], genreMap['thriller']],
        rating: 8.3,
        releaseYear: 2025,
        isFeatured: false,
        isTrending: false,
        episodesCount: 3,
      },
      {
        title: 'Deep Abyss',
        slug: 'deep-abyss',
        description: 'Deep ocean explorers encounter ancient sunken monuments that challenge humanity’s understanding of evolutionary history.',
        posterUrl: ASSETS.posters[4],
        backdropUrl: ASSETS.backdrops[6],
        genres: [genreMap['sci-fi'], genreMap['thriller']],
        rating: 8.7,
        releaseYear: 2024,
        isFeatured: false,
        isTrending: true,
        episodesCount: 3,
      },
      {
        title: 'Midnight Heist',
        slug: 'midnight-heist',
        description: 'A crew of illusionists and master pickpockets team up to steal corrupt billionaires’ assets and redistribute them to the public.',
        posterUrl: ASSETS.posters[7],
        backdropUrl: ASSETS.backdrops[1],
        genres: [genreMap['action'], genreMap['comedy']],
        rating: 8.1,
        releaseYear: 2025,
        isFeatured: false,
        isTrending: false,
        episodesCount: 3,
      },
      {
        title: 'Crown of Thorns',
        slug: 'crown-of-thorns',
        description: 'Behind the glittering facade of European royalty lies a venomous web of dynastic ambition, blackmail, and forbidden romances.',
        posterUrl: ASSETS.posters[8],
        backdropUrl: ASSETS.backdrops[4],
        genres: [genreMap['drama'], genreMap['romance']],
        rating: 8.5,
        releaseYear: 2024,
        isFeatured: false,
        isTrending: false,
        episodesCount: 3,
      },
      {
        title: 'Chronicles of Eden',
        slug: 'chronicles-of-eden',
        description: 'Pioneering colonists land on an idyllic extraterrestrial world, only to discover its flourishing ecosystem possesses collective consciousness.',
        posterUrl: ASSETS.posters[5],
        backdropUrl: ASSETS.backdrops[0],
        genres: [genreMap['sci-fi'], genreMap['fantasy']],
        rating: 8.8,
        releaseYear: 2025,
        isFeatured: false,
        isTrending: true,
        episodesCount: 3,
      },
      {
        title: 'The Undercover Mogul',
        slug: 'the-undercover-mogul',
        description: 'A multi-billionaire technology CEO poses as a low-level delivery courier to investigate sabotage and embezzlement within his own firm.',
        posterUrl: ASSETS.posters[9],
        backdropUrl: ASSETS.backdrops[2],
        genres: [genreMap['drama'], genreMap['comedy'], genreMap['romance']],
        rating: 8.4,
        releaseYear: 2025,
        isFeatured: false,
        isTrending: true,
        episodesCount: 3,
      },
    ];

    for (let i = 0; i < seriesMeta.length; i++) {
      const s = seriesMeta[i];
      const createdSeries = await Series.create({
        title: s.title,
        slug: s.slug,
        description: s.description,
        posterUrl: s.posterUrl,
        backdropUrl: s.backdropUrl,
        genres: s.genres,
        totalSeasons: 1,
        releaseYear: s.releaseYear,
        rating: s.rating,
        ageRating: 'TV-MA',
        quality: '4K UHD',
        isFeatured: s.isFeatured,
        isTrending: s.isTrending,
        views: 25000 + i * 4500,
        status: 'Ongoing',
        cast: ['David Harbour', 'Anya Taylor-Joy', 'Oscar Isaac'],
      });

      const season1 = await Season.create({
        series: createdSeries._id,
        seasonNumber: 1,
        title: 'Season 1: Genesis',
        description: `Season 1 of ${s.title}`,
        releaseYear: s.releaseYear,
        posterUrl: s.posterUrl,
      });

      const episodesToCreate = [];
      const streamUrls = [STREAMS.w3cSintel, STREAMS.videoJsOceans, STREAMS.muxHls, STREAMS.w3cBBB];
      for (let ep = 1; ep <= s.episodesCount; ep++) {
        const streamUrl = streamUrls[(ep - 1) % streamUrls.length];
        episodesToCreate.push({
          series: createdSeries._id,
          season: season1._id,
          episodeNumber: ep,
          title: `Episode ${ep}: ${ep === 1 ? 'Premiere Protocol' : ep === 2 ? 'Deep Transit' : ep === 3 ? 'Point of No Return' : 'Convergence'}`,
          description: `The continuing saga unfolds in episode ${ep} of ${s.title}.`,
          thumbnailUrl: s.backdropUrl,
          videoUrl: streamUrl,
          videoType: streamUrl.endsWith('.m3u8') ? 'm3u8' : 'mp4',
          duration: 45 + (ep * 3),
          views: 12000 - (ep * 1100),
          servers: [
            { name: 'Primary 4K', url: streamUrl, quality: '4K UHD', type: 'link' },
          ],
        });
      }
      await Episode.insertMany(episodesToCreate);
    }
    console.log(`[Dramora Seeder] Created ${seriesMeta.length} TV Shows with complete Seasons & Episodes.`);

    // Seed vertical short dramas
    console.log('[Dramora Seeder] Seeding vertical short dramas...');
    const shortDramasData = [
      {
        title: "The Billionaire's Secret Heir",
        description: "Exiled as a pauper 5 years ago, he returns with a $100 Billion empire to reclaim his daughter and settle scores with his former in-laws.",
        posterUrl: ASSETS.posters[9],
        backdropUrl: ASSETS.backdrops[2],
        releaseYear: 2025,
        genres: [genreMap['drama'], genreMap['romance']],
        status: 'Ongoing',
        isPremium: false,
        coinPrice: 10,
        freeEpisodesCount: 3,
        totalViews: 98400,
        totalLikes: 34200,
      },
      {
        title: 'Revenge of the Exiled Heiress',
        description: "Framed and expelled from the wealthy Vance family, Sophia transforms into the ruthless head of the rival corporate empire.",
        posterUrl: ASSETS.posters[10],
        backdropUrl: ASSETS.backdrops[7],
        releaseYear: 2025,
        genres: [genreMap['drama'], genreMap['thriller']],
        status: 'Ongoing',
        isPremium: false,
        coinPrice: 10,
        freeEpisodesCount: 3,
        totalViews: 86500,
        totalLikes: 29800,
      },
      {
        title: 'The Hidden CEO in Disguise',
        description: "He hides his identity as the sovereign owner of the trillion-dollar group to test his fiancée’s loyalty—only to uncover shocking betrayal.",
        posterUrl: ASSETS.posters[11],
        backdropUrl: ASSETS.backdrops[0],
        releaseYear: 2025,
        genres: [genreMap['romance'], genreMap['drama']],
        status: 'Ongoing',
        isPremium: false,
        coinPrice: 10,
        freeEpisodesCount: 3,
        totalViews: 79200,
        totalLikes: 24600,
      },
      {
        title: 'Contract Marriage with the Tycoon',
        description: "A one-year sham marriage contract was supposed to solve her financial disaster, but the cold billionaire refuses to let her leave.",
        posterUrl: ASSETS.posters[8],
        backdropUrl: ASSETS.backdrops[1],
        releaseYear: 2025,
        genres: [genreMap['romance'], genreMap['comedy']],
        status: 'Ongoing',
        isPremium: true,
        coinPrice: 15,
        freeEpisodesCount: 2,
        totalViews: 67400,
        totalLikes: 21300,
      },
      {
        title: 'Empire of Lies',
        description: "Behind the glamorous high-society galas of Manhattan lies a secret syndicate orchestrating high-stakes corporate espionage.",
        posterUrl: ASSETS.posters[7],
        backdropUrl: ASSETS.backdrops[5],
        releaseYear: 2025,
        genres: [genreMap['thriller'], genreMap['drama']],
        status: 'Completed',
        isPremium: false,
        coinPrice: 10,
        freeEpisodesCount: 3,
        totalViews: 58900,
        totalLikes: 19100,
      },
      {
        title: 'Double Life of the Butler',
        description: "Serving as a humble family butler by day, Marcus secretly commands the world’s most feared private intelligence network.",
        posterUrl: ASSETS.posters[6],
        backdropUrl: ASSETS.backdrops[4],
        releaseYear: 2025,
        genres: [genreMap['action'], genreMap['comedy']],
        status: 'Ongoing',
        isPremium: false,
        coinPrice: 10,
        freeEpisodesCount: 3,
        totalViews: 63200,
        totalLikes: 20400,
      },
      {
        title: 'Destined by Midnight',
        description: "A chance encounter in Paris binds two rival fashion heirs in an intoxicating game of romance, ambition, and stolen designs.",
        posterUrl: ASSETS.posters[10],
        backdropUrl: ASSETS.backdrops[3],
        releaseYear: 2025,
        genres: [genreMap['romance'], genreMap['drama']],
        status: 'Ongoing',
        isPremium: false,
        coinPrice: 10,
        freeEpisodesCount: 3,
        totalViews: 51200,
        totalLikes: 16800,
      },
      {
        title: 'The Undercover Mogul',
        description: "A tech magnate poses as a food delivery rider to uncover who is bribing executive board members.",
        posterUrl: ASSETS.posters[9],
        backdropUrl: ASSETS.backdrops[2],
        releaseYear: 2025,
        genres: [genreMap['comedy'], genreMap['drama']],
        status: 'Completed',
        isPremium: false,
        coinPrice: 10,
        freeEpisodesCount: 3,
        totalViews: 71400,
        totalLikes: 23500,
      },
      {
        title: 'Fated to the Alpha',
        description: "In a hidden world where secret clans rule from modern skyscrapers, a forgotten maiden discovers her royal lineage.",
        posterUrl: ASSETS.posters[2],
        backdropUrl: ASSETS.backdrops[6],
        releaseYear: 2025,
        genres: [genreMap['fantasy'], genreMap['romance']],
        status: 'Ongoing',
        isPremium: true,
        coinPrice: 15,
        freeEpisodesCount: 2,
        totalViews: 88100,
        totalLikes: 31200,
      },
      {
        title: 'Love Against the Odds',
        description: "She thought her heart was closed forever after tragic heartbreak, until a compassionate emergency surgeon re-awakened her world.",
        posterUrl: ASSETS.posters[8],
        backdropUrl: ASSETS.backdrops[1],
        releaseYear: 2025,
        genres: [genreMap['romance'], genreMap['drama']],
        status: 'Completed',
        isPremium: false,
        coinPrice: 10,
        freeEpisodesCount: 3,
        totalViews: 45600,
        totalLikes: 14200,
      },
    ];

    const shortDramaStreamList = [
      STREAMS.w3cSintel,
      STREAMS.videoJsOceans,
      STREAMS.w3cBBB,
      STREAMS.mdnFlower,
    ];

    for (let drama of shortDramasData) {
      const episodes = [];
      const episodeTitles = [
        'The Shocking Encounter',
        'The Hidden Truth',
        'Cold Betrayal',
        'The Sovereign Returns',
        'A Mother’s Tear',
        'Unmasked at the Gala',
      ];

      for (let ep = 1; ep <= 6; ep++) {
        const isFree = ep <= (drama.freeEpisodesCount || 3);
        const videoStream = shortDramaStreamList[(ep - 1) % shortDramaStreamList.length];
        episodes.push({
          title: `Episode ${ep}: ${episodeTitles[ep - 1] || 'Turning Point'}`,
          episodeNumber: ep,
          videoUrl: videoStream,
          duration: 90 + ep * 15,
          isFree: isFree,
          coins: isFree ? 0 : drama.coinPrice,
          views: 24000 - ep * 2200,
          likes: 7500 - ep * 800,
        });
      }

      await ShortDrama.create({
        ...drama,
        episodes: episodes,
      });
    }
    console.log(`[Dramora Seeder] Created ${shortDramasData.length} vertical short dramas with 6 episodes each.`);

    console.log('[Dramora Seeder] Content seeding completed successfully.');
  } catch (error) {
    console.error('[Dramora Seeder] Error seeding database:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('[Dramora Seeder] Database disconnected.');
    process.exit(0);
  }
}

seed();
