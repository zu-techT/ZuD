import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { toast } from 'react-hot-toast';
import { 
  Trash2, Edit, Video, Plus, Search, Filter, RotateCcw, 
  Smartphone, ListVideo, Pencil, ChevronLeft, ChevronRight, X, Upload,
  ChevronUp, ChevronDown, Save
} from 'lucide-react';

export default function ShortDramasTab() {
  const [dramas, setDramas] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPremium, setFilterPremium] = useState('all');
  
  // Form States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentDrama, setCurrentDrama] = useState(null);
  const [formData, setFormData] = useState({ title: '', description: '', posterUrl: '', backdropUrl: '', isPremium: false });
  
  // Episode Management States
  const [managingEpisodesId, setManagingEpisodesId] = useState(null);
  const [editingEpisodeId, setEditingEpisodeId] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [episodeForm, setEpisodeForm] = useState({ title: '', episodeNumber: 1, videoUrl: '', duration: 10, isFree: true });
  const [orderChanged, setOrderChanged] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);

  useEffect(() => {
    loadDramas();
  }, []);

  const handleImageUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    const toastId = toast.loading('Uploading image...');
    try {
      const token = localStorage.getItem('dramora_token');
      const res = await fetch('/api/v1/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formDataUpload
      });
      const data = await res.json();
      if (data.success) {
        setFormData(prev => ({ ...prev, [field]: data.url }));
        toast.success('Upload complete', { id: toastId });
      } else {
        throw new Error(data.message || 'Upload failed');
      }
    } catch (err) {
      toast.error(err.message, { id: toastId });
    }
  };

  const handleVideoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    const toastId = toast.loading('Uploading video (this may take a while)...');
    try {
      const token = localStorage.getItem('dramora_token');
      const res = await fetch('/api/v1/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formDataUpload
      });
      const data = await res.json();
      if (data.success) {
        setEpisodeForm(prev => ({ ...prev, videoUrl: data.url }));
        toast.success('Video upload complete', { id: toastId });
      } else {
        throw new Error(data.message || 'Upload failed');
      }
    } catch (err) {
      toast.error(err.message, { id: toastId });
    }
  };

  const loadDramas = async () => {
    try {
      const res = await api.getShortDramas();
      setDramas(res.data || res || []);
    } catch (err) {
      toast.error('Failed to load short dramas');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await api.updateShortDrama(currentDrama._id, formData);
        toast.success('Short drama updated!');
      } else {
        await api.createShortDrama(formData);
        toast.success('Short drama created!');
      }
      setIsFormOpen(false);
      setIsEditing(false);
      setCurrentDrama(null);
      setFormData({ title: '', description: '', posterUrl: '', backdropUrl: '', isPremium: false });
      loadDramas();
    } catch (err) {
      toast.error('Error saving short drama');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this short drama?')) return;
    try {
      await api.deleteShortDrama(id);
      toast.success('Short drama deleted');
      loadDramas();
    } catch (err) {
      toast.error('Error deleting short drama');
    }
  };

  const openEpisodes = (drama) => {
    setManagingEpisodesId(drama._id);
    const sorted = [...(drama.episodes || [])].sort((a, b) => a.episodeNumber - b.episodeNumber);
    setEpisodes(sorted);
    setOrderChanged(false);
    setEditingEpisodeId(null);
    setEpisodeForm({ title: '', episodeNumber: (sorted.length || 0) + 1, videoUrl: '', duration: 10, isFree: true });
  };

  const handleAddOrUpdateEpisode = async (e) => {
    e.preventDefault();
    try {
      if (editingEpisodeId) {
        const res = await api.updateShortDramaEpisode(managingEpisodesId, editingEpisodeId, episodeForm);
        toast.success('Episode updated!');
        setEpisodes(res.data?.episodes || []);
        setEditingEpisodeId(null);
      } else {
        const res = await api.addShortDramaEpisode(managingEpisodesId, episodeForm);
        toast.success('Episode added!');
        setEpisodes(res.data?.episodes || []);
      }
      setEpisodeForm({
        title: '',
        episodeNumber: (episodes.length || 0) + 1,
        videoUrl: '',
        duration: 10,
        isFree: true
      });
      loadDramas();
    } catch (err) {
      toast.error(editingEpisodeId ? 'Error updating episode' : 'Error adding episode');
    }
  };

  const handleDeleteEpisode = async (episodeId) => {
    if (!window.confirm('Delete this episode?')) return;
    try {
      const res = await api.deleteShortDramaEpisode(managingEpisodesId, episodeId);
      toast.success('Episode deleted');
      setEpisodes(res.data?.episodes || []);
      loadDramas();
    } catch (err) {
      toast.error('Error deleting episode');
    }
  };

  const moveEpisode = (index, direction) => {
    const newEpisodes = [...episodes];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newEpisodes.length) return;
    const temp = newEpisodes[index];
    newEpisodes[index] = newEpisodes[targetIndex];
    newEpisodes[targetIndex] = temp;
    
    // Recalculate episodeNumber sequentially
    const updated = newEpisodes.map((ep, idx) => ({ ...ep, episodeNumber: idx + 1 }));
    setEpisodes(updated);
    setOrderChanged(true);
  };

  const handleSaveOrder = async () => {
    if (!managingEpisodesId || episodes.length === 0) return;
    setIsSavingOrder(true);
    const toastId = toast.loading('Saving new episode order...');
    try {
      const episodeIds = episodes.map(ep => ep._id);
      const res = await api.reorderShortDramaEpisodes(managingEpisodesId, episodeIds);
      if (res.data?.episodes) {
        setEpisodes(res.data.episodes);
      }
      setOrderChanged(false);
      toast.success('Episode order saved successfully!', { id: toastId });
      loadDramas();
    } catch (err) {
      toast.error('Failed to save order: ' + (err.message || 'Error'), { id: toastId });
    } finally {
      setIsSavingOrder(false);
    }
  };

  // Filtering Logic
  const filteredDramas = dramas.filter(drama => {
    const matchSearch = drama.title?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchPremium = filterPremium === 'all' 
      ? true 
      : filterPremium === 'premium' ? drama.isPremium : !drama.isPremium;
    return matchSearch && matchPremium;
  });

  const resetFilters = () => {
    setSearchQuery('');
    setFilterPremium('all');
  };

  const hasActiveFilters = Boolean(searchQuery || filterPremium !== 'all');

  if (loading) return (
    <div className="flex justify-center items-center h-64 text-cine-red">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-cine-red"></div>
    </div>
  );

  // Manage Episodes View
  if (managingEpisodesId) {
    const drama = dramas.find(d => d._id === managingEpisodesId);
    return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-4 bg-cine-surface border border-cine-border p-4 rounded-xl">
          <div className="flex items-center gap-4">
            {drama?.posterUrl && (
              <img src={drama.posterUrl} alt="Poster" className="w-12 h-16 object-cover rounded shadow" />
            )}
            <div>
              <h2 className="text-lg font-black text-white">{drama?.title} - Episodes</h2>
              <p className="text-xs text-cine-muted font-medium">{episodes.length} Episodes Uploaded</p>
            </div>
          </div>
          <button 
            onClick={() => setManagingEpisodesId(null)} 
            className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 text-white font-bold rounded-lg transition-colors cursor-pointer text-xs"
          >
            <ChevronLeft className="w-4 h-4" /> Back to Catalog
          </button>
        </div>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Add Episode Form */}
          <div className="lg:col-span-1">
            <div className="bg-cine-surface border border-cine-border rounded-xl p-5 shadow-lg sticky top-6">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center justify-between">
                <span className="flex items-center gap-2">
                  {editingEpisodeId ? <Pencil className="w-4 h-4 text-blue-400" /> : <Plus className="w-4 h-4 text-cine-red" />}
                  {editingEpisodeId ? 'Edit Episode' : 'Add New Episode'}
                </span>
                {editingEpisodeId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEpisodeId(null);
                      setEpisodeForm({ title: '', episodeNumber: (episodes.length || 0) + 1, videoUrl: '', duration: 10, isFree: true });
                    }}
                    className="text-[10px] text-cine-muted hover:text-white underline cursor-pointer"
                  >
                    Cancel Edit
                  </button>
                )}
              </h3>
              <form onSubmit={handleAddOrUpdateEpisode} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-cine-muted uppercase mb-1">Episode Number</label>
                  <input type="number" className="w-full bg-black/40 border border-cine-border rounded-lg px-3 py-2 text-sm text-white focus:border-cine-red outline-none" value={episodeForm.episodeNumber} onChange={e => setEpisodeForm({...episodeForm, episodeNumber: Number(e.target.value)})} required />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-cine-muted uppercase mb-1">Title</label>
                  <input type="text" className="w-full bg-black/40 border border-cine-border rounded-lg px-3 py-2 text-sm text-white focus:border-cine-red outline-none" value={episodeForm.title} onChange={e => setEpisodeForm({...episodeForm, title: e.target.value})} required />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-cine-muted uppercase mb-1">Video URL (MP4 / M3U8)</label>
                  <div className="flex gap-2">
                    <input type="text" className="flex-1 bg-black/40 border border-cine-border rounded-lg px-3 py-2 text-sm text-white focus:border-cine-red outline-none" value={episodeForm.videoUrl} onChange={e => setEpisodeForm({...episodeForm, videoUrl: e.target.value})} required />
                    <label className="flex items-center justify-center bg-white/10 hover:bg-white/20 text-white px-3 py-2 rounded-lg cursor-pointer transition-all border border-white/20" title="Upload Video">
                      <Upload className="w-4 h-4" />
                      <input type="file" accept="video/mp4,video/x-m4v,video/*" className="hidden" onChange={handleVideoUpload} />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-cine-muted uppercase mb-1">Duration (Min)</label>
                  <input type="number" className="w-full bg-black/40 border border-cine-border rounded-lg px-3 py-2 text-sm text-white focus:border-cine-red outline-none" value={episodeForm.duration} onChange={e => setEpisodeForm({...episodeForm, duration: Number(e.target.value)})} required />
                </div>
                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <div className="relative flex items-center">
                      <input type="checkbox" checked={episodeForm.isFree} onChange={e => setEpisodeForm({...episodeForm, isFree: e.target.checked})} className="sr-only peer" />
                      <div className="w-10 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cine-red"></div>
                    </div>
                    <span className="text-xs font-bold text-white uppercase group-hover:text-cine-red transition-colors">Is Free to Watch?</span>
                  </label>
                </div>
                <button type="submit" className={`w-full font-bold text-xs px-4 py-2.5 rounded-lg transition-all cursor-pointer mt-2 shadow-lg ${editingEpisodeId ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-cine-red hover:bg-red-700 text-white'}`}>
                  {editingEpisodeId ? 'Update Episode' : 'Submit Episode'}
                </button>
              </form>
            </div>
          </div>

          {/* Episode List */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ListVideo className="w-4 h-4 text-cyan-400" />
                Episodes List ({episodes.length})
              </h3>
              {orderChanged && (
                <button
                  type="button"
                  onClick={handleSaveOrder}
                  disabled={isSavingOrder}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg animate-pulse cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingOrder ? 'Saving...' : 'Save Episode Order'}
                </button>
              )}
            </div>
            {episodes.map((ep, idx) => (
              <div key={ep._id || Math.random()} className="flex justify-between items-center bg-cine-surface border border-cine-border/50 hover:bg-white/5 p-4 rounded-xl text-white transition-colors">
                <div className="flex items-center gap-4">
                  {/* Reorder Up / Down */}
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveEpisode(idx, -1)}
                      className={`p-1 rounded transition-colors ${
                        idx === 0 
                          ? 'text-white/20 cursor-not-allowed' 
                          : 'text-cine-muted hover:text-white hover:bg-white/10 cursor-pointer'
                      }`}
                      title="Move Up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === episodes.length - 1}
                      onClick={() => moveEpisode(idx, 1)}
                      className={`p-1 rounded transition-colors ${
                        idx === episodes.length - 1 
                          ? 'text-white/20 cursor-not-allowed' 
                          : 'text-cine-muted hover:text-white hover:bg-white/10 cursor-pointer'
                      }`}
                      title="Move Down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="bg-white/5 w-10 h-10 flex items-center justify-center rounded-lg font-black text-cine-red">
                    {ep.episodeNumber}
                  </div>
                  <div>
                    <div className="font-bold text-sm">{ep.title}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-cine-muted font-medium">{ep.duration} mins</span>
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border uppercase tracking-wider ${
                        ep.isFree ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                      }`}>
                        {ep.isFree ? 'Free' : 'Premium'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button 
                    type="button"
                    onClick={() => {
                      setEditingEpisodeId(ep._id);
                      setEpisodeForm({
                        title: ep.title,
                        episodeNumber: ep.episodeNumber,
                        videoUrl: ep.videoUrl,
                        duration: ep.duration,
                        isFree: ep.isFree
                      });
                    }}
                    className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                    title="Edit Episode"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleDeleteEpisode(ep._id)} 
                    className="p-2 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                    title="Delete Episode"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {episodes.length === 0 && (
              <div className="text-center p-8 bg-cine-surface border border-cine-border rounded-xl">
                <Video className="w-8 h-8 opacity-30 text-white mx-auto mb-2" />
                <p className="text-cine-muted font-medium text-sm">No episodes uploaded yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Create/Edit Form View
  if (isFormOpen) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-cine-border">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="flex items-center gap-2 text-xs font-bold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 px-4 py-2.5 rounded-xl transition-all cursor-pointer border border-cine-border shadow-sm"
            >
              <ChevronLeft className="w-4 h-4 text-emerald-400" /> Back to Short Dramas
            </button>
            <div>
              <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
                <Pencil className="w-5 h-5 text-cine-red" />
                {isEditing ? 'Edit Short Drama' : 'Create Short Drama'}
              </h1>
              <p className="text-xs text-cine-muted mt-0.5">
                {isEditing ? 'Update drama details and access settings' : 'Add a new short drama to your catalog'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              type="button"
              onClick={() => setIsFormOpen(false)} 
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-white/5 hover:bg-white/10 transition-colors border border-transparent cursor-pointer"
            >
              Cancel
            </button>
            <button 
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-cine-red hover:bg-red-700 transition-colors glow-sapphire shadow-lg cursor-pointer"
            >
              <Video className="w-4 h-4" />
              {isEditing ? 'Save Changes' : 'Create Drama'}
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="bg-cine-surface border border-cine-border p-6 rounded-2xl space-y-6 shadow-lg">
            {/* Title */}
            <div>
              <label className="block text-slate-300 mb-1 font-bold text-xs uppercase tracking-wider">Title</label>
              <input 
                type="text" 
                placeholder="e.g. The CEO's Secret Wife" 
                className="w-full bg-white/5 border border-cine-border rounded-xl px-4 py-3 text-sm text-white focus:border-cine-red outline-none transition-colors" 
                value={formData.title} 
                onChange={e => setFormData({...formData, title: e.target.value})} 
                required 
              />
            </div>
            
            {/* Description */}
            <div>
              <label className="block text-slate-300 mb-1 font-bold text-xs uppercase tracking-wider">Description</label>
              <textarea 
                placeholder="Plot summary..." 
                rows={4} 
                className="w-full bg-white/5 border border-cine-border rounded-xl px-4 py-3 text-sm text-white focus:border-cine-red outline-none transition-colors" 
                value={formData.description} 
                onChange={e => setFormData({...formData, description: e.target.value})} 
              />
            </div>
            
            {/* Images Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Poster Image */}
              <div>
                <label className="block text-slate-300 mb-1 font-bold text-xs uppercase tracking-wider">Poster URL (Vertical 9:16)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    className="flex-1 bg-white/5 border border-cine-border rounded-xl px-4 py-2.5 text-sm text-white focus:border-cine-red outline-none transition-colors" 
                    value={formData.posterUrl} 
                    onChange={e => setFormData({...formData, posterUrl: e.target.value})} 
                    placeholder="https://... or upload"
                    required 
                  />
                  <label className="flex items-center justify-center bg-cine-red hover:bg-red-700 text-white px-4 py-2.5 rounded-xl cursor-pointer transition-all shadow-lg">
                    <Upload className="w-4 h-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'posterUrl')} />
                  </label>
                </div>
              </div>
              {/* Backdrop Image */}
              <div>
                <label className="block text-slate-300 mb-1 font-bold text-xs uppercase tracking-wider">Backdrop URL</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    className="flex-1 bg-white/5 border border-cine-border rounded-xl px-4 py-2.5 text-sm text-white focus:border-cine-red outline-none transition-colors" 
                    value={formData.backdropUrl} 
                    onChange={e => setFormData({...formData, backdropUrl: e.target.value})} 
                    placeholder="https://... or upload"
                  />
                  <label className="flex items-center justify-center bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl cursor-pointer transition-all border border-white/20">
                    <Upload className="w-4 h-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'backdropUrl')} />
                  </label>
                </div>
              </div>
            </div>

            {/* Premium Toggle */}
            <div 
              className="p-5 bg-white/5 rounded-xl border border-white/10 flex items-center justify-between cursor-pointer group hover:bg-white/10 transition-colors" 
              onClick={() => setFormData({...formData, isPremium: !formData.isPremium})}
            >
              <div>
                <h4 className="text-white font-bold text-sm group-hover:text-amber-400 transition-colors">Premium Only Series</h4>
                <p className="text-xs text-cine-muted mt-1">If active, only VIP users can access non-free episodes.</p>
              </div>
              <div className="relative flex items-center">
                <div className={`w-12 h-6 rounded-full transition-colors ${formData.isPremium ? 'bg-amber-500' : 'bg-slate-600'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${formData.isPremium ? 'translate-x-6' : 'translate-x-0'}`} />
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // Catalog Table View (Matches TV Shows style)
  return (
    <div className="space-y-4">
      {/* Top action bar */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white/5 border border-cine-border px-3 py-1.5 rounded-xl">
            <Smartphone className="w-4 h-4 text-cine-red" />
            <span className="text-xs font-bold uppercase tracking-wider text-white">
              {dramas.length} Short Dramas
            </span>
          </div>
        </div>

        <button
          onClick={() => {
            setIsEditing(false);
            setFormData({ title: '', description: '', posterUrl: '', backdropUrl: '', isPremium: false });
            setIsFormOpen(true);
          }}
          className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl glow-sapphire transition-all cursor-pointer shadow-lg"
        >
          <Plus className="w-4 h-4" /> + Add Short Drama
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
              onClick={resetFilters}
              className="flex items-center gap-1.5 text-xs text-cine-muted hover:text-cine-red transition-colors cursor-pointer bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded-lg"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative sm:col-span-2 lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-cine-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by series title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-black/40 border border-cine-border rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder-cine-muted outline-none focus:border-cine-red transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-cine-muted hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Access Filter */}
          <div className="relative">
            <select
              value={filterPremium}
              onChange={(e) => setFilterPremium(e.target.value)}
              className="w-full appearance-none bg-black/40 border border-cine-border rounded-xl px-4 py-2 text-xs text-white outline-none focus:border-cine-red transition-colors cursor-pointer"
            >
              <option value="all">All Access Types</option>
              <option value="free">Free Access</option>
              <option value="premium">Premium Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Series Table */}
      <div className="bg-cine-surface border border-cine-border rounded-2xl overflow-x-auto shadow-xl">
        <table className="w-full text-left text-xs md:text-sm">
          <thead className="bg-white/5 text-cine-muted uppercase text-[11px] font-bold border-b border-cine-border">
            <tr>
              <th className="p-4">Poster</th>
              <th className="p-4">Title</th>
              <th className="p-4">Episodes</th>
              <th className="p-4">Access</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cine-border/50 font-medium">
            {filteredDramas.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-12 text-center text-cine-muted">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Smartphone className="w-8 h-8 opacity-40" />
                    <p className="font-semibold text-white">No Short Dramas found</p>
                    <p className="text-xs">No catalog entries match your active filter criteria.</p>
                    {hasActiveFilters && (
                      <button
                        onClick={resetFilters}
                        className="mt-2 text-xs bg-cine-red hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ) : (
              filteredDramas.map((drama) => (
                <tr key={drama._id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4">
                    <img
                      src={drama.posterUrl || 'https://via.placeholder.com/150x220?text=No+Poster'}
                      alt={drama.title}
                      className="w-10 h-14 object-cover rounded-md shadow"
                    />
                  </td>
                  <td className="p-4 font-bold text-white">
                    <div className="flex flex-col">
                      <span className="hover:text-cine-red transition-colors cursor-pointer" onClick={() => {
                        setIsEditing(true);
                        setCurrentDrama(drama);
                        setFormData({ title: drama.title, description: drama.description, posterUrl: drama.posterUrl, backdropUrl: drama.backdropUrl, isPremium: drama.isPremium || false });
                        setIsFormOpen(true);
                      }}>
                        {drama.title}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-cine-muted">{drama.episodes?.length || 0} Ep(s)</td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                      drama.isPremium
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    }`}>
                      {drama.isPremium ? 'Premium' : 'Free'}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-2">
                    <button
                      onClick={() => openEpisodes(drama)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-all text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 shadow"
                      title="Manage Episodes"
                    >
                      <ListVideo className="w-3.5 h-3.5" /> Episodes
                    </button>
                    <button
                      onClick={() => {
                        setIsEditing(true);
                        setCurrentDrama(drama);
                        setFormData({ title: drama.title, description: drama.description, posterUrl: drama.posterUrl, backdropUrl: drama.backdropUrl, isPremium: drama.isPremium || false });
                        setIsFormOpen(true);
                      }}
                      className="p-2 rounded-lg bg-blue-500/15 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors cursor-pointer"
                      title="Edit Drama"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(drama._id)}
                      className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                      title="Delete Drama"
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
    </div>
  );
}





