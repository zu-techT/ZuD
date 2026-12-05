import React, { useState } from 'react';
import { api } from '../../services/api';
import { toast } from 'react-hot-toast';
import { ArrowLeft, Save, Trash2, Upload, DownloadCloud } from 'lucide-react';
import ActorSelectModal from './ActorSelectModal';

export default function MovieForm({
  editingMovie,
  newMovie,
  setNewMovie,
  handleSaveMovie,
  handleFileUpload,
  uploadingField,
  genres: _genres,
  navigate,
  subTab,
  activeMovieId
}) {
  const [isActorModalOpen, setIsActorModalOpen] = useState(false);
  const [uploadingVideoIdx, setUploadingVideoIdx] = useState(null);

  return (
            <div className="space-y-6 max-w-6xl mx-auto">
              {/* Top Navigation & Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-cine-border">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/admin/movies')}
                    className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-4 py-2.5 rounded-xl transition-all cursor-pointer border border-cine-border shadow-sm"
                  >
                    <ArrowLeft className="w-4 h-4 text-cine-red" /> Back to Movies Catalog
                  </button>
                  <div>
                    <h1 className="text-xl md:text-2xl font-black text-white">
                      {editingMovie ? `Edit Movie: ${editingMovie.title}` : 'Add New Movie Manually'}
                    </h1>
                    <p className="text-xs text-cine-muted mt-0.5">
                      {editingMovie ? 'Modify movie information, streaming servers, and cast' : 'Add a new movie title to your catalog'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/admin/movies')}
                    className="px-4 py-2 text-cine-muted hover:text-white text-xs font-bold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveMovie}
                    className="bg-cine-red hover:bg-red-700 text-white font-bold px-6 py-2.5 rounded-xl glow-sapphire text-xs transition-all cursor-pointer flex items-center gap-2 shadow-lg"
                  >
                    <Save className="w-4 h-4" /> {editingMovie ? 'Save Changes' : 'Publish Movie'}
                  </button>
                </div>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSaveMovie} className="space-y-6 text-xs font-semibold">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left 2 Cols: Main Info */}
                  <div className="lg:col-span-2 space-y-5 bg-cine-surface border border-cine-border p-6 rounded-3xl">
                    <div>
                      <label className="block text-slate-300 mb-1">Movie Title</label>
                      <input
                        type="text"
                        required
                        value={newMovie.title}
                        onChange={(e) => setNewMovie({ ...newMovie, title: e.target.value })}
                        placeholder="e.g. Dune: Part Two"
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-3 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Synopsis / Storyline</label>
                      <textarea
                        required
                        rows={4}
                        value={newMovie.description}
                        onChange={(e) => setNewMovie({ ...newMovie, description: e.target.value })}
                        placeholder="Movie plot..."
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-3 text-sm text-white outline-none focus:border-cine-red"
                      />
                    </div>

                    {/* Multi-Server Stream Section with Upload, Direct Link & Embed */}
                    <div className="bg-white/5 border border-cine-border p-4 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="block text-slate-200 font-bold">Streaming Servers (Multi-Server Switcher)</label>
                          <p className="text-[11px] text-cine-muted">Support Direct Link (.mp4/.m3u8), Direct Video File Upload to /uploads/videos/, or Iframe Embed Player.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setNewMovie({
                            ...newMovie,
                            servers: [...newMovie.servers, { name: `Server ${newMovie.servers.length + 1}`, url: '', quality: '1080p', type: 'link' }]
                          })}
                          className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                        >
                          + Add Backup Server
                        </button>
                      </div>
                      {newMovie.servers.map((srv, idx) => {
                        const currentType = srv.type || (srv.url?.includes('<iframe') || srv.url?.includes('/embed/') ? 'embed' : srv.url?.startsWith('/uploads/videos/') ? 'upload' : 'link');
                        return (
                          <div key={idx} className="p-3 rounded-xl bg-cine-dark/50 border border-white/5 space-y-2">
                            <div className="flex flex-wrap gap-2 items-center">
                              {/* Source Type */}
                              <select
                                value={currentType}
                                onChange={(e) => {
                                  const updated = [...newMovie.servers];
                                  updated[idx].type = e.target.value;
                                  setNewMovie({ ...newMovie, servers: updated });
                                }}
                                className="bg-cine-surface border border-cine-border rounded-xl px-2.5 py-2 text-xs text-cyan-300 font-bold outline-none"
                              >
                                <option value="link">Direct Stream Link</option>
                                <option value="upload">Upload Video File</option>
                                <option value="embed">Embed Player / Iframe</option>
                              </select>

                              {/* Server Name */}
                              <input
                                type="text"
                                placeholder="Server Name (e.g. Server 1 4K)"
                                value={srv.name}
                                onChange={(e) => {
                                  const updated = [...newMovie.servers];
                                  updated[idx].name = e.target.value;
                                  setNewMovie({ ...newMovie, servers: updated });
                                }}
                                className="w-36 bg-cine-surface border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none"
                              />

                              {/* Stream / Embed / Upload Input */}
                              <div className="flex-1 flex gap-2 items-center min-w-[240px]">
                                <input
                                  type="text"
                                  placeholder={
                                    currentType === 'embed'
                                      ? 'Embed URL or <iframe src="..."></iframe>'
                                      : currentType === 'upload'
                                      ? '/uploads/videos/filename.mp4 (or click Upload Video)'
                                      : 'Stream URL (.mp4, .m3u8, CDN)'
                                  }
                                  value={srv.url}
                                  onChange={(e) => {
                                    let val = e.target.value;
                                    const updated = [...newMovie.servers];
                                    updated[idx].url = val;
                                    if (val.includes('<iframe') && !updated[idx].type) {
                                      updated[idx].type = 'embed';
                                    }
                                    setNewMovie({ ...newMovie, servers: updated, videoUrl: idx === 0 ? val : newMovie.videoUrl });
                                  }}
                                  className="flex-1 bg-cine-surface border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                                />

                                {/* Upload Video File Button */}
                                {(currentType === 'upload' || !srv.url) && (
                                  <label className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 shrink-0 shadow transition-all">
                                    <Upload className="w-3.5 h-3.5" />
                                    <span>{uploadingVideoIdx === idx ? 'Uploading...' : 'Upload Video'}</span>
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
                                          const res = await api.uploadFile(form, 'videos', `${newMovie.title || 'movie'}-stream`);
                                          if (res.url) {
                                            const updated = [...newMovie.servers];
                                            updated[idx].url = res.url;
                                            updated[idx].type = 'upload';
                                            setNewMovie({
                                              ...newMovie,
                                              servers: updated,
                                              videoUrl: idx === 0 ? res.url : newMovie.videoUrl,
                                            });
                                            toast.success('Video uploaded to /public/uploads/videos/ successfully!');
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

                              {/* Quality */}
                              <select
                                value={srv.quality}
                                onChange={(e) => {
                                  const updated = [...newMovie.servers];
                                  updated[idx].quality = e.target.value;
                                  setNewMovie({ ...newMovie, servers: updated });
                                }}
                                className="bg-cine-surface border border-cine-border rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                              >
                                <option value="4K UHD">4K UHD</option>
                                <option value="1080p">1080p</option>
                                <option value="720p">720p</option>
                                <option value="Backup">Backup</option>
                              </select>

                              {/* Delete button */}
                              {newMovie.servers.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = newMovie.servers.filter((_, i) => i !== idx);
                                    setNewMovie({ ...newMovie, servers: updated });
                                  }}
                                  className="p-2 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                                  title="Remove Server"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Download Settings (Local / External / Disabled) */}
                    <div className="bg-white/5 border border-cine-border p-5 rounded-2xl space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <label className="block text-slate-200 font-bold text-sm">Download Configuration</label>
                          <p className="text-xs text-cine-muted">Configure how users download this movie on web and the Flutter mobile app.</p>
                        </div>
                        {newMovie.downloadType !== 'disabled' && (
                          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border self-start sm:self-auto ${
                            newMovie.downloadType === 'external'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          }`}>
                            {newMovie.downloadType === 'external' ? '🌐 External Browser Link' : '📥 Direct In-App Offline'}
                          </span>
                        )}
                      </div>

                      {/* Mode Selector Tabs */}
                      <div className="grid grid-cols-3 gap-2 bg-black/30 p-1 rounded-xl border border-white/5">
                        <button
                          type="button"
                          onClick={() => setNewMovie((prev) => ({ ...prev, downloadType: 'local' }))}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            (newMovie.downloadType || 'local') === 'local'
                              ? 'bg-cine-red text-white shadow-lg'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>📥 Local / In-App</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewMovie((prev) => ({ ...prev, downloadType: 'external' }))}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            newMovie.downloadType === 'external'
                              ? 'bg-amber-500 text-black font-bold shadow-lg'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>🌐 External Browser</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewMovie((prev) => ({ ...prev, downloadType: 'disabled' }))}
                          className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                            newMovie.downloadType === 'disabled'
                              ? 'bg-zinc-700 text-white shadow-lg'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          <span>🚫 Disabled</span>
                        </button>
                      </div>

                      {/* Content based on selected mode */}
                      {newMovie.downloadType !== 'disabled' && (
                        <div className="space-y-3 pt-1">
                          {/* Helper Info Banner */}
                          {newMovie.downloadType === 'external' ? (
                            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-200/90 flex items-start gap-2">
                              <span className="text-sm shrink-0">🌐</span>
                              <div>
                                <p className="font-semibold text-amber-300">External Web Download:</p>
                                <p className="text-[11px] text-amber-200/80">In the Flutter mobile app, clicking Download will directly open this link in the device's external browser (Chrome / Safari). Suitable for Mega, Google Drive, Mediafire, etc.</p>
                              </div>
                            </div>
                          ) : (
                            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 text-xs text-emerald-200/90 flex items-start gap-2">
                              <span className="text-sm shrink-0">📥</span>
                              <div>
                                <p className="font-semibold text-emerald-300">Direct In-App Offline Download:</p>
                                <p className="text-[11px] text-emerald-200/80">In the Flutter mobile app, this file is downloaded and securely saved offline inside the app for offline viewing without internet.</p>
                              </div>
                            </div>
                          )}

                          {/* URL Input Row with Auto-Fill */}
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              placeholder={
                                newMovie.downloadType === 'external'
                                  ? 'e.g. https://mega.nz/file/... or https://drive.google.com/...'
                                  : 'e.g. https://cdn.example.com/movie.mp4 or /uploads/videos/movie.mp4'
                              }
                              value={newMovie.downloadUrl || ''}
                              onChange={(e) => setNewMovie({ ...newMovie, downloadUrl: e.target.value })}
                              className="flex-1 bg-cine-surface border border-cine-border rounded-xl px-3 py-2 text-xs text-white outline-none font-mono focus:border-cine-red"
                            />

                            {/* Auto-Fill Button for Local Mode */}
                            {newMovie.downloadType !== 'external' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const videoSource = newMovie.servers?.[0]?.url || newMovie.videoUrl || '';
                                  if (videoSource) {
                                    setNewMovie((prev) => ({ ...prev, downloadUrl: videoSource }));
                                    toast.success('Auto-filled download URL from primary video stream!');
                                  } else {
                                    toast.error('No video URL found in servers to auto-fill.');
                                  }
                                }}
                                className="bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 font-bold text-xs px-3 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 shrink-0 transition-all"
                                title="Auto-copy primary video stream URL to download URL"
                              >
                                <DownloadCloud className="w-3.5 h-3.5" />
                                <span>Auto-Fill Video</span>
                              </button>
                            )}

                            {/* Direct Upload Button */}
                            {newMovie.downloadType !== 'external' && (
                              <label className="bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 shrink-0 shadow transition-all border border-white/10">
                                <Upload className="w-3.5 h-3.5" />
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
                                      const res = await api.uploadFile(form, 'videos', `${newMovie.title || 'movie'}-download`);
                                      if (res.url) {
                                        setNewMovie((prev) => ({ ...prev, downloadUrl: res.url }));
                                        toast.success('Download file uploaded successfully!');
                                      }
                                    } catch (err) {
                                      toast.error('Upload failed: ' + err.message);
                                    }
                                  }}
                                  className="hidden"
                                />
                              </label>
                            )}

                            {newMovie.downloadUrl && (
                              <button
                                type="button"
                                onClick={() => setNewMovie({ ...newMovie, downloadUrl: '' })}
                                className="p-2 text-red-400 hover:text-red-300 transition-colors cursor-pointer self-center"
                                title="Clear download URL"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {newMovie.downloadType === 'disabled' && (
                        <p className="text-xs text-slate-400 italic bg-black/20 p-2.5 rounded-xl border border-white/5">
                          🚫 Downloads are disabled for this movie. No download button will appear.
                        </p>
                      )}
                    </div>


                    {/* Auto-Skip Intro & Outro */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                        <label className="block text-slate-200 font-bold mb-4">Auto-Skip Timestamps (in seconds)</label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">Intro Start (s)</label>
                                <input
                                    type="number"
                                    value={newMovie.introStart || 0}
                                    onChange={(e) => setNewMovie({ ...newMovie, introStart: Number(e.target.value) })}
                                    className="w-full bg-cine-surface border border-cine-border rounded-xl px-4 py-2 text-white outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">Intro End (s)</label>
                                <input
                                    type="number"
                                    value={newMovie.introEnd || 0}
                                    onChange={(e) => setNewMovie({ ...newMovie, introEnd: Number(e.target.value) })}
                                    className="w-full bg-cine-surface border border-cine-border rounded-xl px-4 py-2 text-white outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-xs text-slate-400 mb-1">Outro/Credits Start (s)</label>
                                <input
                                    type="number"
                                    value={newMovie.outroStart || 0}
                                    onChange={(e) => setNewMovie({ ...newMovie, outroStart: Number(e.target.value) })}
                                    className="w-full bg-cine-surface border border-cine-border rounded-xl px-4 py-2 text-white outline-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Subtitles & Captions Section */}
                    <div className="bg-white/5 border border-cine-border p-4 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="block text-slate-200 font-bold">Subtitles & Closed Captions (.vtt / .srt)</label>
                        <button
                          type="button"
                          onClick={() => setNewMovie({
                            ...newMovie,
                            subtitles: [...newMovie.subtitles, { lang: 'Arabic (العربية)', code: 'ar', url: '' }]
                          })}
                          className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 cursor-pointer"
                        >
                          + Add Language Track
                        </button>
                      </div>
                      {newMovie.subtitles.map((sub, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            placeholder="Language (e.g. English, Arabic)"
                            value={sub.lang}
                            onChange={(e) => {
                              const updated = [...newMovie.subtitles];
                              updated[idx].lang = e.target.value;
                              setNewMovie({ ...newMovie, subtitles: updated });
                            }}
                            className="w-1/3 bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none"
                          />
                          <input
                            type="text"
                            placeholder="Subtitle File URL (.vtt) or upload"
                            value={sub.url}
                            onChange={(e) => {
                              const updated = [...newMovie.subtitles];
                              updated[idx].url = e.target.value;
                              setNewMovie({ ...newMovie, subtitles: updated });
                            }}
                            className="flex-1 bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none"
                          />
                          <label className="flex items-center gap-1 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-2.5 py-2.5 rounded-xl cursor-pointer border border-white/20">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept=".vtt,.srt"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                try {
                                  const fd = new FormData();
                                  fd.append('file', file);
                                  const res = await api.uploadFile(fd);
                                  const updated = [...newMovie.subtitles];
                                  updated[idx].url = res.url;
                                  setNewMovie({ ...newMovie, subtitles: updated });
                                  toast.success(`Subtitle uploaded for ${sub.lang}!`);
                                } catch (err) {
                                  toast.error(err.message);
                                }
                              }}
                              className="hidden"
                            />
                          </label>
                          {newMovie.subtitles.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = newMovie.subtitles.filter((_, i) => i !== idx);
                                setNewMovie({ ...newMovie, subtitles: updated });
                              }}
                              className="p-2 text-red-400 hover:text-red-300 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Cast & Actors Section */}
                    <div className="bg-white/5 border border-cine-border p-4 rounded-2xl space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <label className="block text-slate-200 font-bold">Cast & Actors ({newMovie.cast?.length || 0})</label>
                          <span className="text-[10px] text-cine-muted">Actors, photos, and character roles</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsActorModalOpen(true)}
                          className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 rounded-lg border border-cyan-500/30 transition-all"
                        >
                          + Add Actor
                        </button>
                      </div>

                      {newMovie.cast && newMovie.cast.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
                          {newMovie.cast.map((actor, idx) => {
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
                                    const updated = newMovie.cast.filter((_, i) => i !== idx);
                                    setNewMovie({ ...newMovie, cast: updated });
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
                        {newMovie.posterUrl && (
                          <div className="relative w-28 h-40 mx-auto rounded-xl overflow-hidden border border-white/10 shadow-lg">
                            <img src={newMovie.posterUrl} alt="Poster" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex gap-2 items-center">
                          <input
                            type="text"
                            required
                            value={newMovie.posterUrl}
                            onChange={(e) => setNewMovie({ ...newMovie, posterUrl: e.target.value })}
                            placeholder="https://... or upload"
                            className="flex-1 bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                          />
                          <label className="flex items-center gap-1.5 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-3 py-2.5 rounded-xl cursor-pointer transition-all shadow">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, 'posterUrl', setNewMovie)}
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
                        {newMovie.backdropUrl && (
                          <div className="relative w-full h-24 rounded-xl overflow-hidden border border-white/10 shadow">
                            <img src={newMovie.backdropUrl} alt="Backdrop" className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex gap-2 items-center">
                          <input
                            type="text"
                            required
                            value={newMovie.backdropUrl}
                            onChange={(e) => setNewMovie({ ...newMovie, backdropUrl: e.target.value })}
                            placeholder="https://... or upload"
                            className="flex-1 bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                          />
                          <label className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-3 py-2.5 rounded-xl cursor-pointer transition-all border border-white/20">
                            <Upload className="w-3.5 h-3.5" />
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileUpload(e, 'backdropUrl', setNewMovie)}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Meta Fields */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-300 mb-1">Release Year</label>
                        <input
                          type="number"
                          value={newMovie.releaseYear || 2024}
                          onChange={(e) => setNewMovie({ ...newMovie, releaseYear: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Duration (Mins)</label>
                        <input
                          type="number"
                          value={newMovie.duration || 120}
                          onChange={(e) => setNewMovie({ ...newMovie, duration: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Rating</label>
                        <input
                          type="number"
                          step="0.1"
                          value={newMovie.rating || 8.0}
                          onChange={(e) => setNewMovie({ ...newMovie, rating: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Quality</label>
                        <select
                          value={newMovie.quality || '4K UHD'}
                          onChange={(e) => setNewMovie({ ...newMovie, quality: e.target.value })}
                          className="w-full bg-cine-dark border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        >
                          <option value="4K UHD">4K UHD</option>
                          <option value="1080p FHD">1080p FHD</option>
                          <option value="720p HD">720p HD</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Fake Views</label>
                        <input
                          type="number"
                          value={newMovie.views || 0}
                          onChange={(e) => setNewMovie({ ...newMovie, views: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-300 mb-1">Fake Likes</label>
                        <input
                          type="number"
                          value={newMovie.likes || 0}
                          onChange={(e) => setNewMovie({ ...newMovie, likes: Number(e.target.value) })}
                          className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Director</label>
                      <input
                        type="text"
                        value={newMovie.director || ''}
                        onChange={(e) => setNewMovie({ ...newMovie, director: e.target.value })}
                        placeholder="e.g. Christopher Nolan"
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                      />
                    </div>

                    <div>
                      <label className="block text-slate-300 mb-1">Trailer URL (YouTube)</label>
                      <input
                        type="url"
                        value={newMovie.trailerUrl || ''}
                        onChange={(e) => setNewMovie({ ...newMovie, trailerUrl: e.target.value })}
                        placeholder="https://youtube.com/watch?v=..."
                        className="w-full bg-white/5 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cine-red"
                      />
                    </div>

                    <div className="space-y-2 pt-2 border-t border-cine-border">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMovie.isFeatured}
                          onChange={(e) => setNewMovie({ ...newMovie, isFeatured: e.target.checked })}
                          className="rounded accent-cine-red"
                        />
                        <span>Feature in Hero Banner</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMovie.isTrending}
                          onChange={(e) => setNewMovie({ ...newMovie, isTrending: e.target.checked })}
                          className="rounded accent-cine-red"
                        />
                        <span>Mark as Trending</span>
                      </label>
                    </div>

                    <div className="pt-3 border-t border-cine-border">
                      <button
                        type="submit"
                        className="w-full bg-cine-red hover:bg-red-700 text-white font-bold py-3 rounded-xl glow-sapphire text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg"
                      >
                        <Save className="w-4 h-4" /> {editingMovie ? 'Save Changes' : 'Publish Movie'}
                      </button>
                    </div>
                  </div>
                </div>
              </form>

              {/* Smart Actor Search & Picker Modal */}
              <ActorSelectModal
                isOpen={isActorModalOpen}
                onClose={() => setIsActorModalOpen(false)}
                onSelectActor={(actor) => {
                  const existing = newMovie.cast || [];
                  // Replace or add
                  const idx = existing.findIndex((c) => (c.name || '').toLowerCase() === actor.name.toLowerCase());
                  if (idx >= 0) {
                    const updated = [...existing];
                    updated[idx] = actor;
                    setNewMovie({ ...newMovie, cast: updated });
                  } else {
                    setNewMovie({ ...newMovie, cast: [...existing, actor] });
                  }
                }}
              />
            </div>
  );
}
