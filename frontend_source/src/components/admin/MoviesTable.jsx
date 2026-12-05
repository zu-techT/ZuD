import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  RotateCcw,
  Star,
  Film,
  DownloadCloud
} from 'lucide-react';

export default function MoviesTable({
  movies = [],
  movieFilterSearch = '',
  setMovieFilterSearch = () => {},
  movieFilterGenre = '',
  setMovieFilterGenre = () => {},
  movieFilterYear = '',
  setMovieFilterYear = () => {},
  movieFilterRating = '',
  setMovieFilterRating = () => {},
  movieFilterQuality = '',
  setMovieFilterQuality = () => {},
  movieSort = '',
  setMovieSort = () => {},
  resetMovieFilters = () => {},
  genres = [],
  moviePage = 1,
  setMoviePage = () => {},
  movieTotalPages = 1,
  displayedMovies = [],
  handleOpenEditMovie = () => {},
  handleDeleteMovie = () => {},
  setEditingMovie = () => {},
  setNewMovie = () => {},
  navigate = () => {}
}) {
  const hasActiveFilters = Boolean(
    movieFilterSearch ||
    (movieFilterGenre && movieFilterGenre !== 'all') ||
    (movieFilterYear && movieFilterYear !== 'all') ||
    (movieFilterRating && movieFilterRating !== 'all') ||
    (movieFilterQuality && movieFilterQuality !== 'all') ||
    movieSort
  );

  return (
    <div className="space-y-4">
      {/* Top action bar */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white/5 border border-cine-border px-3 py-1.5 rounded-xl">
            <Film className="w-4 h-4 text-cine-red" />
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              {displayedMovies.length} Movies
            </span>
            {movieTotalPages > 1 && (
              <span className="text-[11px] text-cine-muted font-medium">
                (Page {moviePage} of {movieTotalPages})
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setEditingMovie(null);
              setNewMovie({
                title: '',
                description: '',
                posterUrl: '',
                backdropUrl: '',
                videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
                servers: [
                  { name: 'Server 1 (Primary 4K)', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', quality: '4K UHD' }
                ],
                subtitles: [
                  { lang: 'English', code: 'en', url: '' }
                ],
                trailerUrl: '',
                releaseYear: 2024,
                duration: 120,
                quality: '4K UHD',
                isFeatured: false,
                isTrending: true,
              });
              navigate('/admin/movies/create');
            }}
            className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl glow-sapphire transition-all cursor-pointer shadow-lg"
          >
            <Plus className="w-4 h-4" /> Add Movie Manually
          </button>
        </div>
      </div>

      {/* Catalog Filters Bar */}
      <div className="bg-cine-surface/90 border border-cine-border/80 rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2 border-b border-cine-border/40 pb-2">
          <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5 text-cine-red" />
            <span>Catalog Filters & Search</span>
          </div>
          {hasActiveFilters && (
            <button
              onClick={resetMovieFilters}
              className="flex items-center gap-1.5 text-xs text-cine-muted hover:text-cine-red transition-colors cursor-pointer bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded-lg"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Search */}
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-cine-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title, description..."
              value={movieFilterSearch}
              onChange={(e) => {
                setMovieFilterSearch(e.target.value);
                setMoviePage(1);
              }}
              className="w-full bg-black/40 border border-cine-border rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-cine-muted outline-none focus:border-cine-red transition-colors"
            />
            {movieFilterSearch && (
              <button
                onClick={() => {
                  setMovieFilterSearch('');
                  setMoviePage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-cine-muted hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Genre */}
          <div>
            <select
              value={movieFilterGenre}
              onChange={(e) => {
                setMovieFilterGenre(e.target.value);
                setMoviePage(1);
              }}
              className="w-full bg-black/40 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red transition-colors cursor-pointer"
            >
              <option value="">All Genres</option>
              {genres.map((g) => (
                <option key={g._id || g.name} value={g.slug || g.name}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Year */}
          <div>
            <select
              value={movieFilterYear}
              onChange={(e) => {
                setMovieFilterYear(e.target.value);
                setMoviePage(1);
              }}
              className="w-full bg-black/40 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red transition-colors cursor-pointer"
            >
              <option value="">All Years</option>
              <option value="2026">2026</option>
              <option value="2025">2025</option>
              <option value="2024">2024</option>
              <option value="2023">2023</option>
              <option value="2022">2022</option>
              <option value="2021">2021</option>
              <option value="2020">2020</option>
              <option value="2015-2019">2015 - 2019</option>
              <option value="2010-2014">2010 - 2014</option>
              <option value="2000-2009">2000 - 2009</option>
              <option value="pre-2000">Classic (pre-2000)</option>
            </select>
          </div>

          {/* Rating */}
          <div>
            <select
              value={movieFilterRating}
              onChange={(e) => {
                setMovieFilterRating(e.target.value);
                setMoviePage(1);
              }}
              className="w-full bg-black/40 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red transition-colors cursor-pointer"
            >
              <option value="">All Ratings</option>
              <option value="8">★ 8.0+ Exceptional</option>
              <option value="7">★ 7.0+ Great</option>
              <option value="6">★ 6.0+ Good</option>
              <option value="5">★ 5.0+ Average</option>
            </select>
          </div>

          {/* Quality */}
          <div>
            <select
              value={movieFilterQuality}
              onChange={(e) => {
                setMovieFilterQuality(e.target.value);
                setMoviePage(1);
              }}
              className="w-full bg-black/40 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red transition-colors cursor-pointer"
            >
              <option value="">All Qualities</option>
              <option value="4K UHD">4K UHD</option>
              <option value="1080p FHD">1080p FHD</option>
              <option value="720p HD">720p HD</option>
              <option value="CAM">CAM / Telesync</option>
            </select>
          </div>
        </div>

        {/* Sorting options */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs border-t border-cine-border/30">
          <div className="flex items-center gap-2">
            <span className="text-cine-muted font-medium">Sort by:</span>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Newest', value: '' },
                { label: 'Highest Rated', value: 'rating' },
                { label: 'Most Views', value: 'views' },
                { label: 'Release Year', value: 'year' },
                { label: 'Title (A-Z)', value: 'title' },
              ].map((s) => (
                <button
                  key={s.value}
                  onClick={() => {
                    setMovieSort(s.value);
                    setMoviePage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    movieSort === s.value
                      ? 'bg-cine-red text-white'
                      : 'bg-white/5 text-cine-muted hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Movies Table */}
      <div className="bg-cine-surface border border-cine-border rounded-2xl overflow-x-auto shadow-xl">
        <table className="w-full text-left text-xs md:text-sm">
          <thead className="bg-white/5 text-cine-muted uppercase text-[11px] font-bold border-b border-cine-border">
            <tr>
              <th className="p-4">Poster</th>
              <th className="p-4">Title & Genres</th>
              <th className="p-4">Year</th>
              <th className="p-4">Rating</th>
              <th className="p-4">Quality</th>
              <th className="p-4">Views</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cine-border/50 font-medium">
            {displayedMovies.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-12 text-center text-cine-muted">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Film className="w-8 h-8 opacity-40" />
                    <p className="font-semibold text-white">No movies found</p>
                    <p className="text-xs">No catalog entries match your active filter criteria.</p>
                    {hasActiveFilters && (
                      <button
                        onClick={resetMovieFilters}
                        className="mt-2 text-xs bg-cine-red hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              displayedMovies.map((m) => (
                <tr key={m._id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4">
                    <img
                      src={m.posterUrl || 'https://via.placeholder.com/150x220?text=No+Poster'}
                      alt={m.title}
                      className="w-10 h-14 object-cover rounded-md shadow"
                    />
                  </td>
                  <td className="p-4 font-bold text-white">
                    <div className="flex flex-col">
                      <Link to={`/movie/${m._id}`} className="hover:text-cine-red transition-colors">
                        {m.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {Array.isArray(m.genres) && m.genres.slice(0, 2).map((g, idx) => (
                          <span
                            key={idx}
                            className="text-[10px] bg-white/5 text-cine-muted border border-white/10 px-1.5 py-0.2 rounded"
                          >
                            {typeof g === 'object' ? g.name : g}
                          </span>
                        ))}
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-cine-muted">{m.releaseYear || '—'}</td>
                  <td className="p-4 text-amber-400 font-bold">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {m.rating ? Number(m.rating).toFixed(1) : 'N/A'}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      m.quality === '4K UHD'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : m.quality === '1080p FHD'
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : 'bg-white/10 text-cine-muted'
                    }`}>
                      {m.quality || 'HD'}
                    </span>
                  </td>
                  <td className="p-4 text-cine-muted">{(m.views || 0).toLocaleString()}</td>
                  <td className="p-4 text-right space-x-2">
                    {/* Edit Button */}
                    <button
                      onClick={() => handleOpenEditMovie(m)}
                      className="p-2 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors cursor-pointer"
                      title="Edit Movie"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {/* Delete Button */}
                    <button
                      onClick={() => handleDeleteMovie(m._id)}
                      className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                      title="Delete Movie"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex justify-between items-center mt-4">
        <button
          disabled={moviePage <= 1}
          onClick={() => setMoviePage((prev) => Math.max(prev - 1, 1))}
          className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white text-xs px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>
        <span className="text-xs text-cine-muted font-bold">
          Page {moviePage} of {movieTotalPages || 1}
        </span>
        <button
          disabled={moviePage >= movieTotalPages}
          onClick={() => setMoviePage((prev) => Math.min(prev + 1, movieTotalPages))}
          className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white text-xs px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
