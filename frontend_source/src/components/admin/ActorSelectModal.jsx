import React, { useState, useEffect } from 'react';
import { Search, X, Plus, Upload, User, Check, Film } from 'lucide-react';
import { api } from '../../services/api';
import { toast } from 'react-hot-toast';

export default function ActorSelectModal({ isOpen, onClose, onSelectActor }) {
  const [actors, setActors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedActor, setSelectedActor] = useState(null);
  const [characterName, setCharacterName] = useState('');
  
  // Custom actor state
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCharacter, setCustomCharacter] = useState('');
  const [customProfileUrl, setCustomProfileUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadActors();
      setSelectedActor(null);
      setCharacterName('');
      setIsCustomMode(false);
      setCustomName('');
      setCustomCharacter('');
      setCustomProfileUrl('');
    }
  }, [isOpen]);

  const loadActors = async () => {
    setLoading(true);
    try {
      if (api.getActors) {
        const res = await api.getActors();
        if (res.data) {
          setActors(res.data);
        }
      }
    } catch (err) {
      console.warn('Could not load actors:', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const filteredActors = actors.filter((a) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || (a.character && a.character.toLowerCase().includes(q));
  });

  const displayedActors = filteredActors.slice(0, 20);

  const handleConfirmSelected = () => {
    if (!selectedActor) {
      toast.error('Please select an actor first');
      return;
    }

    onSelectActor({
      name: selectedActor.name,
      character: characterName.trim() || selectedActor.character || 'Starring',
      profileUrl: selectedActor.profileUrl || '',
    });

    toast.success(`Added ${selectedActor.name} to cast!`);
    onClose();
  };

  const handleConfirmCustom = () => {
    if (!customName.trim()) {
      toast.error('Please enter actor name');
      return;
    }

    onSelectActor({
      name: customName.trim(),
      character: customCharacter.trim() || 'Starring',
      profileUrl: customProfileUrl.trim(),
    });

    toast.success(`Added ${customName} to cast!`);
    onClose();
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.uploadFile(fd);
      setCustomProfileUrl(res.url);
      toast.success('Avatar uploaded successfully!');
    } catch (err) {
      toast.error('Upload failed: ' + err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-cine-card border border-cine-border w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-cine-border flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Cast & Actors Selector</h2>
              <p className="text-xs text-cine-muted">Search existing actors from database or register a new cast member</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-cine-muted hover:text-white rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-5 pt-4 pb-2 flex gap-2 border-b border-cine-border bg-black/20">
          <button
            type="button"
            onClick={() => setIsCustomMode(false)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              !isCustomMode
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/20'
                : 'bg-white/5 text-cine-muted hover:text-white'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Select Existing Actor ({actors.length})
          </button>
          <button
            type="button"
            onClick={() => setIsCustomMode(true)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
              isCustomMode
                ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/20'
                : 'bg-white/5 text-cine-muted hover:text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" /> Add New Actor Manually
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {!isCustomMode ? (
            <>
              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-cine-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search actor by name (e.g. Leonardo DiCaprio, Cillian Murphy)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-black/40 border border-cine-border rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500 transition-colors"
                />
              </div>

              {/* Actors Grid */}
              {loading ? (
                <div className="text-center py-12 text-cine-muted text-xs">
                  Loading actors directory...
                </div>
              ) : filteredActors.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <User className="w-10 h-10 text-cine-muted mx-auto opacity-40" />
                  <p className="text-xs text-cine-muted">No actor found matching "{search}".</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomName(search);
                      setIsCustomMode(true);
                    }}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-bold underline cursor-pointer"
                  >
                    Add "{search}" as a new actor?
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-cine-muted px-1">
                    <span>
                      {search ? (
                        <>Results for "{search}" ({displayedActors.length} of {filteredActors.length} shown)</>
                      ) : (
                        <>Showing top {displayedActors.length} actors ({actors.length} total)</>
                      )}
                    </span>
                    {filteredActors.length > 20 && (
                      <span className="text-cyan-400 font-medium">Type name above to search all</span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {displayedActors.map((actor) => {
                      const isSelected = selectedActor?.name === actor.name;
                      return (
                        <div
                          key={actor.id || actor.name}
                          onClick={() => {
                            setSelectedActor(actor);
                            setCharacterName(actor.character || '');
                          }}
                          className={`p-2.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                            isSelected
                              ? 'bg-cyan-500/20 border-cyan-400 shadow-md shadow-cyan-500/10'
                              : 'bg-white/5 border-white/5 hover:border-white/20 hover:bg-white/10'
                          }`}
                        >
                          {actor.profileUrl ? (
                            <img
                              src={actor.profileUrl}
                              alt={actor.name}
                              className="w-10 h-10 rounded-full object-cover border border-white/10 shrink-0"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-600 to-blue-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                              {actor.name.charAt(0)}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white truncate">{actor.name}</p>
                            <p className="text-[10px] text-cine-muted truncate">
                              {actor.appearances?.length ? `${actor.appearances.length} titles` : (actor.character || 'Actor')}
                            </p>
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Actor Role Input */}
              {selectedActor && (
                <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 space-y-2">
                  <span className="text-[11px] font-bold text-cyan-400">Assign Character / Role for {selectedActor.name}</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Character name (e.g. Tony Stark / Iron Man)"
                      value={characterName}
                      onChange={(e) => setCharacterName(e.target.value)}
                      className="flex-1 bg-black/50 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmSelected}
                      className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all shadow cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add to Cast
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              {/* Custom Actor Registration Form */}
              <div>
                <label className="block text-slate-300 text-xs font-bold mb-1">Actor Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Keanu Reeves"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 text-xs font-bold mb-1">Character / Role Name</label>
                <input
                  type="text"
                  placeholder="e.g. Neo / John Wick"
                  value={customCharacter}
                  onChange={(e) => setCustomCharacter(e.target.value)}
                  className="w-full bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 text-xs font-bold mb-1">Profile Photo (Image URL or Upload)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="https://... or upload avatar file"
                    value={customProfileUrl}
                    onChange={(e) => setCustomProfileUrl(e.target.value)}
                    className="flex-1 bg-black/40 border border-cine-border rounded-xl p-2.5 text-xs text-white outline-none focus:border-cyan-500"
                  />
                  <label className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-all border border-white/20">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingAvatar ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                      className="hidden"
                    />
                  </label>
                </div>
                {customProfileUrl && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={customProfileUrl}
                      alt="Preview"
                      className="w-12 h-12 rounded-full object-cover border border-cyan-500/40"
                    />
                    <span className="text-[11px] text-cine-muted font-mono">Avatar ready</span>
                  </div>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleConfirmCustom}
                  className="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs py-3 rounded-xl transition-all shadow cursor-pointer flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add Actor to Cast
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-cine-border flex items-center justify-end gap-2 bg-black/20">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-cine-muted hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
