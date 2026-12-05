import React, { useState } from 'react';
import { api } from '../../services/api';
import { toast } from 'react-hot-toast';
import { ArrowLeft, ListVideo, Pencil, Trash2, Plus, Upload, Save, DownloadCloud } from 'lucide-react';

export default function EpisodesManager({
  currentManagingSeries,
  selectedSeasonFilter,
  setSelectedSeasonFilter,
  newEpisode,
  setNewEpisode,
  editingEpisode,
  handleAddEpisode,
  handleEditEpisodeClick,
  handleCancelEditEpisode,
  handleDeleteEpisode,
  isImportingEpisodes: _isImportingEpisodes,
  handleFileUpload,
  uploadingField,
  navigate,
  activeSeriesId
}) {
  const [uploadingVideoIdx, setUploadingVideoIdx] = useState(null);
  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Episodes Manager Header */}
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
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
                        <ListVideo className="w-6 h-6 text-emerald-400" />
                        <span>Episodes Manager: {currentManagingSeries?.title || 'Loading...'}</span>
                      </h1>
                    </div>
                    <p className="text-xs text-cine-muted mt-0.5">
                      Manage seasons, add video stream sources, and configure subtitles
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {currentManagingSeries && (
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/series/edit/${currentManagingSeries._id}`)}
                      className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition-all cursor-pointer"
                    >
                      Edit Series Info
                    </button>
                  )}
                </div>
              </div>

              {!currentManagingSeries ? (
                <div className="p-12 text-center bg-cine-surface border border-cine-border rounded-3xl">
                  <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-xs font-bold text-cine-muted">Loading TV Series & Episodes...</p>
                </div>
              ) : (
                <>
                  {/* Series Overview Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-cine-surface border border-cine-border rounded-2xl shadow-sm">
                    <div className="flex items-center gap-4">
                      <img
                        src={currentManagingSeries.posterUrl}
                        alt={currentManagingSeries.title}
                        className="w-12 h-16 object-cover rounded-lg shadow border border-white/10"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold text-white">{currentManagingSeries.title}</h2>
                        </div>
                        <p className="text-xs text-cine-muted flex items-center gap-2 mt-0.5">
                          <span>{currentManagingSeries.totalSeasons || 1} Season(s)</span>
                          <span>•</span>
                          <span className="text-emerald-400 font-bold">{currentManagingSeries.episodes?.length || 0} Total Episodes</span>
                          <span>•</span>
                          <span>{currentManagingSeries.status || 'Ongoing'}</span>
                        </p>
                      </div>
                    </div>

                    {/* Season Filter Selector */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-300">Filter Season:</span>
                      <select
                        value={selectedSeasonFilter}
                        onChange={(e) => setSelectedSeasonFilter(e.target.value)}
                        className="bg-cine-dark border border-cine-border rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                      >
                        <option value="all">All Seasons ({currentManagingSeries.episodes?.length || 0})</option>
                        {Array.from({ length: currentManagingSeries.totalSeasons || 1 }, (_, i) => i + 1).map((s) => (
                          <option key={s} value={s}>Season {s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left 7 cols: Uploaded Episodes List */}
                    <div className="lg:col-span-7 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-300">
                          Episode List ({currentManagingSeries.episodes?.filter(ep => selectedSeasonFilter === 'all' || String(ep.season?.seasonNumber || 1) === String(selectedSeasonFilter)).length || 0})
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            const formEl = document.getElementById('episode-form-section');
                            if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="text-xs text-emerald-400 font-bold hover:underline cursor-pointer"
                        >
                          + Add New Episode
                        </button>
                      </div>

                      <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
                        {(!currentManagingSeries.episodes || currentManagingSeries.episodes.length === 0) ? (
                          <div className="p-8 text-center bg-cine-surface border border-cine-border rounded-2xl">
                            <p className="text-xs text-cine-muted italic mb-3">No episodes uploaded yet.</p>
                            <button
                              type="button"
                              onClick={() => {
                                const formEl = document.getElementById('episode-form-section');
                                if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-all cursor-pointer"
                            >
                              + Add First Episode
                            </button>
                          </div>
                        ) : (
                          currentManagingSeries.episodes
                            .filter(ep => selectedSeasonFilter === 'all' || String(ep.season?.seasonNumber || 1) === String(selectedSeasonFilter))
                            .map((ep) => (
                              <div
                                key={ep._id}
                                className={`flex items-center justify-between p-3.5 rounded-2xl bg-cine-surface border transition-all ${
                                  editingEpisode?._id === ep._id
                                    ? 'border-emerald-500 shadow-lg glow-emerald bg-emerald-500/5'
                                    : 'border-cine-border hover:border-white/20'
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {ep.thumbnailUrl ? (
                                    <img
                                      src={ep.thumbnailUrl}
                                      alt={ep.title}
                                      className="w-16 h-11 object-cover rounded-lg border border-white/10 shrink-0"
                                    />
                                  ) : (
                                    <div className="w-16 h-11 bg-white/5 rounded-lg border border-white/10 flex items-center justify-center shrink-0 text-[10px] text-cine-muted font-bold">
                                      NO THUMB
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="bg-emerald-500/15 text-emerald-400 px-2 py-0.5 rounded text-[10px] font-black shrink-0">
                                        S{ep.season?.seasonNumber || 1}:E{ep.episodeNumber}
                                      </span>
                                      <p className="font-bold text-white text-xs truncate">{ep.title || `Episode ${ep.episodeNumber}`}</p>
                                    </div>
                                    <p className="text-[11px] text-cine-muted flex items-center gap-2 mt-0.5 truncate">
                                      <span>{ep.duration || 45} mins</span>
                                      <span>•</span>
                                      <span className="font-mono text-zinc-400 truncate max-w-[200px]">{ep.videoUrl}</span>
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                  <button
                                    onClick={() => handleEditEpisodeClick(ep)}
                                    className="p-2 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors cursor-pointer"
                                    title="Edit Episode"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteEpisode(ep._id)}
                                    className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                                    title="Delete Episode"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))
                        )}
                      </div>
                    </div>

                    {/* Right 5 cols: Add / Edit Episode Form */}
                    <div id="episode-form-section" className="lg:col-span-5 bg-cine-surface border border-cine-border p-6 rounded-3xl space-y-4 text-xs font-semibold h-fit">
                      <div className="flex items-center justify-between pb-3 border-b border-cine-border">
                        <h3 className="text-sm font-bold uppercase text-white flex items-center gap-2">
                          {editingEpisode ? (
                            <>
                              <Pencil className="w-4 h-4 text-blue-400" />
                              <span>Edit Episode {editingEpisode.episodeNumber}</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4 text-emerald-400" />
                              <span>Add New Episode</span>
                            </>
                          )}
                        </h3>
                        {editingEpisode && (
                          <button
                            type="button"
                            onClick={handleCancelEditEpisode}
                            className="text-[11px] text-cine-muted hover:text-white font-bold cursor-pointer"
                          >
                            ✕ Cancel Edit
                          </button>
                        )}
                      </div>

                      <form onSubmit={handleAddEpisode} className="space-y-4">
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="block text-slate-300 mb-1">Season #</label>
                            <input
                              type="number"
                              min="1"
                              required
                              value={newEpisode.seasonNumber}
                              onChange={(e) => setNewEpisode({ ...newEpisode, seasonNumber: e.target.value })}
                              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-white outline-none focus:border-emerald-400"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-300 mb-1">Episode #</label>
                            <input
                              type="number"
                              min="1"
                              required
                              value={newEpisode.episodeNumber}
                              onChange={(e) => setNewEpisode({ ...newEpisode, episodeNumber: e.target.value })}
                              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-white outline-none focus:border-emerald-400"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-300 mb-1">Duration (Min)</label>
                            <input
                              type="number"
                              value={newEpisode.duration}
                              onChange={(e) => setNewEpisode({ ...newEpisode, duration: e.target.value })}
                              className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-white outline-none focus:border-emerald-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-slate-300 mb-1">Episode Title</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Chapter 1: The First Encounter"
                            value={newEpisode.title}
                            onChange={(e) => setNewEpisode({ ...newEpisode, title: e.target.value })}
                            className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-emerald-400"
                          />
                        </div>

                        <div>
                          <label className="block text-slate-300 mb-1">Video Stream URL (.mp4, .m3u8, embed)</label>
                          <input
                            type="text"
                            required
                            placeholder="https://..."
                            value={newEpisode.videoUrl}
                            onChange={(e) => {
                              const val = e.target.value;
                              const currentServers = [...(newEpisode.servers || [])];
                              if (currentServers.length > 0) {
                                currentServers[0] = { ...currentServers[0], url: val };
                              } else {
                                currentServers.push({ name: 'Server 1 (Primary 4K)', url: val, quality: '4K UHD' });
                              }
                              setNewEpisode({ ...newEpisode, videoUrl: val, servers: currentServers });
                            }}
                            className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-emerald-400 font-mono"
                          />
                        </div>

                        {/* Thumbnail */}
                        <div>
                          <label className="block text-slate-300 mb-1">Thumbnail Image</label>
                          <div className="flex gap-2 items-center">
                            {newEpisode.thumbnailUrl && (
                              <img src={newEpisode.thumbnailUrl} alt="Thumbnail" className="w-12 h-8 object-cover rounded-lg border border-white/10" />
                            )}
                            <input
                              type="text"
                              placeholder="Thumbnail URL or upload"
                              value={newEpisode.thumbnailUrl}
                              onChange={(e) => setNewEpisode({ ...newEpisode, thumbnailUrl: e.target.value })}
                              className="flex-1 bg-cine-dark border border-cine-border rounded-xl p-2 text-xs text-white outline-none focus:border-emerald-400"
                            />
                            <label className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer transition-all border border-white/20">
                              <Upload className="w-3.5 h-3.5" />
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleFileUpload(e, 'thumbnailUrl', setNewEpisode)}
                                className="hidden"
                              />
                            </label>
                          </div>
                        </div>

                        {/* Multi-Servers for Episode with Direct Link, Upload and Embed */}
                        <div className="bg-white/5 border border-cine-border p-3.5 rounded-2xl space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div>
                              <label className="block text-slate-200 font-bold text-[11px]">Episode Streaming Servers</label>
                              <p className="text-[10px] text-cine-muted">Direct Stream Link, Video File Upload, or Embed Iframe Player</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setNewEpisode({
                                ...newEpisode,
                                servers: [...(newEpisode.servers || []), { name: `Server ${(newEpisode.servers?.length || 0) + 1}`, url: '', quality: '4K UHD', type: 'link' }]
                              })}
                              className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                            >
                              + Add Server
                            </button>
                          </div>
                          {(newEpisode.servers || []).map((srv, idx) => {
                            const currentType = srv.type || (srv.url?.includes('<iframe') || srv.url?.includes('/embed/') ? 'embed' : srv.url?.startsWith('/uploads/videos/') ? 'upload' : 'link');
                            return (
                              <div key={idx} className="p-2.5 rounded-xl bg-cine-dark/60 border border-white/5 space-y-2">
                                <div className="flex flex-wrap gap-2 items-center">
                                  {/* Type */}
                                  <select
                                    value={currentType}
                                    onChange={(e) => {
                                      const updated = [...newEpisode.servers];
                                      updated[idx].type = e.target.value;
                                      setNewEpisode({ ...newEpisode, servers: updated });
                                    }}
                                    className="bg-cine-surface border border-cine-border rounded-lg px-2 py-1.5 text-[11px] text-cyan-300 font-bold outline-none"
                                  >
                                    <option value="link">Direct Link</option>
                                    <option value="upload">Upload Video</option>
                                    <option value="embed">Embed / Iframe</option>
                                  </select>

                                  {/* Name */}
                                  <input
                                    type="text"
                                    placeholder="Server Name"
                                    value={srv.name}
                                    onChange={(e) => {
                                      const updated = [...newEpisode.servers];
                                      updated[idx].name = e.target.value;
                                      setNewEpisode({ ...newEpisode, servers: updated });
                                    }}
                                    className="w-28 bg-cine-surface border border-cine-border rounded-lg p-1.5 text-[11px] text-white outline-none"
                                  />

                                  {/* URL / Upload / Embed Input */}
                                  <div className="flex-1 flex gap-2 items-center min-w-[220px]">
                                    <input
                                      type="text"
                                      placeholder={
                                        currentType === 'embed'
                                          ? 'Embed URL or <iframe src="..."></iframe>'
                                          : currentType === 'upload'
                                          ? '/uploads/videos/... or click Upload'
                                          : 'Stream URL (.mp4, .m3u8)'
                                      }
                                      value={srv.url}
                                      onChange={(e) => {
                                        let val = e.target.value;
                                        const updated = [...newEpisode.servers];
                                        updated[idx].url = val;
                                        if (val.includes('<iframe') && !updated[idx].type) {
                                          updated[idx].type = 'embed';
                                        }
                                        setNewEpisode({ ...newEpisode, servers: updated, videoUrl: idx === 0 ? val : newEpisode.videoUrl });
                                      }}
                                      className="flex-1 bg-cine-surface border border-cine-border rounded-lg p-1.5 text-[11px] text-white outline-none font-mono"
                                    />

                                    {/* Upload Video Button */}
                                    {(currentType === 'upload' || !srv.url) && (
                                      <label className="bg-cine-red hover:bg-red-700 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-1 shrink-0 shadow transition-all">
                                        <Upload className="w-3 h-3" />
                                        <span>{uploadingVideoIdx === idx ? 'Uploading...' : 'Upload'}</span>
                                        <input
                                          type="file"
                                          accept="video/mp4,video/webm,video/x-matroska,video/quicktime"
                                          disabled={uploadingVideoIdx !== null}
                                          onChange={async (e) => {
                                            const file = e.target.files?.[0];
                                            if (!file) return;
                                            setUploadingVideoIdx(idx);
                                            try {
                                              const form = new FormData();
                                              form.append('file', file);
                                              const res = await api.uploadFile(form, 'videos', `ep-${newEpisode.title || 'episode'}`);
                                              if (res.url) {
                                                const updated = [...newEpisode.servers];
                                                updated[idx].url = res.url;
                                                updated[idx].type = 'upload';
                                                setNewEpisode({
                                                  ...newEpisode,
                                                  servers: updated,
                                                  videoUrl: idx === 0 ? res.url : newEpisode.videoUrl,
                                                });
                                                toast.success('Episode video uploaded to /public/uploads/videos/ successfully!');
                                              }
                                            } catch (err) {
                                              toast.error('Video upload failed: ' + err.message);
                                            } finally {
                                              setUploadingVideoIdx(null);
                                            }
                                          }}
                                          className="hidden"
                                        />
                                      </label>
                                    )}
                                  </div>

                                  {/* Delete */}
                                  {(newEpisode.servers || []).length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = newEpisode.servers.filter((_, i) => i !== idx);
                                        setNewEpisode({ ...newEpisode, servers: updated });
                                      }}
                                      className="p-1 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                                      title="Remove Server"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Episode Download Settings (Local / External / Disabled) */}
                        <div className="bg-white/5 border border-cine-border p-3.5 rounded-2xl space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                            <div>
                              <label className="block text-slate-200 font-bold text-xs">Episode Download Configuration</label>
                              <p className="text-[10px] text-cine-muted">Configure how users download this episode on web and the Flutter mobile app.</p>
                            </div>
                            {newEpisode.downloadType !== 'disabled' && (
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border self-start sm:self-auto ${
                                newEpisode.downloadType === 'external'
                                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              }`}>
                                {newEpisode.downloadType === 'external' ? '🌐 External Browser' : '📥 Direct In-App Offline'}
                              </span>
                            )}
                          </div>

                          {/* Mode Selector Tabs */}
                          <div className="grid grid-cols-3 gap-1.5 bg-black/30 p-1 rounded-xl border border-white/5">
                            <button
                              type="button"
                              onClick={() => setNewEpisode((prev) => ({ ...prev, downloadType: 'local' }))}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                (newEpisode.downloadType || 'local') === 'local'
                                  ? 'bg-emerald-600 text-white shadow'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <span>📥 Local / In-App</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setNewEpisode((prev) => ({ ...prev, downloadType: 'external' }))}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                newEpisode.downloadType === 'external'
                                  ? 'bg-amber-500 text-black font-bold shadow'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <span>🌐 External</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setNewEpisode((prev) => ({ ...prev, downloadType: 'disabled' }))}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                                newEpisode.downloadType === 'disabled'
                                  ? 'bg-zinc-700 text-white shadow'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              <span>🚫 Disabled</span>
                            </button>
                          </div>

                          {/* Content based on selected mode */}
                          {newEpisode.downloadType !== 'disabled' && (
                            <div className="space-y-2.5 pt-0.5">
                              {/* Helper Info Banner */}
                              {newEpisode.downloadType === 'external' ? (
                                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5 text-[11px] text-amber-200/90 flex items-start gap-1.5">
                                  <span className="text-xs shrink-0">🌐</span>
                                  <div>
                                    <p className="font-semibold text-amber-300">External Web Download:</p>
                                    <p className="text-[10px] text-amber-200/80">In the Flutter mobile app, clicking Download will directly open this link in the device's external browser (Chrome / Safari).</p>
                                  </div>
                                </div>
                              ) : (
                                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2.5 text-[11px] text-emerald-200/90 flex items-start gap-1.5">
                                  <span className="text-xs shrink-0">📥</span>
                                  <div>
                                    <p className="font-semibold text-emerald-300">Direct In-App Offline Download:</p>
                                    <p className="text-[10px] text-emerald-200/80">In the Flutter mobile app, this episode will be downloaded and saved offline inside the app for offline viewing without internet.</p>
                                  </div>
                                </div>
                              )}

                              {/* URL Input Row with Auto-Fill */}
                              <div className="flex flex-col sm:flex-row gap-1.5">
                                <input
                                  type="text"
                                  placeholder={
                                    newEpisode.downloadType === 'external'
                                      ? 'e.g. https://mega.nz/file/... or https://drive.google.com/...'
                                      : 'e.g. https://cdn.example.com/episode.mp4 or /uploads/videos/...'
                                  }
                                  value={newEpisode.downloadUrl || ''}
                                  onChange={(e) => setNewEpisode({ ...newEpisode, downloadUrl: e.target.value })}
                                  className="flex-1 bg-cine-dark border border-cine-border rounded-lg p-2 text-[11px] text-white outline-none font-mono focus:border-emerald-400"
                                />

                                {/* Auto-Fill Button for Local Mode */}
                                {newEpisode.downloadType !== 'external' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const videoSource = newEpisode.servers?.[0]?.url || newEpisode.videoUrl || '';
                                      if (videoSource) {
                                        setNewEpisode((prev) => ({ ...prev, downloadUrl: videoSource }));
                                        toast.success('Auto-filled episode download URL from video stream!');
                                      } else {
                                        toast.error('No video URL found in episode to auto-fill.');
                                      }
                                    }}
                                    className="bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 font-bold text-[10px] px-2.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-1 shrink-0 transition-all"
                                    title="Auto-copy primary video stream URL to download URL"
                                  >
                                    <DownloadCloud className="w-3 h-3" />
                                    <span>Auto-Fill Video</span>
                                  </button>
                                )}

                                {/* Direct Upload Button */}
                                {newEpisode.downloadType !== 'external' && (
                                  <label className="bg-white/10 hover:bg-white/20 text-white font-bold text-[10px] px-2.5 py-1.5 rounded-lg cursor-pointer flex items-center gap-1 shrink-0 shadow transition-all border border-white/10">
                                    <Upload className="w-3 h-3" />
                                    <span>Upload</span>
                                    <input
                                      type="file"
                                      accept="video/*"
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        if (!file) return;
                                        try {
                                          const form = new FormData();
                                          form.append('file', file);
                                          const res = await api.uploadFile(form, 'videos', `ep-${newEpisode.episodeNumber}-download`);
                                          if (res.url) {
                                            setNewEpisode((prev) => ({ ...prev, downloadUrl: res.url }));
                                            toast.success('Episode download file uploaded!');
                                          }
                                        } catch (err) {
                                          toast.error('Upload failed: ' + err.message);
                                        }
                                      }}
                                      className="hidden"
                                    />
                                  </label>
                                )}

                                {newEpisode.downloadUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setNewEpisode({ ...newEpisode, downloadUrl: '' })}
                                    className="p-1.5 text-red-400 hover:text-red-300 transition-colors cursor-pointer self-center"
                                    title="Clear download URL"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {newEpisode.downloadType === 'disabled' && (
                            <p className="text-[10px] text-slate-400 italic bg-black/20 p-2 rounded-lg border border-white/5">
                              🚫 Downloads are disabled for this episode.
                            </p>
                          )}
                        </div>


                        {/* Auto-Skip Intro & Outro */}
                        <div className="bg-black/20 rounded-xl p-3 border border-white/5 space-y-3">
                            <label className="block text-slate-200 font-bold text-[11px] uppercase tracking-wider">Auto-Skip Timestamps (in seconds)</label>
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-[10px] text-slate-400 mb-1">Intro Start (s)</label>
                                    <input
                                        type="number"
                                        value={newEpisode.introStart || 0}
                                        onChange={(e) => setNewEpisode({ ...newEpisode, introStart: Number(e.target.value) })}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] text-slate-400 mb-1">Intro End (s)</label>
                                    <input
                                        type="number"
                                        value={newEpisode.introEnd || 0}
                                        onChange={(e) => setNewEpisode({ ...newEpisode, introEnd: Number(e.target.value) })}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] text-slate-400 mb-1">Outro Start (s)</label>
                                    <input
                                        type="number"
                                        value={newEpisode.outroStart || 0}
                                        onChange={(e) => setNewEpisode({ ...newEpisode, outroStart: Number(e.target.value) })}
                                        className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Subtitles for Episode */}
                        <div className="bg-white/5 border border-cine-border p-3.5 rounded-2xl space-y-2.5">
                          <div className="flex items-center justify-between">
                            <label className="block text-slate-200 font-bold text-[11px]">Episode Subtitles (.vtt / .srt)</label>
                            <button
                              type="button"
                              onClick={() => setNewEpisode({
                                ...newEpisode,
                                subtitles: [...(newEpisode.subtitles || []), { lang: 'Arabic', code: 'ar', url: '' }]
                              })}
                              className="text-[10px] font-bold text-amber-400 hover:text-amber-300 cursor-pointer"
                            >
                              + Add Subtitle
                            </button>
                          </div>
                          {(newEpisode.subtitles || []).map((sub, idx) => (
                            <div key={idx} className="flex gap-1.5 items-center">
                              <input
                                type="text"
                                placeholder="Lang"
                                value={sub.lang}
                                onChange={(e) => {
                                  const updated = [...newEpisode.subtitles];
                                  updated[idx].lang = e.target.value;
                                  setNewEpisode({ ...newEpisode, subtitles: updated });
                                }}
                                className="w-1/3 bg-cine-dark border border-cine-border rounded-lg p-1.5 text-[11px] text-white outline-none"
                              />
                              <input
                                type="text"
                                placeholder="Subtitle URL"
                                value={sub.url}
                                onChange={(e) => {
                                  const updated = [...newEpisode.subtitles];
                                  updated[idx].url = e.target.value;
                                  setNewEpisode({ ...newEpisode, subtitles: updated });
                                }}
                                className="flex-1 bg-cine-dark border border-cine-border rounded-lg p-1.5 text-[11px] text-white outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = newEpisode.subtitles.filter((_, i) => i !== idx);
                                  setNewEpisode({ ...newEpisode, subtitles: updated });
                                }}
                                className="p-1 text-red-400 hover:text-red-300"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="pt-2">
                          <button
                            type="submit"
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
                          >
                            <Save className="w-4 h-4" /> {editingEpisode ? 'Save Changes' : '+ Save & Publish Episode'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </>
              )}
            </div>
  );
}
