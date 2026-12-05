import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  ListVideo,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  RotateCcw,
  Star,
  Tv
} from 'lucide-react';

export default function SeriesTable({
  series = [],
  seriesFilterSearch = '',
  setSeriesFilterSearch = () => {},
  seriesFilterGenre = '',
  setSeriesFilterGenre = () => {},
  seriesFilterYear = '',
  setSeriesFilterYear = () => {},
  seriesFilterRating = '',
  setSeriesFilterRating = () => {},
  seriesFilterStatus = '',
  setSeriesFilterStatus = () => {},
  seriesSort = '',
  setSeriesSort = () => {},
  resetSeriesFilters = () => {},
  genres = [],
  seriesPage = 1,
  setSeriesPage = () => {},
  seriesTotalPages = 1,
  displayedSeries = [],
  handleOpenEditSeries = () => {},
  handleDeleteSeries = () => {},
  handleOpenEpisodesManager: propEpisodesManager,
  setEditingSeries = () => {},
  setNewSeries = () => {},
  navigate = () => {}
}) {
  const handleOpenEpisodesManager = propEpisodesManager || ((s) => navigate('/admin/series/episodes/' + s._id));

  const hasActiveFilters = Boolean(
    seriesFilterSearch ||
    (seriesFilterGenre && seriesFilterGenre !== 'all') ||
    (seriesFilterYear && seriesFilterYear !== 'all') ||
    (seriesFilterRating && seriesFilterRating !== 'all') ||
    (seriesFilterStatus && seriesFilterStatus !== 'all') ||
    seriesSort
  );

  return (
    <div className="space-y-4">
      {/* Top action bar */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white/5 border border-cine-border px-3 py-1.5 rounded-xl">
            <Tv className="w-4 h-4 text-cine-red" />
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              {displayedSeries.length} TV Series
            </span>
            {seriesTotalPages > 1 && (
              <span className="text-[11px] text-cine-muted font-medium">
                (Page {seriesPage} of {seriesTotalPages})
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => {
            setEditingSeries(null);
            setNewSeries({
              title: '',
              description: '',
              posterUrl: '',
              backdropUrl: '',
              trailerUrl: '',
              releaseYear: 2024,
              totalSeasons: 1,
              status: 'Ongoing',
              isFeatured: false,
              isTrending: true,
            });
            navigate('/admin/series/create');
          }}
          className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl glow-sapphire transition-all cursor-pointer shadow-lg"
        >
          <Plus className="w-4 h-4" /> + Add TV Series
        </button>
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
              onClick={resetSeriesFilters}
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
              placeholder="Search by series title..."
              value={seriesFilterSearch}
              onChange={(e) => {
                setSeriesFilterSearch(e.target.value);
                setSeriesPage(1);
              }}
              className="w-full bg-black/40 border border-cine-border rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-cine-muted outline-none focus:border-cine-red transition-colors"
            />
            {seriesFilterSearch && (
              <button
                onClick={() => {
                  setSeriesFilterSearch('');
                  setSeriesPage(1);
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
              value={seriesFilterGenre}
              onChange={(e) => {
                setSeriesFilterGenre(e.target.value);
                setSeriesPage(1);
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
              value={seriesFilterYear}
              onChange={(e) => {
                setSeriesFilterYear(e.target.value);
                setSeriesPage(1);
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

          {/* Status */}
          <div>
            <select
              value={seriesFilterStatus}
              onChange={(e) => {
                setSeriesFilterStatus(e.target.value);
                setSeriesPage(1);
              }}
              className="w-full bg-black/40 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red transition-colors cursor-pointer"
            >
              <option value="">All Statuses</option>
              <option value="Ongoing">Ongoing</option>
              <option value="Completed">Completed</option>
              <option value="Ended">Ended</option>
              <option value="Upcoming">Upcoming</option>
            </select>
          </div>

          {/* Rating */}
          <div>
            <select
              value={seriesFilterRating}
              onChange={(e) => {
                setSeriesFilterRating(e.target.value);
                setSeriesPage(1);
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
                    setSeriesSort(s.value);
                    setSeriesPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    seriesSort === s.value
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

      {/* Series Table */}
      <div className="bg-cine-surface border border-cine-border rounded-2xl overflow-x-auto shadow-xl">
        <table className="w-full text-left text-xs md:text-sm">
          <thead className="bg-white/5 text-cine-muted uppercase text-[11px] font-bold border-b border-cine-border">
            <tr>
              <th className="p-4">Poster</th>
              <th className="p-4">Title & Genres</th>
              <th className="p-4">Year</th>
              <th className="p-4">Rating</th>
              <th className="p-4">Seasons</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cine-border/50 font-medium">
            {displayedSeries.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-12 text-center text-cine-muted">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Tv className="w-8 h-8 opacity-40" />
                    <p className="font-semibold text-white">No TV series found</p>
                    <p className="text-xs">No catalog entries match your active filter criteria.</p>
                    {hasActiveFilters && (
                      <button
                        onClick={resetSeriesFilters}
                        className="mt-2 text-xs bg-cine-red hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              displayedSeries.map((s) => (
                <tr key={s._id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4">
                    <img
                      src={s.posterUrl || 'https://via.placeholder.com/150x220?text=No+Poster'}
                      alt={s.title}
                      className="w-10 h-14 object-cover rounded-md shadow"
                    />
                  </td>
                  <td className="p-4 font-bold text-white">
                    <div className="flex flex-col">
                      <Link to={`/series/${s._id}`} className="hover:text-cine-red transition-colors">
                        {s.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {Array.isArray(s.genres) && s.genres.slice(0, 2).map((g, idx) => (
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
                  <td className="p-4 text-cine-muted">{s.releaseYear || '—'}</td>
                  <td className="p-4 text-amber-400 font-bold">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {s.rating ? Number(s.rating).toFixed(1) : 'N/A'}
                    </span>
                  </td>
                  <td className="p-4 text-cine-muted">{s.totalSeasons || 1} Season(s)</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                      s.status === 'Completed' || s.status === 'Ended'
                        ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                        : s.status === 'Upcoming'
                        ? 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                        : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    }`}>
                      {s.status || 'Ongoing'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    {/* Manage Episodes Button */}
                    <button
                      onClick={() => handleOpenEpisodesManager(s)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow"
                      title="Manage Seasons & Episodes"
                    >
                      <ListVideo className="w-3.5 h-3.5" /> Episodes
                    </button>
                    {/* Edit Series Button */}
                    <button
                      onClick={() => handleOpenEditSeries(s)}
                      className="p-2 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors cursor-pointer"
                      title="Edit Series"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    {/* Delete Series Button */}
                    <button
                      onClick={() => handleDeleteSeries(s._id)}
                      className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                      title="Delete Series"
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
          disabled={seriesPage <= 1}
          onClick={() => setSeriesPage((prev) => Math.max(prev - 1, 1))}
          className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white text-xs px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <ChevronLeft className="w-4 h-4" /> Prev
        </button>
        <span className="text-xs text-cine-muted font-bold">
          Page {seriesPage} of {seriesTotalPages || 1}
        </span>
        <button
          disabled={seriesPage >= seriesTotalPages}
          onClick={() => setSeriesPage((prev) => Math.min(prev + 1, seriesTotalPages))}
          className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-white text-xs px-4 py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          Next <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
