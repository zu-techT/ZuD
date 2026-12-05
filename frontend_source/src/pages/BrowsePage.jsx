import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Filter, SlidersHorizontal, Search, Star, Calendar, Film, Tv, RotateCcw, Layers, Check } from 'lucide-react';
import { api } from '../services/api';
import MovieCard from '../components/MovieCard';

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Raw Data
  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination
  const [visibleCount, setVisibleCount] = useState(24);

  // Filter States
  const [contentType, setContentType] = useState(searchParams.get('type') || 'all'); // 'all' | 'movie' | 'series'
  const [selectedGenre, setSelectedGenre] = useState(searchParams.get('genre') || 'all');
  const [selectedYear, setSelectedYear] = useState('all');
  const [minRating, setMinRating] = useState(0);
  const [selectedQuality, setSelectedQuality] = useState('all');
  const [sortBy, setSortBy] = useState('trending'); // 'trending' | 'newest' | 'rating' | 'title'
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Browse All Movies & TV Shows - Dramora';
    loadCatalog();
  }, []);

  // Reset pagination to 24 whenever any filter or search query changes
  useEffect(() => {
    setVisibleCount(24);
  }, [contentType, selectedGenre, selectedYear, minRating, selectedQuality, sortBy, searchQuery]);

  const loadCatalog = async () => {
    setLoading(true);
    setError(null);
    try {
      const [movRes, serRes, genRes] = await Promise.all([
        api.getMovies('limit=2000').catch(() => ({ data: [] })),
        api.getSeries('limit=2000').catch(() => ({ data: [] })),
        api.getGenres().catch(() => ({ data: [] })),
      ]);
      setMovies(movRes.data || []);
      setSeries(serRes.data || []);
      setGenres(genRes.data || []);
    } catch (err) {
      console.error(err);
      setError('Failed to load content from server. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const resetFilters = () => {
    setContentType('all');
    setSelectedGenre('all');
    setSelectedYear('all');
    setMinRating(0);
    setSelectedQuality('all');
    setSortBy('trending');
    setSearchQuery('');
    setVisibleCount(24);
  };

  // Filter & Sort Logic
  const filteredItems = useMemo(() => {
    let list = [];

    if (contentType === 'all' || contentType === 'movie') {
      list = list.concat(movies.map((m) => ({ ...m, mediaType: 'movie' })));
    }
    if (contentType === 'all' || contentType === 'series') {
      list = list.concat(series.map((s) => ({ ...s, mediaType: 'series' })));
    }

    return list.filter((item) => {
      // 1. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.title?.toLowerCase().includes(q);
        const matchDesc = item.description?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc) return false;
      }

      // 2. Genre filter
      if (selectedGenre !== 'all') {
        const itemGenreIds = (item.genres || []).map((g) => (g._id ? g._id.toString() : g.toString()));
        const itemGenreNames = (item.genres || []).map((g) => (g.name ? g.name.toLowerCase() : ''));
        const matchId = itemGenreIds.includes(selectedGenre);
        const matchName = itemGenreNames.includes(selectedGenre.toLowerCase());
        if (!matchId && !matchName) return false;
      }

      // 3. Release Year filter
      if (selectedYear !== 'all') {
        const y = item.releaseYear || 2024;
        if (selectedYear === '2026' && y !== 2026) return false;
        if (selectedYear === '2025' && y !== 2025) return false;
        if (selectedYear === '2024' && y !== 2024) return false;
        if (selectedYear === '2020-2023' && (y < 2020 || y > 2023)) return false;
        if (selectedYear === 'pre-2020' && y >= 2020) return false;
      }

      // 4. Rating filter
      if (minRating > 0 && (item.rating || 0) < minRating) {
        return false;
      }

      // 5. Quality filter
      if (selectedQuality !== 'all' && item.quality !== selectedQuality) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'newest') return (b.releaseYear || 0) - (a.releaseYear || 0);
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      // Default: Trending / Views
      return (b.views || 0) - (a.views || 0);
    });
  }, [movies, series, contentType, selectedGenre, selectedYear, minRating, selectedQuality, sortBy, searchQuery]);

  return (
    <div className="min-h-screen bg-cine-dark text-white pt-24 md:pt-28 pb-28 md:pb-24 px-3.5 sm:px-6 md:px-14 max-w-7xl mx-auto">
      {/* 1. Header & Title */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-cine-border pb-8">
        <div>
          <div className="inline-flex items-center gap-2 bg-cine-red/15 border border-cine-red/40 px-3 py-1 rounded-full text-xs font-bold text-cine-accent uppercase tracking-wider mb-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cine-accent" />
            <span>Discover Everything</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
            Browse Streaming Catalog
          </h1>
          <p className="text-xs md:text-sm text-cine-muted mt-1 max-w-xl">
            Filter through thousands of 4K UHD titles, TV seasons, and blockbusters with instant real-time search.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-cine-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search titles, actors, directors..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-cine-surface border border-cine-border rounded-2xl pl-10 pr-4 py-2.5 text-xs md:text-sm text-white outline-none focus:border-cine-red transition-all shadow-inner"
          />
        </div>
      </div>

      {/* 2. Interactive Filter Controls Bar */}
      <div className="py-6 space-y-4">
        {/* Row 1: Content Type & Sort & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Content Type Pill Toggle */}
          <div className="flex bg-cine-surface border border-cine-border p-1 rounded-2xl">
            <button
              onClick={() => setContentType('all')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                contentType === 'all' ? 'bg-cine-red text-white shadow glow-sapphire' : 'text-cine-muted hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> All Content
            </button>
            <button
              onClick={() => setContentType('movie')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                contentType === 'movie' ? 'bg-cine-red text-white shadow glow-sapphire' : 'text-cine-muted hover:text-white'
              }`}
            >
              <Film className="w-3.5 h-3.5" /> Movies Only
            </button>
            <button
              onClick={() => setContentType('series')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                contentType === 'series' ? 'bg-cine-red text-white shadow glow-sapphire' : 'text-cine-muted hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" /> TV Series Only
            </button>
          </div>

          {/* Right Filters: Sort By & Reset */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-cine-muted">
              <span className="font-semibold">Sort By:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-cine-surface border border-cine-border rounded-xl text-xs font-bold text-white px-3 py-2 outline-none focus:border-cine-red cursor-pointer"
              >
                <option value="trending">🔥 Most Popular</option>
                <option value="newest">✨ Newest Release</option>
                <option value="rating">★ Highest Rated</option>
                <option value="title">🔤 Title (A-Z)</option>
              </select>
            </div>

            <button
              onClick={resetFilters}
              className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold px-3.5 py-2 rounded-xl border border-cine-border transition-all cursor-pointer"
              title="Reset all filters"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* Row 2: Secondary Dropdowns (Year, Rating, Quality) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-cine-surface/60 border border-cine-border p-4 rounded-2xl text-xs">
          {/* Year */}
          <div>
            <label className="block text-cine-muted font-semibold mb-1">Release Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2 font-bold text-white outline-none"
            >
              <option value="all">All Release Years</option>
              <option value="2026">2026 (Newest)</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2020-2023">2020 - 2023</option>
              <option value="pre-2020">Classic (Pre-2020)</option>
            </select>
          </div>

          {/* Min Rating */}
          <div>
            <label className="block text-cine-muted font-semibold mb-1">Minimum Rating</label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2 font-bold text-amber-400 outline-none"
            >
              <option value={0}>Any Star Rating</option>
              <option value={7}>★ 7.0+ Good</option>
              <option value={8}>★ 8.0+ Great</option>
              <option value={9}>★ 9.0+ Masterpiece</option>
            </select>
          </div>

          {/* Quality */}
          <div>
            <label className="block text-cine-muted font-semibold mb-1">Streaming Quality</label>
            <select
              value={selectedQuality}
              onChange={(e) => setSelectedQuality(e.target.value)}
              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2 font-bold text-white outline-none"
            >
              <option value="all">All Resolutions</option>
              <option value="4K UHD">4K Ultra HD</option>
              <option value="FHD">1080p Full HD</option>
            </select>
          </div>

          {/* Active Summary */}
          <div className="flex flex-col justify-end">
            <span className="text-cine-muted block mb-1">Matching Titles</span>
            <span className="text-sm font-black text-white">
              {filteredItems.length} {filteredItems.length === 1 ? 'Title' : 'Titles'}
            </span>
          </div>
        </div>

        {/* Row 3: Genre Chips (Edge-to-edge touch scroll on mobile) */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none pt-2 -mx-3.5 px-3.5 sm:mx-0 sm:px-0">
          <button
            onClick={() => setSelectedGenre('all')}
            className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedGenre === 'all'
                ? 'bg-cine-red text-white glow-sapphire'
                : 'bg-white/5 text-cine-muted hover:bg-white/10 hover:text-white border border-cine-border'
            }`}
          >
            All Genres
          </button>
          {genres.map((g) => (
            <button
              key={g._id}
              onClick={() => setSelectedGenre(g._id)}
              className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedGenre === g._id
                  ? 'bg-cine-red text-white glow-sapphire'
                  : 'bg-white/5 text-cine-muted hover:bg-white/10 hover:text-white border border-cine-border'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Catalog Results Grid */}
      {loading ? (
        <div className="p-20 flex flex-col items-center justify-center text-cine-muted">
          <div className="w-14 h-14 border-4 border-cine-red/30 border-t-cine-red rounded-full animate-spin mb-4" />
          <p className="text-xs font-bold uppercase tracking-wider">Loading Dramora Catalog...</p>
        </div>
      ) : error && filteredItems.length === 0 ? (
        <div className="p-16 text-center bg-cine-surface border border-cine-border rounded-3xl max-w-lg mx-auto my-12 space-y-4">
          <Film className="w-16 h-16 text-red-500 mx-auto opacity-70" />
          <h3 className="text-xl font-bold text-white">Unable to Load Catalog</h3>
          <p className="text-xs text-cine-muted">{error}</p>
          <button
            onClick={loadCatalog}
            className="inline-flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-full shadow glow-sapphire transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Try Again
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-16 text-center bg-cine-surface border border-cine-border rounded-3xl max-w-lg mx-auto my-12 space-y-4">
          <Film className="w-16 h-16 text-cine-muted mx-auto opacity-50" />
          <h3 className="text-xl font-bold text-white">No Titles Found</h3>
          <p className="text-xs text-cine-muted">
            We couldn't find any titles matching your selected filters. Try broadening your criteria.
          </p>
          <button
            onClick={resetFilters}
            className="inline-flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-full shadow glow-sapphire transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-8 pt-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 md:gap-6">
            {filteredItems.slice(0, visibleCount).map((item) => (
              <MovieCard
                key={item._id}
                item={item}
                type={item.mediaType}
              />
            ))}
          </div>

          {visibleCount < filteredItems.length && (
            <div className="flex flex-col items-center justify-center pt-6 pb-4 space-y-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 24)}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-cine-surface hover:bg-white/10 text-white font-bold text-sm border border-cine-border hover:border-cine-red transition-all shadow-xl cursor-pointer"
              >
                <span>Load More Titles</span>
                <span className="text-xs bg-cine-red/20 text-cine-accent px-2 py-0.5 rounded-full font-black">
                  +{Math.min(24, filteredItems.length - visibleCount)} of {filteredItems.length - visibleCount}
                </span>
              </button>
              <p className="text-xs text-cine-muted">
                Showing {Math.min(visibleCount, filteredItems.length)} of {filteredItems.length} titles
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
