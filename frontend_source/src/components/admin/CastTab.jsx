import React, { useState, useEffect } from 'react';
import { Users, Search, Film, Tv, Trash2, ExternalLink, Plus, RefreshCw, Award, X } from 'lucide-react';
import { api } from '../../services/api';
import { toast } from 'react-hot-toast';

export default function CastTab({ movies = [], series = [] }) {
  const [actors, setActors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActor, setSelectedActor] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newActorForm, setNewActorForm] = useState({
    name: '',
    character: '',
    profileUrl: '',
    mediaType: 'movie',
    targetMediaId: ''
  });

  const loadActors = async () => {
    setLoading(true);
    try {
      if (api.getActors) {
        const res = await api.getActors();
        if (res.data) {
          setActors(res.data);
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.warn('Backend actors endpoint fallback:', err.message);
    }

    // Client fallback aggregation
    const map = new Map();
    const processList = (items, type) => {
      items.forEach((item) => {
        if (Array.isArray(item.cast)) {
          item.cast.forEach((c) => {
            if (!c || !c.name) return;
            const key = c.name.trim().toLowerCase();
            if (!map.has(key)) {
              map.set(key, {
                id: 'actor_' + key.replace(/[^a-z0-9]/g, '_'),
                name: c.name.trim(),
                character: c.character || 'Starring',
                profileUrl: c.profileUrl || '',
                appearances: []
              });
            }
            const actorObj = map.get(key);
            if (!actorObj.profileUrl && c.profileUrl) {
              actorObj.profileUrl = c.profileUrl;
            }
            actorObj.appearances.push({
              id: item._id,
              title: item.title,
              type,
              posterUrl: item.posterUrl,
              character: c.character || 'Cast Member'
            });
          });
        }
      });
    };

    processList(movies, 'movie');
    processList(series, 'series');

    const result = Array.from(map.values()).sort((a, b) => b.appearances.length - a.appearances.length);
    setActors(result);
    setLoading(false);
  };

  useEffect(() => {
    loadActors();
  }, [movies, series]);

  const handleDeleteActor = async (actorName) => {
    if (!window.confirm('Are you sure you want to remove actor "' + actorName + '" from all movies and TV shows?')) {
      return;
    }

    try {
      if (api.deleteActor) {
        await api.deleteActor(actorName);
      }
      toast.success('Actor "' + actorName + '" removed successfully');
      setActors((prev) => prev.filter((a) => a.name.toLowerCase() !== actorName.toLowerCase()));
      if (selectedActor?.name?.toLowerCase() === actorName.toLowerCase()) {
        setSelectedActor(null);
      }
    } catch (err) {
      toast.error('Failed to remove actor: ' + err.message);
    }
  };

  const handleAddActorToMedia = async (e) => {
    e.preventDefault();
    if (!newActorForm.name.trim() || !newActorForm.targetMediaId) {
      toast.error('Please enter actor name and select a movie or series');
      return;
    }

    try {
      const isMovie = newActorForm.mediaType === 'movie';
      const targetItem = isMovie
        ? movies.find((m) => m._id === newActorForm.targetMediaId)
        : series.find((s) => s._id === newActorForm.targetMediaId);

      if (!targetItem) throw new Error('Target title not found');

      const existingCast = Array.isArray(targetItem.cast) ? [...targetItem.cast] : [];
      existingCast.push({
        name: newActorForm.name.trim(),
        character: newActorForm.character.trim() || 'Starring',
        profileUrl: newActorForm.profileUrl.trim() || ''
      });

      if (isMovie) {
        await api.updateMovie(targetItem._id, { cast: existingCast });
      } else {
        await api.updateSeries(targetItem._id, { cast: existingCast });
      }

      toast.success('Actor "' + newActorForm.name + '" added to ' + targetItem.title + '!');
      setIsAddModalOpen(false);
      setNewActorForm({
        name: '',
        character: '',
        profileUrl: '',
        mediaType: 'movie',
        targetMediaId: ''
      });
      loadActors();
    } catch (err) {
      toast.error('Failed to assign actor: ' + err.message);
    }
  };

  const filteredActors = actors.filter((actor) => {
    const matchesSearch =
      !searchQuery ||
      actor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      actor.character.toLowerCase().includes(searchQuery.toLowerCase()) ||
      actor.appearances.some((app) => app.title.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType =
      filterType === 'all' ||
      (filterType === 'movie' && actor.appearances.some((a) => a.type === 'movie')) ||
      (filterType === 'series' && actor.appearances.some((a) => a.type === 'series'));

    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-cine-surface border border-cine-border rounded-2xl p-6 shadow-xl">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <Users className="w-5 h-5 text-cine-red" />
            <h2 className="text-xl font-black text-white">Cast & Actors Directory</h2>
            <span className="bg-white/10 text-slate-300 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              {actors.length} Stars
            </span>
          </div>
          <p className="text-xs text-cine-muted">
            Manage movie and series actors, assign roles, inspect filmographies, and organize cast profiles.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={loadActors}
            className="p-2.5 bg-white/5 hover:bg-white/10 text-white border border-cine-border rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
            title="Refresh Cast List"
          >
            <RefreshCw className={'w-3.5 h-3.5 ' + (loading ? 'animate-spin' : '')} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center justify-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-lg glow-sapphire cursor-pointer flex-1 sm:flex-initial"
          >
            <Plus className="w-4 h-4" /> Add Actor to Title
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-cine-surface border border-cine-border rounded-2xl p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-cine-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by actor name, character, or movie..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-cine-border rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none focus:border-cine-red"
          />
        </div>

        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: 'All Stars' },
            { id: 'movie', label: 'Movies' },
            { id: 'series', label: 'TV Shows' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={'px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ' + (
                filterType === tab.id
                  ? 'bg-cine-red text-white shadow-md'
                  : 'bg-white/5 hover:bg-white/10 text-cine-muted hover:text-white'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Actors Grid */}
      {loading ? (
        <div className="min-h-[300px] flex flex-col items-center justify-center gap-3 bg-cine-surface border border-cine-border rounded-2xl p-12">
          <div className="w-8 h-8 border-2 border-cine-red border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-cine-muted uppercase tracking-wider">Scanning Media Casts...</span>
        </div>
      ) : filteredActors.length === 0 ? (
        <div className="bg-cine-surface border border-cine-border rounded-2xl p-12 text-center space-y-3">
          <Users className="w-12 h-12 text-cine-muted mx-auto opacity-40" />
          <h3 className="text-base font-bold text-white">No Actors Found</h3>
          <p className="text-xs text-cine-muted max-w-md mx-auto">
            {searchQuery
              ? 'No actors matched "' + searchQuery + '". Try a different keyword.'
              : 'Add actors to movies and series to build your cast catalog.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredActors.map((actor) => (
            <div
              key={actor.id || actor.name}
              className="bg-cine-surface border border-cine-border rounded-2xl overflow-hidden hover:border-cine-red/50 transition-all group flex flex-col justify-between shadow-lg"
            >
              <div className="p-4 space-y-3">
                {/* Actor Headshot */}
                <div className="relative aspect-square rounded-xl overflow-hidden bg-black/50 border border-white/5">
                  {actor.profileUrl ? (
                    <img
                      src={actor.profileUrl}
                      alt={actor.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(actor.name) + '&background=1C1C1C&color=fff&size=200';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-cine-muted bg-white/5">
                      <Users className="w-10 h-10 opacity-30" />
                      <span className="text-[10px] mt-1 font-bold">No Photo</span>
                    </div>
                  )}

                  <div className="absolute bottom-2 left-2 bg-black/80 backdrop-blur-md border border-white/10 text-white text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                    <Award className="w-3 h-3 text-amber-400" />
                    <span>{actor.appearances.length} Title{actor.appearances.length === 1 ? '' : 's'}</span>
                  </div>
                </div>

                {/* Info */}
                <div>
                  <h3 className="font-extrabold text-white text-sm line-clamp-1 group-hover:text-cine-red transition-colors">
                    {actor.name}
                  </h3>
                  <p className="text-[11px] text-cine-muted line-clamp-1 mt-0.5">
                    as <span className="text-slate-300 font-semibold">{actor.character || 'Starring'}</span>
                  </p>
                </div>

                {/* Appearances Chips */}
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-cine-muted tracking-wider block">
                    Catalog Credits:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {actor.appearances.slice(0, 3).map((app, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 text-[10px] font-bold bg-white/5 border border-white/10 text-slate-300 px-2 py-0.5 rounded-md max-w-full truncate"
                        title={app.title}
                      >
                        {app.type === 'movie' ? (
                          <Film className="w-2.5 h-2.5 text-cine-red shrink-0" />
                        ) : (
                          <Tv className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                        )}
                        <span className="truncate">{app.title}</span>
                      </span>
                    ))}
                    {actor.appearances.length > 3 && (
                      <span className="text-[10px] text-cine-muted font-bold self-center">
                        +{actor.appearances.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Actions Footer */}
              <div className="p-3 bg-white/5 border-t border-cine-border flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedActor(actor)}
                  className="flex-1 text-center py-1.5 px-2.5 rounded-lg bg-white/5 hover:bg-white/15 text-white text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" /> View Roles
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteActor(actor.name)}
                  className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white transition-all cursor-pointer"
                  title={'Remove ' + actor.name + ' from catalog'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: View Actor Appearances */}
      {selectedActor && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-cine-border pb-4">
              <div className="flex items-center gap-3">
                <img
                  src={
                    selectedActor.profileUrl ||
                    'https://ui-avatars.com/api/?name=' + encodeURIComponent(selectedActor.name) + '&background=1C1C1C&color=fff'
                  }
                  alt={selectedActor.name}
                  className="w-12 h-12 rounded-xl object-cover border border-white/10"
                />
                <div>
                  <h3 className="text-lg font-black text-white">{selectedActor.name}</h3>
                  <p className="text-xs text-cine-muted">{selectedActor.appearances.length} Streaming Credit(s)</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedActor(null)}
                className="p-1.5 rounded-lg bg-white/5 text-cine-muted hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              <h4 className="text-xs font-extrabold uppercase text-cine-muted tracking-wider">Movies & TV Appearances</h4>
              <div className="space-y-2">
                {selectedActor.appearances.map((app, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-xl hover:border-white/15 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {app.posterUrl ? (
                        <img src={app.posterUrl} alt={app.title} className="w-9 h-12 rounded object-cover shrink-0" />
                      ) : (
                        <div className="w-9 h-12 rounded bg-black/40 flex items-center justify-center shrink-0">
                          {app.type === 'movie' ? <Film className="w-4 h-4 text-cine-red" /> : <Tv className="w-4 h-4 text-cyan-400" />}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h5 className="text-xs font-bold text-white truncate">{app.title}</h5>
                        <p className="text-[11px] text-cine-muted truncate">
                          Role: <span className="text-slate-300 font-semibold">{app.character || 'Actor'}</span>
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-black/40 text-slate-300 border border-white/5 shrink-0 ml-2">
                      {app.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-cine-border flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedActor(null)}
                className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Quick Add Actor */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddActorToMedia}
            className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-md p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-cine-border pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cine-red" /> Add Actor to Media
              </h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-lg bg-white/5 text-cine-muted hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Actor Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cillian Murphy"
                  value={newActorForm.name}
                  onChange={(e) => setNewActorForm({ ...newActorForm, name: e.target.value })}
                  className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Character / Role Name</label>
                <input
                  type="text"
                  placeholder="e.g. J. Robert Oppenheimer"
                  value={newActorForm.character}
                  onChange={(e) => setNewActorForm({ ...newActorForm, character: e.target.value })}
                  className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Photo URL (Headshot)</label>
                <input
                  type="text"
                  placeholder="https://... or /uploads/..."
                  value={newActorForm.profileUrl}
                  onChange={(e) => setNewActorForm({ ...newActorForm, profileUrl: e.target.value })}
                  className="w-full bg-white/5 border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Media Type</label>
                  <select
                    value={newActorForm.mediaType}
                    onChange={(e) => setNewActorForm({ ...newActorForm, mediaType: e.target.value, targetMediaId: '' })}
                    className="w-full bg-cine-dark border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red"
                  >
                    <option value="movie">Movie</option>
                    <option value="series">TV Show / Series</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Target Title *</label>
                  <select
                    required
                    value={newActorForm.targetMediaId}
                    onChange={(e) => setNewActorForm({ ...newActorForm, targetMediaId: e.target.value })}
                    className="w-full bg-cine-dark border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cine-red truncate"
                  >
                    <option value="">Select Title...</option>
                    {newActorForm.mediaType === 'movie'
                      ? movies.map((m) => (
                          <option key={m._id} value={m._id}>
                            {m.title}
                          </option>
                        ))
                      : series.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.title}
                          </option>
                        ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-cine-border flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-cine-red hover:bg-red-700 text-white text-xs font-bold cursor-pointer shadow-lg glow-sapphire"
              >
                Assign Actor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
