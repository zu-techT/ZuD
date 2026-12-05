import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Play, Info, Star, Calendar, Flame, Tv, Film, History, X, Search, ChevronRight } from 'lucide-react';
import MovieCard from '../components/MovieCard';
import VideoModal from '../components/VideoModal';
import { api, getInitialSettings } from '../services/api';
import { getContinueWatching, removeWatchProgress } from '../utils/watchProgress';

export default function HomePage({ searchQuery }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState(null);
  const [trending, setTrending] = useState([]);
  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [continueWatching, setContinueWatching] = useState([]);
  const [settings, setSettings] = useState(getInitialSettings);
  const [genres, setGenres] = useState([]);
  const [featuredCategories, setFeaturedCategories] = useState([]);
  const [activeGenre, setActiveGenre] = useState('');
  const [activeModal, setActiveModal] = useState(null); // { item, type }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isMoviesPage = location.pathname === '/movies';
  const isSeriesPage = location.pathname === '/series';
  const isWatchlistPage = location.pathname === '/watchlist';

  useEffect(() => {
    loadInitialData();
    setContinueWatching(getContinueWatching());
  }, [location.pathname]);

  useEffect(() => {
    const site = settings?.siteName || 'Dramora';
    if (isMoviesPage) {
      document.title = `Movies Catalog - ${site}`;
    } else if (isSeriesPage) {
      document.title = `TV Shows & Series - ${site}`;
    } else if (isWatchlistPage) {
      document.title = `My Watchlist - ${site}`;
    } else {
      document.title = `${site} - ${settings?.siteDescription || 'Stream Unlimited Movies, TV Shows & Short Dramas in 4K'}`;
    }
  }, [isMoviesPage, isSeriesPage, isWatchlistPage, settings]);

  useEffect(() => {
    if (searchQuery) {
      api.getMovies(`search=${encodeURIComponent(searchQuery)}`).then((res) => setMovies(res.data || [])).catch(() => setMovies([]));
      api.getSeries(`search=${encodeURIComponent(searchQuery)}`).then((res) => setSeries(res.data || [])).catch(() => setSeries([]));
    } else {
      loadCategoryData(activeGenre);
    }
  }, [searchQuery, activeGenre]);

  const loadInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [featRes, trendRes, genRes, setRes] = await Promise.all([
        api.getFeaturedMovies().catch(() => ({ data: [] })),
        api.getTrendingMovies().catch(() => ({ data: [] })),
        api.getGenres('includeContent=true').catch(() => ({ data: [] })),
        api.getSettings().catch(() => ({ data: null })),
      ]);

      if (featRes?.data?.length > 0) setFeatured(featRes.data[0]);
      setTrending(trendRes?.data || []);
      const allGenres = genRes?.data || [];
      setGenres(allGenres);
      const featuredCats = allGenres.filter(
        (g) => g.isFeatured && ((g.movies && g.movies.length > 0) || (g.series && g.series.length > 0))
      );
      setFeaturedCategories(featuredCats);
      if (setRes?.data) setSettings(setRes.data);

      if (isWatchlistPage) {
        api.getWatchlist().then((res) => setWatchlist(res.data || [])).catch(() => {});
      }

      await loadCategoryData('');
    } catch (err) {
      console.error('loadInitialData error:', err);
      setError('Failed to connect to streaming servers. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const loadCategoryData = async (genreId) => {
    const q = genreId ? `genre=${genreId}` : '';
    try {
      const [movRes, serRes] = await Promise.all([
        api.getMovies(q).catch(() => ({ data: [] })),
        api.getSeries(q).catch(() => ({ data: [] })),
      ]);
      setMovies(movRes?.data || []);
      setSeries(serRes?.data || []);
    } catch (err) {
      console.error('loadCategoryData error:', err);
    }
  };

  const handlePlay = (item, type = 'movie') => {
    setActiveModal({ item, type });
  };

  const handleRemoveContinue = (e, id) => {
    e.stopPropagation();
    removeWatchProgress(id);
    setContinueWatching(getContinueWatching());
  };

  if (loading && !featured && movies.length === 0 && series.length === 0) {
    return (
      <div className="min-h-screen bg-cine-dark flex flex-col items-center justify-center text-cine-muted">
        <div className="w-14 h-14 border-4 border-cine-red/30 border-t-cine-red rounded-full animate-spin mb-4" />
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Loading Dramora...</p>
      </div>
    );
  }

  if (error && !featured && movies.length === 0 && series.length === 0) {
    return (
      <div className="min-h-screen bg-cine-dark flex flex-col items-center justify-center p-6 text-center">
        <Film className="w-16 h-16 text-red-500 mx-auto opacity-70 mb-4" />
        <h2 className="text-2xl font-bold text-white mb-2">Unable to Load Stream Catalog</h2>
        <p className="text-xs text-cine-muted max-w-md mb-6">{error}</p>
        <button
          onClick={loadInitialData}
          className="inline-flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-6 py-3 rounded-full shadow glow-sapphire transition-all cursor-pointer"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Dynamic Ad Banner Header */}
      {settings?.isAdsEnabled && settings?.adBannerHeader && (
        <div className="pt-24 px-6 md:px-12">
          <div
            className="bg-white/5 border border-cine-border rounded-xl p-3 text-center text-xs text-cine-muted overflow-hidden max-h-24 flex items-center justify-center"
            dangerouslySetInnerHTML={{ __html: settings.adBannerHeader }}
          />
        </div>
      )}

      {/* Hero Banner (Only shown on home root if no search) */}
      {featured && !searchQuery && location.pathname === '/' && (
        <div
          className="relative min-h-[80vh] flex items-center px-6 md:px-12 pt-28 pb-20 bg-cover bg-center transition-all duration-700"
          style={{ backgroundImage: `url(${featured.backdropUrl})` }}
        >
          {/* Gradients */}
          <div className="absolute inset-0 bg-gradient-to-t from-cine-dark via-cine-dark/65 to-transparent pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-cine-dark via-cine-dark/80 to-transparent pointer-events-none" />

          {/* Hero Content */}
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-cine-red/20 border border-cine-red/40 px-3 py-1 rounded-full text-xs font-bold text-cine-accent uppercase tracking-wider mb-4">
              <Flame className="w-3.5 h-3.5 text-cine-accent fill-current" />
              <span>Trending Spotlight</span>
            </div>

            <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight leading-none mb-4">
              {featured.title}
            </h1>

            <div className="flex items-center gap-3 text-xs md:text-sm font-semibold text-cine-muted mb-4">
              <span className="flex items-center gap-1 text-amber-400 font-bold">
                <Star className="w-4 h-4 fill-current" /> {featured.rating || 9.0}
              </span>
              <span className="bg-white/10 px-2 py-0.5 rounded text-white">{featured.releaseYear || 2024}</span>
              <span className="bg-white/10 px-2 py-0.5 rounded text-white">{featured.quality || '4K UHD'}</span>
              <span className="bg-white/10 px-2 py-0.5 rounded text-white">{featured.ageRating || 'PG-13'}</span>
            </div>

            <p className="text-sm md:text-base text-slate-300 line-clamp-3 leading-relaxed mb-8 max-w-xl">
              {featured.description}
            </p>

            <div className="flex items-center gap-4">
              <button
                onClick={() => handlePlay(featured, featured.totalSeasons ? 'series' : 'movie')}
                className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold px-7 py-3.5 rounded-full shadow-lg glow-sapphire hover:scale-105 transition-all text-sm md:text-base cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" /> Watch Movie
              </button>

              <button
                onClick={() => {
                  const targetKey = settings?.urlSlugMode === 'id' ? featured._id : (featured.slug || featured._id);
                  navigate(`/${featured.totalSeasons ? 'series' : 'movie'}/${targetKey}`);
                }}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-6 py-3.5 rounded-full border border-white/15 backdrop-blur-md transition-all text-sm md:text-base cursor-pointer"
              >
                <Info className="w-5 h-5" /> Details & Trailer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Catalog Content */}
      <div className={`px-6 md:px-12 space-y-12 pb-24 ${featured && !searchQuery && location.pathname === '/' ? '-mt-14 relative z-20' : 'pt-28'}`}>
        
        {/* Watchlist View */}
        {isWatchlistPage && (
          <section>
            <div className="flex items-center gap-2 mb-6">
              <div className="w-1.5 h-6 bg-cine-red rounded-full" />
              <h2 className="text-2xl font-black text-white tracking-tight">
                My Saved Watchlist
              </h2>
            </div>
            {watchlist.length === 0 ? (
              <div className="bg-cine-surface border border-cine-border rounded-2xl p-12 text-center">
                <p className="text-cine-muted text-sm">Your watchlist is currently empty. Explore titles and click the bookmark icon to save them!</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
                {watchlist.map((item) => {
                  const media = item.movie || item.series;
                  if (!media) return null;
                  return (
                    <MovieCard
                      key={item._id}
                      item={media}
                      type={item.movie ? 'movie' : 'series'}
                      onPlay={handlePlay}
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Movies Catalog Header */}
        {isMoviesPage && !searchQuery && (
          <div className="pb-2 border-b border-cine-border">
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              <Film className="w-6 h-6 text-cine-red" /> Blockbuster Movies Catalog
            </h1>
            <p className="text-xs text-cine-muted mt-1">Stream full movies in 4K Ultra HD and High Definition.</p>
          </div>
        )}

        {/* TV Shows Catalog Header */}
        {isSeriesPage && !searchQuery && (
          <div className="pb-2 border-b border-cine-border">
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight flex items-center gap-2">
              <Tv className="w-6 h-6 text-cine-red" /> TV Shows & Series Catalog
            </h1>
            <p className="text-xs text-cine-muted mt-1">Binge full seasons, episodes, and trending shows.</p>
          </div>
        )}

        {/* Genres Filter Bar (Only if not in Watchlist) */}
        {!isWatchlistPage && (
          <div className="flex items-center gap-2.5 overflow-x-auto py-2 scrollbar-none">
            <button
              onClick={() => setActiveGenre('')}
              className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                activeGenre === ''
                  ? 'bg-cine-red text-white shadow-lg glow-sapphire'
                  : 'bg-cine-surface border border-cine-border text-cine-muted hover:text-white'
              }`}
            >
              All Genres
            </button>
            {genres.map((g) => (
              <button
                key={g._id}
                onClick={() => setActiveGenre(g._id)}
                className={`px-4 py-1.5 rounded-full text-xs md:text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  activeGenre === g._id
                    ? 'bg-cine-red text-white shadow-lg glow-sapphire'
                    : 'bg-cine-surface border border-cine-border text-cine-muted hover:text-white'
                }`}
              >
                {g.name}
              </button>
            ))}
          </div>
        )}

        {/* Continue Watching (Shown on Home if progress exists) */}
        {!isWatchlistPage && !searchQuery && location.pathname === '/' && continueWatching.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-1.5 h-6 bg-cine-red rounded-full" />
                <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                  <History className="w-5 h-5 text-cine-red" />
                  Continue Watching
                </h2>
              </div>
              <span className="text-xs text-cine-muted font-bold">{continueWatching.length} in progress</span>
            </div>

            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-none">
              {continueWatching.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/${item.type === 'series' ? 'series' : 'movie'}/${item.id}`)}
                  className="group relative w-60 sm:w-72 flex-shrink-0 bg-cine-card rounded-2xl overflow-hidden border border-cine-border hover:border-cine-red/60 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-cine-red/20"
                >
                  <div className="relative aspect-video w-full bg-zinc-900 overflow-hidden">
                    <img
                      src={item.backdropUrl || item.posterUrl}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-cine-red text-white flex items-center justify-center shadow-xl glow-sapphire transform group-hover:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-current ml-0.5" />
                      </div>
                    </div>

                    <button
                      onClick={(e) => handleRemoveContinue(e, item.id)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 hover:bg-cine-red text-zinc-300 hover:text-white transition-colors cursor-pointer"
                      title="Remove from list"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>

                    {item.episodeInfo && (
                      <span className="absolute top-2 left-2 bg-black/80 px-2 py-0.5 rounded text-[10px] font-bold text-white border border-white/10">
                        {item.episodeInfo}
                      </span>
                    )}

                    <div className="absolute bottom-0 left-0 w-full h-1.5 bg-white/20">
                      <div
                        className="h-full bg-cine-red shadow-sm"
                        style={{ width: `${Math.min(100, Math.max(5, item.progressPercent))}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-3 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                      <h4 className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-cine-red transition-colors">
                        {item.title}
                      </h4>
                      <span className="text-[11px] text-cine-muted">{item.minutesLeft}m remaining</span>
                    </div>
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded bg-white/5 border border-white/10 text-zinc-300 flex-shrink-0">
                      Resume
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Trending Slider (Shown on Home if no query) */}
        {!isWatchlistPage && !searchQuery && location.pathname === '/' && trending.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-6 bg-cine-red rounded-full" />
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                Trending This Week 🔥
              </h2>
            </div>
            <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 scrollbar-none">
              {trending.map((item, idx) => (
                <MovieCard
                  key={item._id}
                  item={item}
                  type="movie"
                  onPlay={handlePlay}
                  ranking={idx < 10 ? idx + 1 : null}
                  className="w-36 sm:w-44 md:w-48 flex-shrink-0"
                />
              ))}
            </div>
          </section>
        )}

        {/* Dynamic Featured Category Carousels (Admin managed via /admin/genres) */}
        {!isWatchlistPage && !searchQuery && location.pathname === '/' && featuredCategories.map((cat) => {
          const items = [
            ...(cat.movies || []).map((m) => ({ ...m, _mediaType: 'movie' })),
            ...(cat.series || []).map((s) => ({ ...s, _mediaType: 'series' })),
          ];
          if (items.length === 0) return null;

          return (
            <section key={cat._id} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-1.5 h-6 bg-cine-red rounded-full shadow glow-sapphire" />
                  <h2 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-400" />
                    <span>{cat.name}</span>
                    <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold ml-1">
                      Featured Category
                    </span>
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveGenre(cat._id);
                    navigate('/movies');
                  }}
                  className="text-xs font-bold text-cine-red hover:text-red-400 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <span>View All</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 scrollbar-none">
                {items.map((item) => (
                  <MovieCard
                    key={item._id}
                    item={item}
                    type={item._mediaType || (item.totalSeasons ? 'series' : 'movie')}
                    onPlay={handlePlay}
                    className="w-36 sm:w-44 md:w-48 flex-shrink-0"
                  />
                ))}
              </div>
            </section>
          );
        })}

        {/* Blockbuster Movies (Shown if not strictly TV series page) */}
        {!isSeriesPage && !isWatchlistPage && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-6 bg-cine-red rounded-full" />
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                {searchQuery ? `Movie Results for "${searchQuery}"` : 'Popular Movies 🎬'}
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
              {movies.map((item) => (
                <MovieCard key={item._id} item={item} type="movie" onPlay={handlePlay} />
              ))}
            </div>
          </section>
        )}

        {/* Binge-Worthy TV Series (Shown if not strictly Movies) */}
        {!isMoviesPage && !isWatchlistPage && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1.5 h-6 bg-cine-red rounded-full" />
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                {searchQuery ? `TV Show Results for "${searchQuery}"` : 'Binge-Worthy TV Shows 📺'}
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
              {series.map((item) => (
                <MovieCard key={item._id} item={item} type="series" onPlay={handlePlay} />
              ))}
            </div>
          </section>
        )}

      </div>

      {/* Video Player Modal */}
      {activeModal && (
        <VideoModal
          item={activeModal.item}
          type={activeModal.type}
          onClose={() => setActiveModal(null)}
        />
      )}
    </div>
  );
}
