import React, { useState } from 'react';
import { ArrowLeft, ListVideo, Save, Trash2, Upload, DownloadCloud } from 'lucide-react';
import ActorSelectModal from './ActorSelectModal';

export default function SeriesForm({
  editingSeries,
  newSeries,
  setNewSeries,
  handleSaveSeries,
  handleFileUpload,
  uploadingField,
  genres: _genres,
  navigate,
  subTab,
  activeSeriesId
}) {
  const [isActorModalOpen, setIsActorModalOpen] = useState(false);

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Series Editor Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-cine-border">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/admin/series')}
                    className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-4 py-2.5 rounded-xl transition-all cursor-pointer border border-cine-border shadow-sm"
                  >
                    <ArrowLeft className="w-4 h-4 text-emerald-400" /> Back to TV Shows
                  </button>
                  <div>
                    <h1 className="text-xl md:text-2xl font-black text-white">
                      {editingSeries ? `Edit TV Series: ${editingSeries.title}` : 'Add New TV Series'}
                    </h1>
                    <p className="text-xs text-cine-muted mt-0.5">
                      {editingSeries ? 'Modify TV show information, genres, and cast' : 'Add a new TV series to your catalog'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {editingSeries && (
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/series/episodes/${editingSeries._id}`)}
                      className="flex items-center gap-2 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border border-emerald-500/30"
                    >
                      <ListVideo className="w-4 h-4" /> Manage Episodes
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/admin/series')}
                    className="px-4 py-2 text-cine-muted hover:text-white text-xs font-bold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveSeries}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2 shadow-lg"
                  >
                    <Save className="w-4 h-4" /> {editingSeries ? 'Save Changes' : 'Publish TV Series'}
                  </button>
                </div>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSaveSeries} className="space-y-6 text-xs font-semibold">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left 2 Cols: Main Info */}
                  <div className="lg:col-span-2 space-y-5 bg-cine-surface border border-cine-border p-6 rounded-3xl">
                    <div>
                      <label className="block text-slate-300 mb-1">Series Title</label>
                      <input
                        type="text"
                        required
                        value={newSeries.title}
                        onChange={(e) => setNewSeries({ ...newSeries, title: e.target.value })}
                        placeholder="e.g. Breaking Bad"
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-3 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Synopsis / Storyline</label>
                      <textarea
                        required
                        rows={4}
                        value={newSeries.description}
                        onChange={(e) => setNewSeries({ ...newSeries, description: e.target.value })}
                        placeholder="TV Series overview..."
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-3 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>

                    {/* Series Cast & Actors Section */}
                    <div className="bg-white/5 border border-cine-border p-4 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="block text-slate-200 font-bold">Series Cast & Actors ({newSeries.cast?.length || 0})</label>
                          <span className="text-[10px] text-cine-muted">Starring cast members and characters</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsActorModalOpen(true)}
                          className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 rounded-lg border border-cyan-500/30 transition-all"
                        >
                          + Add Actor
                        </button>
                      </div>

                      {newSeries.cast && newSeries.cast.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
                          {newSeries.cast.map((actor, idx) => {
                            const aName = typeof actor === 'string' ? actor : actor.name;
                            const aChar = typeof actor === 'object' ? actor.character : '';
                            const aPic = typeof actor === 'object' ? actor.profileUrl : '';
                            return (
                              <div key={idx} className="relative group bg-black/40 border border-white/10 rounded-xl p-2.5 flex items-center gap-2.5">
                                {aPic ? (
                                  <img src={aPic} alt={aName} className="w-9 h-9 rounded-full object-cover border border-white/20" />
                                ) : (
                                  <div className="w-9 h-9 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-bold flex items-center justify-center">
                                    {aName?.charAt(0) || 'A'}
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="text-[11px] font-bold text-white truncate">{aName}</p>
                                  {aChar && <p className="text-[10px] text-cine-muted truncate">{aChar}</p>}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = newSeries.cast.filter((_, i) => i !== idx);
                                    setNewSeries({ ...newSeries, cast: updated });
                                  }}
                                  className="text-red-400 hover:text-red-300 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-cine-muted italic">No cast added yet. Click "+ Add Actor" to assign cast members.</p>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Media & Meta */}
                  <div className="space-y-5 bg-cine-surface border border-cine-border p-6 rounded-3xl h-fit">
                    {/* Poster Image */}
                    <div>
                      <label className="block text-slate-300 mb-1">Poster Image (Vertical)</label>
                      <div className="space-y-2">
                        {newSeries.posterUrl && (
                          <div className="relative w-28 h-40 mx-auto rounded-xl overflow-hidden border border-white/10 shadow-lg">
                            <img src={newSeries.posterUrl} alt="Poster" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex gap-2 items-center">
                          <input
                            type="text"
                            required
                            value={newSeries.posterUrl}
                            onChange={(e) => setNewSeries({ ...newSeries, posterUrl: e.target.value })}
                            placeholder="https://... or upload"
                            className="flex-1 bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                          />
                          <label className="flex items-center gap-1.5 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-3 py-2.5 rounded-xl cursor-pointer transition-all shadow">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, 'posterUrl', setNewSeries)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Backdrop Image */}
                    <div>
                      <label className="block text-slate-300 mb-1">Backdrop Image (Banner)</label>
                      <div className="space-y-2">
                        {newSeries.backdropUrl && (
                          <div className="relative w-full h-24 rounded-xl overflow-hidden border border-white/10 shadow">
                            <img src={newSeries.backdropUrl} alt="Backdrop" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex gap-2 items-center">
                          <input
                            type="text"
                            required
                            value={newSeries.backdropUrl}
                            onChange={(e) => setNewSeries({ ...newSeries, backdropUrl: e.target.value })}
                            placeholder="https://... or upload"
                            className="flex-1 bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                          />
                          <label className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2.5 rounded-xl cursor-pointer transition-all border border-white/20">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, 'backdropUrl', setNewSeries)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Meta Fields */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-slate-300 mb-1">Total Seasons</label>
                        <input
                          type="number"
                          value={newSeries.totalSeasons || 1}
                          onChange={(e) => setNewSeries({ ...newSeries, totalSeasons: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Status</label>
                        <select
                          value={newSeries.status || 'Ongoing'}
                          onChange={(e) => setNewSeries({ ...newSeries, status: e.target.value })}
                          className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        >
                          <option value="Ongoing">Ongoing</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Release Year</label>
                        <input
                          type="number"
                          value={newSeries.releaseYear || 2024}
                          onChange={(e) => setNewSeries({ ...newSeries, releaseYear: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Rating</label>
                        <input
                          type="number"
                          step="0.1"
                          value={newSeries.rating || 8.0}
                          onChange={(e) => setNewSeries({ ...newSeries, rating: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Fake Views</label>
                        <input
                          type="number"
                          value={newSeries.views || 0}
                          onChange={(e) => setNewSeries({ ...newSeries, views: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Fake Likes</label>
                        <input
                          type="number"
                          value={newSeries.likes || 0}
                          onChange={(e) => setNewSeries({ ...newSeries, likes: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Trailer URL (YouTube)</label>
                      <input
                        type="url"
                        value={newSeries.trailerUrl}
                        onChange={(e) => setNewSeries({ ...newSeries, trailerUrl: e.target.value })}
                        placeholder="https://youtube.com/..."
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                      />
                    </div>

                    <div className="pt-3 border-t border-cine-border">
                      <button
                        type="submit"
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Save className="w-4 h-4" /> {editingSeries ? 'Save Changes' : 'Publish TV Series'}
                      </button>
                    </div>
                  </div>
                </div>
              </form>

              {/* Smart Actor Search & Picker Modal for Series */}
              <ActorSelectModal
                isOpen={isActorModalOpen}
                onClose={() => setIsActorModalOpen(false)}
                onSelectActor={(actor) => {
                  const existing = newSeries.cast || [];
                  const idx = existing.findIndex((c) => (c.name || '').toLowerCase() === actor.name.toLowerCase());
                  if (idx >= 0) {
                    const updated = [...existing];
                    updated[idx] = actor;
                    setNewSeries({ ...newSeries, cast: updated });
                  } else {
                    setNewSeries({ ...newSeries, cast: [...existing, actor] });
                  }
                }}
              />
            </div>
  );
}
