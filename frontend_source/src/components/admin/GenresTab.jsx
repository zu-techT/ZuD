import React, { useState } from 'react';
import { Plus, Trash2, Edit2, Star, Link2, Check, X, Search, Layers, Film } from 'lucide-react';
import { toast } from 'react-hot-toast';

export default function GenresTab({
  genres = [],
  onAddGenre,
  onUpdateGenre,
  onDeleteGenre,
  onToggleFeatured,
}) {
  // Add Category State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isAutoSlug, setIsAutoSlug] = useState(true);
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Edit Category Modal State
  const [editingGenre, setEditingGenre] = useState(null);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editFeatured, setEditFeatured] = useState(false);
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Filter Search
  const [searchQuery, setSearchQuery] = useState('');

  // Handle Name Input with Auto-Slug
  const handleNameChange = (val) => {
    setName(val);
    if (isAutoSlug) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      );
    }
  };

  const handleSlugChange = (val) => {
    setIsAutoSlug(false);
    setSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
    );
  };

  // Submit Add
  const handleSubmitAdd = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Please enter category name');
      return;
    }
    setSubmittingAdd(true);
    try {
      const finalSlug = slug.trim() || name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      await onAddGenre({
        name: name.trim(),
        slug: finalSlug,
        isFeatured,
      });
      setName('');
      setSlug('');
      setIsFeatured(false);
      setIsAutoSlug(true);
    } catch (err) {
      toast.error('Failed to add category: ' + err.message);
    } finally {
      setSubmittingAdd(false);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (genre) => {
    setEditingGenre(genre);
    setEditName(genre.name || '');
    setEditSlug(genre.slug || '');
    setEditFeatured(genre.isFeatured || false);
  };

  // Submit Edit
  const handleSubmitEdit = async (e) => {
    e.preventDefault();
    if (!editName.trim()) {
      toast.error('Category name cannot be empty');
      return;
    }
    setSubmittingEdit(true);
    try {
      const finalSlug = editSlug.trim() || editName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      await onUpdateGenre(editingGenre._id, {
        name: editName.trim(),
        slug: finalSlug,
        isFeatured: editFeatured,
      });
      setEditingGenre(null);
    } catch (err) {
      toast.error('Failed to update category: ' + err.message);
    } finally {
      setSubmittingEdit(false);
    }
  };

  // Filtered Genres
  const filteredGenres = genres.filter((g) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return g.name?.toLowerCase().includes(q) || g.slug?.toLowerCase().includes(q);
  });

  const featuredCount = genres.filter((g) => g.isFeatured).length;

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header Info Banner */}
      <div className="bg-gradient-to-r from-red-950/40 via-cine-surface to-cine-surface border border-cine-red/30 rounded-3xl p-6 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 bg-red-600/15 border border-red-500/30 px-3 py-0.5 rounded-full text-xs font-bold text-red-400 uppercase tracking-wider">
            <Layers className="w-3.5 h-3.5" />
            <span>Content Categories & Taxonomy</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-cine-red" />
            <span>Categories & Genres Management</span>
          </h2>
          <p className="text-xs text-cine-muted max-w-2xl">
            Control categories, custom URL slug paths, and select which categories appear as featured carousels on the Home Page of both the website and mobile app.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-black/40 border border-white/10 px-4 py-3 rounded-2xl flex-shrink-0">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center font-black">
            <Star className="w-5 h-5 fill-current" />
          </div>
          <div>
            <div className="text-xs font-bold text-zinc-400">Featured on Home</div>
            <div className="text-lg font-black text-white">{featuredCount} / {genres.length}</div>
          </div>
        </div>
      </div>

      {/* Add New Category Card */}
      <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-cine-border pb-3">
          <div className="w-2 h-2 rounded-full bg-cine-red" />
          <h3 className="text-sm font-bold text-white uppercase tracking-wider">
            Add New Category / Genre
          </h3>
        </div>

        <form onSubmit={handleSubmitAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Name */}
            <div>
              <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                Category Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Anime, K-Drama, Horror, Action..."
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full bg-cine-dark border border-cine-border rounded-2xl px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cine-red transition-all"
                required
              />
            </div>

            {/* Custom Slug Link */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider">
                  Custom Slug (URL Link)
                </label>
                {name && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoSlug(true);
                      setSlug(name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''));
                    }}
                    className="text-[10px] text-cine-muted hover:text-cine-red cursor-pointer transition-colors"
                  >
                    Reset to auto-slug
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-cine-muted select-none">
                  /genre/
                </span>
                <input
                  type="text"
                  placeholder="custom-slug"
                  value={slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  className="w-full bg-cine-dark border border-cine-border rounded-2xl pl-16 pr-4 py-2.5 text-sm text-cyan-300 font-mono placeholder-slate-500 outline-none focus:border-cine-red transition-all"
                />
              </div>
            </div>
          </div>

          {/* Featured on Homepage Toggle & Submit Button */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/5">
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-5 h-5 rounded-lg text-cine-red bg-cine-dark border-cine-border focus:ring-0 cursor-pointer accent-cine-red"
              />
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Star className={`w-3.5 h-3.5 ${isFeatured ? 'text-amber-400 fill-current' : 'text-zinc-500'}`} />
                  Feature on Homepage (Website & Flutter App)
                </span>
                <p className="text-[11px] text-cine-muted">
                  Displays this category as a dedicated horizontal movie/series carousel on the front page.
                </p>
              </div>
            </label>

            <button
              type="submit"
              disabled={submittingAdd || !name.trim()}
              className="bg-cine-red hover:bg-red-700 disabled:opacity-50 text-white font-bold text-xs px-7 py-3 rounded-2xl shadow-lg glow-sapphire flex items-center justify-center gap-2 transition-all cursor-pointer flex-shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{submittingAdd ? 'Adding...' : 'Create Category'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Categories Catalog & Search Bar */}
      <div className="bg-cine-surface border border-cine-border rounded-3xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cine-border pb-4">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <span>All Categories ({genres.length})</span>
              <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-cine-muted">
                {filteredGenres.length} showing
              </span>
            </h3>
            <p className="text-xs text-cine-muted mt-0.5">Click the star button to quickly toggle Homepage visibility.</p>
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-cine-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search categories or slugs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-cine-dark border border-cine-border rounded-2xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-cine-red transition-all"
            />
          </div>
        </div>

        {/* Categories Grid */}
        {filteredGenres.length === 0 ? (
          <div className="text-center py-12 text-cine-muted text-xs space-y-2">
            <Film className="w-8 h-8 mx-auto opacity-30" />
            <p>No categories found matching your query.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredGenres.map((g) => (
              <div
                key={g._id}
                className={`group relative p-4 rounded-2xl border transition-all duration-300 flex flex-col justify-between gap-3 ${
                  g.isFeatured
                    ? 'bg-gradient-to-br from-amber-500/10 via-cine-surface to-cine-surface border-amber-500/40 shadow-lg shadow-amber-500/5'
                    : 'bg-white/5 border-cine-border/60 hover:bg-white/[0.08] hover:border-white/20'
                }`}
              >
                {/* Top Row: Name & Quick Star Toggle */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white truncate group-hover:text-cine-red transition-colors flex items-center gap-1.5">
                      <span>{g.name}</span>
                      {g.isFeatured && (
                        <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.2 rounded-full font-bold inline-flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current" /> Featured
                        </span>
                      )}
                    </h4>
                    {/* Slug URL */}
                    <div className="flex items-center gap-1 text-[11px] text-cyan-400 font-mono mt-1 truncate">
                      <Link2 className="w-3 h-3 text-cine-muted flex-shrink-0" />
                      <span>/genre/{g.slug || g.name?.toLowerCase()}</span>
                    </div>
                  </div>

                  {/* 1-Click Toggle Featured Button */}
                  <button
                    type="button"
                    onClick={() => onToggleFeatured(g)}
                    className={`p-2 rounded-xl transition-all cursor-pointer flex-shrink-0 ${
                      g.isFeatured
                        ? 'bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 border border-amber-500/30'
                        : 'bg-white/5 text-zinc-400 hover:text-white hover:bg-white/15 border border-white/10'
                    }`}
                    title={g.isFeatured ? 'Featured on Homepage (Click to disable)' : 'Not featured (Click to show on Homepage)'}
                  >
                    <Star className={`w-4 h-4 ${g.isFeatured ? 'fill-current text-amber-400' : ''}`} />
                  </button>
                </div>

                {/* Bottom Row: Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs">
                  <span className="text-[10px] text-cine-muted">
                    {g.isFeatured ? '🔥 Live on Homepage Carousel' : 'Catalog Filter only'}
                  </span>

                  <div className="flex items-center gap-1">
                    {/* Edit Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(g)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                      title="Edit Category Name & Slug"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete Button */}
                    <button
                      type="button"
                      onClick={() => onDeleteGenre(g._id)}
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                      title="Delete Category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Category Modal */}
      {editingGenre && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-cine-surface border border-cine-border rounded-3xl p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-cine-border pb-4">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-cine-red" />
                <h3 className="text-base font-bold text-white">Edit Category: {editingGenre.name}</h3>
              </div>
              <button
                onClick={() => setEditingGenre(null)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-cine-dark border border-cine-border rounded-2xl px-4 py-2.5 text-sm text-white outline-none focus:border-cine-red"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Custom Slug (URL Identifier)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-cine-muted select-none">
                    /genre/
                  </span>
                  <input
                    type="text"
                    value={editSlug}
                    onChange={(e) =>
                      setEditSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]+/g, '-')
                          .replace(/-+/g, '-')
                      )
                    }
                    className="w-full bg-cine-dark border border-cine-border rounded-2xl pl-16 pr-4 py-2.5 text-sm text-cyan-300 font-mono outline-none focus:border-cine-red"
                  />
                </div>
              </div>

              {/* Featured Switch in Modal */}
              <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={editFeatured}
                  onChange={(e) => setEditFeatured(e.target.checked)}
                  className="w-5 h-5 rounded-lg text-cine-red bg-cine-dark border-cine-border focus:ring-0 cursor-pointer accent-cine-red"
                />
                <div>
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Star className={`w-3.5 h-3.5 ${editFeatured ? 'text-amber-400 fill-current' : 'text-zinc-400'}`} />
                    Feature this category on Homepage
                  </span>
                  <p className="text-[11px] text-cine-muted">
                    Shows an automated movie & series carousel for this category on the Home screen.
                  </p>
                </div>
              </label>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-cine-border">
                <button
                  type="button"
                  onClick={() => setEditingGenre(null)}
                  className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit || !editName.trim()}
                  className="px-6 py-2.5 rounded-xl bg-cine-red hover:bg-red-700 text-white text-xs font-bold shadow-lg glow-sapphire transition-all cursor-pointer"
                >
                  {submittingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
