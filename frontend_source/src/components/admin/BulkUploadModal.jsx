import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, X, Film, CheckCircle2, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { api } from '../../services/api';

export default function BulkUploadModal({ isOpen, onClose, dramaId, nextEpisodeNumber, onSaved }) {
  const [queue, setQueue] = useState([]);
  const [startEpisodeNumber, setStartEpisodeNumber] = useState(nextEpisodeNumber || 1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [globalIsFree, setGlobalIsFree] = useState(false);
  
  const fileInputRef = useRef(null);
  const abortControllersRef = useRef({});

  useEffect(() => {
    if (isOpen) {
      setStartEpisodeNumber(nextEpisodeNumber || 1);
      setQueue([]);
      setIsProcessing(false);
    }
  }, [isOpen, nextEpisodeNumber]);

  if (!isOpen) return null;

  const handleOpenChange = (open) => {
    if (!open && isProcessing) {
      if (!window.confirm('Uploads are still in progress. Are you sure you want to exit? Active uploads will be cancelled.')) {
        return;
      }
      Object.values(abortControllersRef.current).forEach(xhr => xhr.abort());
      abortControllersRef.current = {};
      setIsProcessing(false);
    }
    if (!open) {
      onClose();
    }
  };

  const addFilesToQueue = (files) => {
    const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
    const fileArray = Array.from(files).filter(file => {
      const ext = file.name.split('.').pop()?.toLowerCase();
      return ['mp4', 'mov', 'webm', 'mkv', 'm3u8', 'ts'].includes(ext || '');
    });

    if (fileArray.length === 0) {
      toast.error('Please select valid video files (.mp4, .mov, .webm, .mkv, .m3u8).');
      return;
    }

    fileArray.sort((a, b) => collator.compare(a.name, b.name));

    const currentLastNumber = queue.length > 0
      ? Math.max(...queue.map(q => q.episodeNumber))
      : startEpisodeNumber - 1;

    const newItems = fileArray.map((file, index) => ({
      id: `bulk-${Date.now()}-${index}-${Math.random().toString(36).substring(2, 7)}`,
      file,
      episodeNumber: currentLastNumber + index + 1,
      status: 'pending', // pending, uploading, saving, done, error
      progress: 0,
    }));

    setQueue(prev => [...prev, ...newItems]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFilesToQueue(e.dataTransfer.files);
    }
  };

  const removeItem = (id) => {
    if (isProcessing) return;
    setQueue(prev => prev.filter(item => item.id !== id));
  };

  const renumberQueue = () => {
    setQueue(prev => prev.map((item, idx) => ({
      ...item,
      episodeNumber: parseInt(startEpisodeNumber, 10) + idx,
    })));
  };

  const uploadSingleFile = (item) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      abortControllersRef.current[item.id] = xhr;

      const formData = new FormData();
      formData.append('file', item.file);
      formData.append('folder', 'videos');

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = (event.loaded / event.total) * 100;
          setQueue(prev => prev.map(q => q.id === item.id ? { ...q, progress: percent } : q));
        }
      };

      xhr.onload = () => {
        delete abortControllersRef.current[item.id];
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const res = JSON.parse(xhr.responseText);
            const fileUrl = res.url || res.data?.url;
            if (fileUrl) {
              resolve(fileUrl);
            } else {
              reject(new Error(res.message || 'Server did not return a file URL.'));
            }
          } catch {
            reject(new Error('Invalid response from upload server.'));
          }
        } else {
          try {
            const res = JSON.parse(xhr.responseText);
            reject(new Error(res.message || `Upload failed with status ${xhr.status}`));
          } catch {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => {
        delete abortControllersRef.current[item.id];
        reject(new Error('Network error during file upload.'));
      };

      xhr.onabort = () => {
        delete abortControllersRef.current[item.id];
        reject(new Error('Upload cancelled.'));
      };

      const token = localStorage.getItem('dramora_token');
      xhr.open('POST', '/api/v1/upload', true);
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(formData);
    });
  };

  const startBulkUpload = async () => {
    if (queue.length === 0) return;
    setIsProcessing(true);

    const pendingItems = queue.filter(q => q.status === 'pending' || q.status === 'error');
    if (pendingItems.length === 0) {
      toast('All queued items have already been uploaded.');
      setIsProcessing(false);
      return;
    }

    const CONCURRENCY = 2; // Upload 2 files at a time
    let nextIndex = 0;
    let uploadedCount = 0;

    const worker = async () => {
      while (nextIndex < pendingItems.length) {
        const item = pendingItems[nextIndex++];
        if (!item) break;

        setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'uploading', progress: 0, error: null } : q));

        try {
          // 1. Upload Video
          const url = await uploadSingleFile(item);
          
          setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'saving', progress: 100 } : q));
          
          // 2. Save to Database via API
          await api.addShortDramaEpisode(dramaId, {
            episodeNumber: item.episodeNumber,
            title: `Episode ${item.episodeNumber}`,
            videoUrl: url,
            duration: 5, // Default short drama duration
            isFree: globalIsFree,
          });

          setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'done' } : q));
          uploadedCount++;
        } catch (err) {
          console.error(`Upload failed for ${item.file.name}:`, err);
          setQueue(prev => prev.map(q => q.id === item.id ? { ...q, status: 'error', error: err.message || 'Upload failed' } : q));
        }
      }
    };

    const workers = Array.from({ length: Math.min(CONCURRENCY, pendingItems.length) }).map(() => worker());
    await Promise.all(workers);

    setIsProcessing(false);

    if (uploadedCount > 0) {
      toast.success(`Successfully added ${uploadedCount} new episodes!`);
      onSaved();
    }
  };

  const totalCount = queue.length;
  const doneCount = queue.filter(q => q.status === 'done').length;
  const errorCount = queue.filter(q => q.status === 'error').length;
  const overallProgress = totalCount > 0 ? (doneCount / totalCount) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#111] border border-cine-border w-full max-w-4xl rounded-xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-white/5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <UploadCloud className="w-5 h-5 text-cine-red" />
            Bulk Episodes Video Uploader
          </h2>
          <button onClick={() => handleOpenChange(false)} className="text-cine-muted hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto space-y-6">
          <p className="text-sm text-cine-muted">
            Drop multiple episode videos at once. Files are automatically sorted numerically and indexed sequentially.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div>
              <label className="block text-xs font-bold text-cine-muted uppercase mb-1">Start Episode #</label>
              <input 
                type="number" 
                value={startEpisodeNumber} 
                onChange={(e) => setStartEpisodeNumber(e.target.value)}
                min={1}
                className="w-full bg-black/50 border border-cine-border rounded-lg px-3 py-2 text-sm text-white focus:border-cine-red outline-none"
              />
            </div>
            <div>
               <label className="block text-xs font-bold text-cine-muted uppercase mb-1">Access Type</label>
               <select
                  value={globalIsFree}
                  onChange={(e) => setGlobalIsFree(e.target.value === 'true')}
                  className="w-full bg-black/50 border border-cine-border rounded-lg px-3 py-2 text-sm text-white focus:border-cine-red outline-none"
               >
                  <option value="false">Premium (Locked)</option>
                  <option value="true">Free to Watch</option>
               </select>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={renumberQueue}
                className="flex-1 bg-white/5 hover:bg-white/10 text-white border border-cine-border rounded-lg px-4 py-2 text-sm font-bold transition-colors"
              >
                Re-index
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex-2 bg-cine-surface hover:bg-white/10 border border-cine-border text-white rounded-lg px-4 py-2 text-sm font-bold transition-colors flex items-center justify-center gap-2"
              >
                <Film className="w-4 h-4" /> Browse Videos...
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                multiple 
                accept="video/mp4,video/quicktime,video/webm,video/x-matroska,application/x-mpegURL,video/MP2T"
                className="hidden" 
                onChange={(e) => {
                  if (e.target.files) {
                    addFilesToQueue(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
            </div>
          </div>

          {/* Drag & Drop Zone / Queue */}
          {queue.length === 0 ? (
            <div 
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-12 transition-colors ${
                isDragOver ? 'border-cine-red bg-cine-red/5' : 'border-cine-border bg-black/20 hover:bg-black/40'
              }`}
            >
              <div className="w-16 h-16 rounded-full bg-cine-red/10 flex items-center justify-center mb-4">
                <UploadCloud className="w-8 h-8 text-cine-red" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Drag & Drop Multiple Episodes Here</h3>
              <p className="text-sm text-cine-muted text-center max-w-md mb-4">
                Select 10, 50, or 100 videos at once. Files will be auto-sorted naturally (e.g. 1.mp4, 2.mp4, ..., 10.mp4) without manual naming.
              </p>
              <span className="text-[11px] font-bold tracking-wider text-slate-500 bg-black/50 px-3 py-1 rounded-full border border-white/5">
                Supports MP4, MOV, MKV, WEBM, M3U8, TS
              </span>
            </div>
          ) : (
            <div className="border border-cine-border rounded-xl bg-black/30 overflow-hidden">
               {/* Progress Bar */}
               {isProcessing && (
                  <div className="h-1 bg-cine-border w-full">
                     <div 
                        className="h-full bg-cine-red transition-all duration-300"
                        style={{ width: `${overallProgress}%` }}
                     />
                  </div>
               )}
               <div className="max-h-[400px] overflow-y-auto p-2 space-y-1">
                 {queue.map(item => (
                   <div key={item.id} className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-lg transition-colors group">
                     <div className="flex-shrink-0 w-8 text-center text-xs font-black text-cine-muted">
                        {item.episodeNumber}
                     </div>
                     <div className="flex-1 min-w-0">
                       <p className="text-sm font-medium text-white truncate">{item.file.name}</p>
                       <div className="flex items-center gap-3 mt-1">
                         <span className="text-[10px] text-cine-muted font-mono">
                           {(item.file.size / (1024 * 1024)).toFixed(2)} MB
                         </span>
                         
                         {item.status === 'uploading' && (
                           <div className="flex-1 flex items-center gap-2 max-w-[200px]">
                             <div className="h-1 flex-1 bg-white/10 rounded-full overflow-hidden">
                               <div className="h-full bg-amber-400" style={{ width: `${item.progress}%` }} />
                             </div>
                             <span className="text-[10px] text-amber-400 font-bold">{Math.round(item.progress)}%</span>
                           </div>
                         )}
                       </div>
                     </div>
                     
                     <div className="flex-shrink-0 flex items-center gap-2">
                        {item.status === 'pending' && <span className="text-xs text-cine-muted">Pending</span>}
                        {item.status === 'uploading' && <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />}
                        {item.status === 'saving' && <span className="text-xs text-blue-400 font-medium">Saving...</span>}
                        {item.status === 'done' && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                        {item.status === 'error' && (
                           <div className="flex items-center gap-1 text-red-500 text-xs font-bold" title={item.error}>
                             <AlertCircle className="w-4 h-4" /> Error
                           </div>
                        )}

                        {!isProcessing && item.status !== 'done' && (
                           <button onClick={() => removeItem(item.id)} className="p-1.5 text-cine-muted hover:text-red-500 hover:bg-white/5 rounded transition-colors opacity-0 group-hover:opacity-100">
                             <Trash2 className="w-4 h-4" />
                           </button>
                        )}
                     </div>
                   </div>
                 ))}
               </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/5 bg-black/40 flex items-center justify-between">
          <div className="text-sm text-cine-muted">
            {queue.length > 0 && (
               <span>
                  {doneCount} of {totalCount} uploaded
                  {errorCount > 0 && <span className="text-red-500 ml-2">({errorCount} failed)</span>}
               </span>
            )}
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => handleOpenChange(false)}
              disabled={isProcessing}
              className="px-4 py-2 text-sm font-bold text-white hover:bg-white/5 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={startBulkUpload}
              disabled={queue.length === 0 || isProcessing || doneCount === totalCount}
              className="bg-cine-red hover:bg-red-700 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
              {isProcessing ? 'Uploading...' : 'Start Upload'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
