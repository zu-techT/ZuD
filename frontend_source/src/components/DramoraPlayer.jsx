import React, { useState, useEffect, useRef } from 'react';
import Hls from 'hls.js';
import { Play, Pause, RotateCcw, RotateCw, Volume2, Volume1, VolumeX, Maximize, Minimize, Settings, AlertCircle, RefreshCw, Tv, Check, Film, Server, Subtitles, PictureInPicture2, Activity } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { saveWatchProgress, getWatchProgress } from '../utils/watchProgress';
import { useAuth } from '../context/AuthContext';
import { getInitialSettings } from '../services/api';

export default function DramoraPlayer({
  src,
  servers = [],
  subtitles = [],
  title = 'Now Playing',
  subtitle = '4K Ultra HD',
  poster,
  isLive = false,
  autoPlay = true,
  mediaId,
  mediaType = 'movie',
  initialTime = 0,
  episodeInfo = '',
  onClose,
  className = '',
  activeServerIndex,
  onServerChange,
  introStart = 0,
  introEnd = 0,
  outroStart = 0,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const progressBarRef = useRef(null);
  const hideControlsTimer = useRef(null);
  const hlsRef = useRef(null);
  const savedSeekTimeRef = useRef(0);

  // Normalize Servers list
  const availableServers = servers && servers.length > 0 ? servers : (src ? [{ name: 'Server 1 (Primary)', url: src, quality: '4K UHD' }] : []);

  // Player States
  const [activeServerIdx, setActiveServerIdx] = useState(0);
  const [activeSrc, setActiveSrc] = useState(availableServers[0]?.url || src || '');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSkipIntro, setShowSkipIntro] = useState(false);
  const [showSkipOutro, setShowSkipOutro] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showServerMenu, setShowServerMenu] = useState(false);
  const [showSubtitleMenu, setShowSubtitleMenu] = useState(false);
  const [activeSubtitleLang, setActiveSubtitleLang] = useState('off');
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPosition, setHoverPosition] = useState(0);

  // Video Protection & Dynamic Watermarking
  const authContext = useAuth();
  const user = authContext?.user;
  const appSettings = getInitialSettings() || {};
  const videoProtection = appSettings.videoProtection || { enabled: true, antiDevTools: true, showWatermark: true };
  const [watermarkPos, setWatermarkPos] = useState(0);

  useEffect(() => {
    if (videoProtection?.showWatermark === false) return;
    const interval = setInterval(() => {
      setWatermarkPos((prev) => (prev + 1) % 4);
    }, 20000);
    return () => clearInterval(interval);
  }, [videoProtection?.showWatermark]);

  useEffect(() => {
    if (videoProtection?.antiDevTools === false) return;
    const handleKeyDown = (e) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 'U'))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [videoProtection?.antiDevTools]);

  // Helper to extract YouTube Video ID
  const getYouTubeId = (url) => {
    if (!url || typeof url !== 'string') return null;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
    return match ? match[1] : null;
  };

  const youtubeId = getYouTubeId(activeSrc);
  const isYouTube = Boolean(youtubeId);

  // Helper to extract Embed URL if iframe tag is supplied
  const getEmbedUrl = (str) => {
    if (!str || typeof str !== 'string') return null;
    const trimmed = str.trim();
    if (trimmed.startsWith('<iframe')) {
      const match = trimmed.match(/src=["']([^"']+)["']/i);
      return match ? match[1] : null;
    }
    const srv = availableServers[activeServerIdx];
    if (srv?.type === 'embed' || trimmed.includes('/embed/')) {
      return trimmed;
    }
    return null;
  };

  const embedUrl = getEmbedUrl(activeSrc);
  const isEmbed = Boolean(embedUrl) && !isYouTube;

  // Demo Fallbacks
  const DEMO_HLS = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
  const DEMO_MP4 = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4';

  // Demo Subtitles if none provided
  const availableSubtitles = subtitles && subtitles.length > 0 ? subtitles : [
    { lang: 'English [CC]', code: 'en', url: 'https://bitdash-a.akamaihd.net/content/sintel/subtitles/subtitles_en.vtt' },
    { lang: 'Arabic (العربية)', code: 'ar', url: 'https://raw.githubusercontent.com/brenopolanski/html5-video-webvtt-example/master/subtitles/subtitles-en.vtt' }
  ];

  useEffect(() => {
    if (typeof activeServerIndex === 'number' && activeServerIndex >= 0 && activeServerIndex < availableServers.length) {
      if (activeServerIndex !== activeServerIdx) {
        setActiveServerIdx(activeServerIndex);
        setActiveSrc(availableServers[activeServerIndex]?.url || '');
      }
    }
  }, [activeServerIndex, availableServers]);

  useEffect(() => {
    if (typeof activeServerIndex === 'number') return;
    const targetUrl = servers && servers.length > 0 ? servers[0]?.url : src;
    if (targetUrl && targetUrl !== activeSrc) {
      setActiveSrc(targetUrl);
      setActiveServerIdx(0);
    }
  }, [src, servers, activeSrc, activeServerIndex]);

  const triggerServerFailover = (reason = 'stream_error') => {
    if (availableServers.length > 1 && activeServerIdx < availableServers.length - 1) {
      const currentFailed = availableServers[activeServerIdx]?.name || `Server ${activeServerIdx + 1}`;
      const nextIdx = activeServerIdx + 1;
      const nextTarget = availableServers[nextIdx];
      toast.error(`${currentFailed} unreachable. Auto-switching to ${nextTarget.name}...`, { duration: 4000 });
      if (videoRef.current && videoRef.current.currentTime > 0) {
        savedSeekTimeRef.current = videoRef.current.currentTime;
      }
      setActiveServerIdx(nextIdx);
      setActiveSrc(nextTarget.url);
      setHasError(false);
      setIsLoading(true);
      return true;
    }
    return false;
  };

  // Initialize Video & HLS.js
  useEffect(() => {
    if (isYouTube) {
      setIsLoading(false);
      setHasError(false);
      return;
    }

    const video = videoRef.current;
    if (!video || !activeSrc) return;

    setIsLoading(true);
    setHasError(false);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHlsStream = activeSrc.includes('.m3u8') || activeSrc.includes('m3u8') || isLive;

    if (isHlsStream && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
      });

      hlsRef.current = hls;
      hls.loadSource(activeSrc);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
        if (savedSeekTimeRef.current > 0) {
          video.currentTime = savedSeekTimeRef.current;
          savedSeekTimeRef.current = 0;
        }
        if (autoPlay) {
          video.play().catch(() => setIsPlaying(false));
        }
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              const didFailover = triggerServerFailover('hls_fatal');
              if (!didFailover) {
                setHasError(true);
                setErrorMessage('Failed to decode video stream.');
              }
              break;
          }
        }
      });
    } else if (isHlsStream && video.canPlayType('application/vnd.apple.mpegurl')) {
      // Safari Native HLS
      video.src = activeSrc;
      video.load();
      if (savedSeekTimeRef.current > 0) {
        video.currentTime = savedSeekTimeRef.current;
        savedSeekTimeRef.current = 0;
      }
      if (autoPlay) {
        video.play().catch(() => setIsPlaying(false));
      }
    } else {
      // Standard MP4 / WebM / Direct video stream
      video.src = activeSrc;
      video.load();
      if (savedSeekTimeRef.current > 0) {
        video.currentTime = savedSeekTimeRef.current;
        savedSeekTimeRef.current = 0;
      }
      if (autoPlay) {
        video.play().catch(() => setIsPlaying(false));
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [activeSrc]);

  // Set initial resume time if available
  useEffect(() => {
    const resumeAt = initialTime > 0 ? initialTime : (mediaId ? getWatchProgress(mediaId) : 0);
    if (resumeAt > 0) {
      savedSeekTimeRef.current = resumeAt;
    }
  }, [mediaId, initialTime]);

  const saveCurrentProgress = () => {
    if (!mediaId || isLive || !videoRef.current) return;
    const v = videoRef.current;
    if (v.duration && v.duration > 0 && v.currentTime > 5) {
      saveWatchProgress({
        id: mediaId,
        title,
        posterUrl: poster,
        backdropUrl: poster,
        type: mediaType,
        currentTime: v.currentTime,
        duration: v.duration,
        videoUrl: activeSrc,
        episodeInfo,
      });
    }
  };

  useEffect(() => {
    return () => {
      saveCurrentProgress();
    };
  }, [mediaId]);

  const togglePiP = async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (videoRef.current && document.pictureInPictureEnabled) {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (err) {
      console.warn('PiP error:', err);
    }
  };

  // Video Events
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);
    if (!isLive && video.duration && !isNaN(video.duration)) {
      setDuration(video.duration);
    }
    if (video.buffered.length > 0) {
      setBuffered(video.buffered.end(video.buffered.length - 1));
    }

    if (introEnd > introStart) {
      setShowSkipIntro(video.currentTime >= introStart && video.currentTime < introEnd);
    }
    if (outroStart > 0) {
      setShowSkipOutro(video.currentTime >= outroStart && video.currentTime < video.duration - 10);
    }

    if (mediaId && !isLive && video.duration && Math.floor(video.currentTime) % 5 === 0) {
      saveCurrentProgress();
    }
  };

  const handleWaiting = () => setIsLoading(true);
  const handleCanPlay = () => {
    setIsLoading(false);
    if (savedSeekTimeRef.current > 0 && videoRef.current) {
      videoRef.current.currentTime = savedSeekTimeRef.current;
      savedSeekTimeRef.current = 0;
    }
  };
  const handlePlaying = () => {
    setIsLoading(false);
    setIsPlaying(true);
  };
  const handlePause = () => {
    setIsPlaying(false);
    saveCurrentProgress();
  };

  const handleError = () => {
    setIsLoading(false);
    const didFailover = triggerServerFailover('error');
    if (!didFailover) {
      setHasError(true);
      setErrorMessage('Media stream could not be loaded. Please switch to another server or backup CDN.');
    }
  };

  // Switch Stream Server
  const handleSwitchServer = (idx) => {
    const target = availableServers[idx];
    if (!target) return;
    if (videoRef.current) {
      savedSeekTimeRef.current = videoRef.current.currentTime;
    }
    setActiveServerIdx(idx);
    setActiveSrc(target.url);
    if (onServerChange) {
      onServerChange(idx);
    }
    setShowServerMenu(false);
    toast.success(`Switched to ${target.name}`);
  };

  // Toggle Subtitle Language
  const handleSelectSubtitle = (langCode) => {
    setActiveSubtitleLang(langCode);
    const video = videoRef.current;
    if (!video || !video.textTracks) return;

    for (let i = 0; i < video.textTracks.length; i++) {
      const track = video.textTracks[i];
      if (langCode === 'off') {
        track.mode = 'disabled';
      } else if (track.language === langCode || track.label === langCode) {
        track.mode = 'showing';
      } else {
        track.mode = 'disabled';
      }
    }
    setShowSubtitleMenu(false);
    toast.success(langCode === 'off' ? 'Subtitles: Off' : `Subtitles: ${langCode.toUpperCase()}`);
  };

  // User Actions
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  };

  const skipSeconds = (seconds) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(Math.max(video.currentTime + seconds, 0), duration || 99999);
    resetControlTimeout();
  };

  const handleVolumeChange = (e) => {
    const newVol = parseFloat(e.target.value);
    const video = videoRef.current;
    if (!video) return;
    video.volume = newVol;
    setVolume(newVol);
    setIsMuted(newVol === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isMuted) {
      video.muted = false;
      setIsMuted(false);
      video.volume = volume || 1;
    } else {
      video.muted = true;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().then(() => setIsFullscreen(true)).catch((err) => console.error(err));
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch((err) => console.error(err));
    }
  };

  const changePlaybackRate = (rate) => {
    const video = videoRef.current;
    if (video) {
      video.playbackRate = rate;
      setPlaybackRate(rate);
      setShowSpeedMenu(false);
    }
  };

  // Progress Bar
  const handleProgressClick = (e) => {
    if (isLive || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const newTime = pos * duration;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleProgressMouseMove = (e) => {
    if (isLive || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPosition(pos * 100);
    setHoverTime(pos * duration);
  };

  const handleProgressMouseLeave = () => {
    setHoverTime(null);
  };

  // Hide Controls Timer
  const resetControlTimeout = () => {
    setShowControls(true);
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    if (isPlaying) {
      hideControlsTimer.current = setTimeout(() => {
        setShowControls(false);
        setShowSpeedMenu(false);
        setShowServerMenu(false);
        setShowSubtitleMenu(false);
      }, 2500);
    }
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          skipSeconds(-10);
          break;
        case 'ArrowRight':
          e.preventDefault();
          skipSeconds(10);
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (videoRef.current) {
            const nv = Math.min(1, volume + 0.1);
            videoRef.current.volume = nv;
            setVolume(nv);
            setIsMuted(false);
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (videoRef.current) {
            const nv = Math.max(0, volume - 0.1);
            videoRef.current.volume = nv;
            setVolume(nv);
            if (nv === 0) setIsMuted(true);
          }
          break;
        case 'f':
        case 'F':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'm':
        case 'M':
          e.preventDefault();
          toggleMute();
          break;
        case 'c':
        case 'C':
          e.preventDefault();
          setShowSubtitleMenu((prev) => !prev);
          break;
        default:
          break;
      }
      resetControlTimeout();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, volume, isMuted, duration]);

  const formatTime = (secs) => {
    if (!secs || isNaN(secs)) return '00:00';
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = Math.floor(secs % 60);
    if (h > 0) {
      return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
    }
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPercent = duration > 0 ? (buffered / duration) * 100 : 0;

  if (isYouTube) {
    return (
      <div
        ref={containerRef}
        className={`relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-cine-border ${className}`}
      >
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title || 'Official Trailer'}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />

        {availableServers.length > 1 && (
          <div className="absolute top-3 left-3 right-16 z-50 flex items-center gap-2 bg-black/90 backdrop-blur-md px-3 py-2 rounded-xl border border-white/20 shadow-2xl pointer-events-auto overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-1.5 text-cine-red flex-shrink-0">
              <Server className="w-4 h-4" />
              <span className="text-[11px] font-black uppercase text-white tracking-wider">Servers:</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {availableServers.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSwitchServer(idx);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                    activeServerIdx === idx
                      ? 'bg-cine-red text-white shadow-lg glow-sapphire scale-105'
                      : 'bg-white/10 hover:bg-white/20 text-zinc-200'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${activeServerIdx === idx ? 'bg-white' : 'bg-emerald-400'}`} />
                  <span>{s.name || `Server ${idx + 1}`}</span>
                  <span className="text-[9px] opacity-75">({s.quality || 'HD'})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-50 w-9 h-9 rounded-full bg-black/80 hover:bg-cine-red text-white flex items-center justify-center border border-white/20 shadow-xl transition-all cursor-pointer backdrop-blur-md"
            title="Close Trailer"
          >
            ✕
          </button>
        )}
      </div>
    );
  }

  if (isEmbed) {
    return (
      <div
        ref={containerRef}
        className={`relative w-full aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-cine-border ${className}`}
      >
        <iframe
          src={embedUrl}
          title={title || 'Embedded Stream'}
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
        />

        {/* High-visibility Floating Server Switcher Pills */}
        {availableServers.length > 1 && (
          <div className="absolute top-3 left-3 right-16 z-50 flex items-center gap-2 bg-black/90 backdrop-blur-md px-3 py-2 rounded-xl border border-white/20 shadow-2xl pointer-events-auto overflow-x-auto scrollbar-none">
            <div className="flex items-center gap-1.5 text-cine-red flex-shrink-0">
              <Server className="w-4 h-4" />
              <span className="text-[11px] font-black uppercase text-white tracking-wider">Servers:</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {availableServers.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSwitchServer(idx);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                    activeServerIdx === idx
                      ? 'bg-cine-red text-white shadow-lg glow-sapphire scale-105'
                      : 'bg-white/10 hover:bg-white/20 text-zinc-200'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${activeServerIdx === idx ? 'bg-white' : 'bg-emerald-400'}`} />
                  <span>{s.name || `Server ${idx + 1}`}</span>
                  <span className="text-[9px] opacity-75">({s.quality || 'HD'})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-3 right-3 z-50 w-9 h-9 rounded-full bg-black/80 hover:bg-cine-red text-white flex items-center justify-center border border-white/20 shadow-xl transition-all cursor-pointer backdrop-blur-md"
            title="Close Player"
          >
            ✕
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={resetControlTimeout}
      onClick={resetControlTimeout}
      onContextMenu={(e) => {
        if (videoProtection?.antiDevTools !== false) e.preventDefault();
      }}
      className={`relative w-full aspect-video bg-black rounded-2xl overflow-hidden select-none group ${className}`}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        poster={poster}
        playsInline
        onTimeUpdate={handleTimeUpdate}
        onWaiting={handleWaiting}
        onCanPlay={handleCanPlay}
        onPlaying={handlePlaying}
        onPause={handlePause}
        onError={handleError}
        onClick={togglePlay}
        className="w-full h-full object-contain cursor-pointer"
      >
        {/* Render HTML5 Subtitle Tracks */}
        {availableSubtitles.map((sub, idx) => (
          <track
            key={idx}
            kind="subtitles"
            src={sub.url}
            srcLang={sub.code}
            label={sub.lang}
            default={sub.isDefault}
          />
        ))}
      </video>

      {/* Floating Anti-Theft Dynamic Watermark */}
      {videoProtection?.showWatermark !== false && (user?.email || user?.name) && (
        <div
          className={`absolute pointer-events-none z-15 text-[10px] font-mono select-none transition-all duration-1000 opacity-20 text-white/80 flex items-center gap-1.5 ${
            watermarkPos === 0
              ? 'top-6 left-6'
              : watermarkPos === 1
              ? 'top-6 right-6'
              : watermarkPos === 2
              ? 'bottom-20 right-6'
              : 'bottom-20 left-6'
          }`}
        >
          <span>ID: {user.email || user.name}</span>
          <span className="text-[9px] bg-white/10 px-1 py-0.5 rounded">Dramora Protected</span>
        </div>
      )}

      {/* Loading Spinner */}
      {isLoading && !hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 pointer-events-none z-20">
          <div className="w-16 h-16 border-4 border-cine-red/30 border-t-cine-red rounded-full animate-spin" />
          <span className="text-white text-xs font-bold uppercase tracking-wider mt-4">
            Buffering 4K Stream...
          </span>
        </div>
      )}

      {/* Stream Error / Recovery Overlay */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 p-6 z-30 text-center">
          <AlertCircle className="w-12 h-12 text-cine-red mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">Stream Playback Failed</h3>
          <p className="text-xs text-cine-muted max-w-md mb-6">{errorMessage}</p>
          <div className="flex flex-wrap gap-3 justify-center">
            {availableServers.length > 1 && (
              <button
                onClick={() => handleSwitchServer((activeServerIdx + 1) % availableServers.length)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow transition-all cursor-pointer"
              >
                <Server className="w-3.5 h-3.5" /> Try Next Server ({availableServers[(activeServerIdx + 1) % availableServers.length]?.name})
              </button>
            )}
            <button
              onClick={() => {
                setHasError(false);
                setIsLoading(true);
                setActiveSrc(isLive ? DEMO_HLS : DEMO_MP4);
              }}
              className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer"
            >
              <Activity className="w-3.5 h-3.5" /> Switch to High-Speed Backup CDN
            </button>
          </div>
        </div>
      )}

      {/* Controls Overlay */}
      <div
        className={`absolute inset-0 flex flex-col justify-between p-4 md:p-6 bg-gradient-to-t from-black/95 via-transparent to-black/75 transition-opacity duration-300 z-20 ${
          showControls || !isPlaying ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between pointer-events-auto" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-3">
            {isLive ? (
              <div className="flex items-center gap-2 bg-red-600 text-white text-[11px] font-black px-3 py-1 rounded-full uppercase tracking-wider shadow-lg animate-pulse">
                <span className="w-2 h-2 rounded-full bg-white" /> LIVE BROADCAST
              </div>
            ) : (
              <div className="bg-white/10 border border-white/15 text-amber-400 text-[10px] font-black px-2.5 py-0.5 rounded uppercase">
                {availableServers[activeServerIdx]?.quality || '4K UHD'}
              </div>
            )}
            <div>
              <h3 className="text-sm md:text-base font-bold text-white drop-shadow truncate max-w-md">
                {title}
              </h3>
              <p className="text-[11px] text-zinc-300 font-medium">
                {subtitle} • {availableServers[activeServerIdx]?.name || 'Server 1'}
              </p>
            </div>
          </div>

          {onClose && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="w-9 h-9 rounded-full bg-black/60 hover:bg-cine-red text-white flex items-center justify-center border border-white/10 shadow transition-all cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Center Clickable Video Region & Big Play Button */}
        <div
          className="flex-1 w-full flex items-center justify-center cursor-pointer pointer-events-auto my-2"
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
            resetControlTimeout();
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            toggleFullscreen();
          }}
        >
          {!isPlaying && !isLoading && !hasError && (
            <div className="w-20 h-20 rounded-full bg-cine-red/90 hover:bg-cine-red text-white flex items-center justify-center shadow-2xl glow-sapphire transform scale-100 hover:scale-110 transition-transform cursor-pointer">
              <Play className="w-10 h-10 fill-current ml-1" />
            </div>
          )}
        </div>

        {/* Bottom Controls Area */}
        <div
          className="space-y-3 pointer-events-auto"
          onClick={(e) => {
            e.stopPropagation();
            resetControlTimeout();
          }}
        >
          {/* Custom Red Progress Bar */}
          {!isLive && (
            <div
              ref={progressBarRef}
              onClick={(e) => {
                e.stopPropagation();
                handleProgressClick(e);
                resetControlTimeout();
              }}
              onMouseMove={handleProgressMouseMove}
              onMouseLeave={handleProgressMouseLeave}
              className="relative w-full h-1.5 hover:h-3 bg-white/20 rounded-full cursor-pointer transition-all flex items-center group/bar"
            >
              {/* Buffered Progress */}
              <div
                className="absolute top-0 bottom-0 left-0 bg-white/30 rounded-full pointer-events-none transition-all"
                style={{ width: `${bufferedPercent}%` }}
              />

              {/* Played Progress */}
              <div
                className="absolute top-0 bottom-0 left-0 bg-cine-red rounded-full pointer-events-none flex items-center justify-end"
                style={{ width: `${progressPercent}%` }}
              >
                <div className="w-3.5 h-3.5 bg-white rounded-full shadow-md transform translate-x-1.5 opacity-0 group-hover/bar:opacity-100 transition-opacity" />
              </div>

              {/* Hover Tooltip Time */}
              {hoverTime !== null && (
                <div
                  className="absolute bottom-4 -translate-x-1/2 bg-black/85 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow pointer-events-none border border-white/10"
                  style={{ left: `${hoverPosition}%` }}
                >
                  {formatTime(hoverTime)}
                </div>
              )}
            </div>
          )}

          {/* Controls Bottom Row */}
          <div className="flex items-center justify-between">
            {/* Left Controls */}
            <div className="flex items-center gap-3 md:gap-4">
              {/* Play / Pause */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlay();
                  resetControlTimeout();
                }}
                className="text-white hover:text-cine-red transition-colors cursor-pointer p-1"
                title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
              >
                {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current" />}
              </button>

              {/* 10s Rewind */}
              {!isLive && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    skipSeconds(-10);
                  }}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer p-1"
                  title="Rewind 10s (←)"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              )}

              {/* 10s Forward */}
              {!isLive && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    skipSeconds(10);
                  }}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer p-1"
                  title="Forward 10s (→)"
                >
                  <RotateCw className="w-5 h-5" />
                </button>
              )}

              {/* Volume Slider & Toggle */}
              <div className="flex items-center gap-2 group/volume">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMute();
                    resetControlTimeout();
                  }}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer p-1"
                  title="Mute / Unmute (M)"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-5 h-5 text-cine-red" />
                  ) : volume < 0.5 ? (
                    <Volume1 className="w-5 h-5" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onClick={(e) => e.stopPropagation()}
                  onChange={handleVolumeChange}
                  className="w-16 md:w-20 h-1 bg-white/30 accent-cine-red rounded-full cursor-pointer opacity-80 hover:opacity-100 transition-opacity"
                />
              </div>

              {/* Time Display */}
              <div className="text-xs font-semibold text-zinc-300">
                {isLive ? (
                  <span className="text-red-400 font-bold uppercase tracking-wider">Live Stream</span>
                ) : (
                  <span>
                    {formatTime(currentTime)} <span className="text-zinc-500">/</span> {formatTime(duration)}
                  </span>
                )}
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2 md:gap-3">
              {/* 1. Multi-Server Switcher Dropdown */}
              {availableServers.length > 0 && (
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowServerMenu(!showServerMenu);
                      setShowSubtitleMenu(false);
                      setShowSpeedMenu(false);
                      resetControlTimeout();
                    }}
                    className="flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 text-white px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                    title="Change Stream Server"
                  >
                    <Server className="w-3.5 h-3.5 text-cine-red" />
                    <span className="hidden sm:inline">{availableServers[activeServerIdx]?.name || 'Server'}</span>
                  </button>
                  {showServerMenu && (
                    <div
                      className="absolute bottom-9 right-0 bg-cine-surface border border-cine-border rounded-xl p-1.5 shadow-2xl space-y-1 text-xs font-semibold min-w-[170px] z-30"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <p className="px-2 py-1 text-[10px] text-cine-muted uppercase font-black border-b border-cine-border/50">
                        Available Servers
                      </p>
                      {availableServers.map((srv, idx) => (
                        <button
                          key={idx}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSwitchServer(idx);
                            resetControlTimeout();
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-white/10 transition-colors cursor-pointer ${
                            activeServerIdx === idx ? 'bg-cine-red/20 text-cine-red font-bold' : 'text-zinc-300'
                          }`}
                        >
                          <div>
                            <p className="leading-tight">{srv.name}</p>
                            <span className="text-[10px] text-zinc-400">{srv.quality || '4K UHD'}</span>
                          </div>
                          {activeServerIdx === idx && <Check className="w-3.5 h-3.5 text-cine-red" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 2. Subtitles / CC Button & Popover */}
              {!isLive && (
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSubtitleMenu(!showSubtitleMenu);
                      setShowServerMenu(false);
                      setShowSpeedMenu(false);
                      resetControlTimeout();
                    }}
                    className={`flex items-center gap-1 text-xs font-black px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                      activeSubtitleLang !== 'off'
                        ? 'bg-cine-red text-white glow-sapphire'
                        : 'bg-white/10 hover:bg-white/20 text-white'
                    }`}
                    title="Subtitles & CC (C)"
                  >
                    <Subtitles className="w-3.5 h-3.5" />
                    <span>CC</span>
                  </button>
                  {showSubtitleMenu && (
                    <div
                      className="absolute bottom-9 right-0 bg-cine-surface border border-cine-border rounded-xl p-1.5 shadow-2xl space-y-1 text-xs font-semibold min-w-[150px] z-30"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <p className="px-2 py-1 text-[10px] text-cine-muted uppercase font-black border-b border-cine-border/50">
                        Subtitles & Captions
                      </p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectSubtitle('off');
                          resetControlTimeout();
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-white/10 cursor-pointer ${
                          activeSubtitleLang === 'off' ? 'text-cine-red font-bold' : 'text-zinc-300'
                        }`}
                      >
                        <span>Off</span>
                        {activeSubtitleLang === 'off' && <Check className="w-3.5 h-3.5" />}
                      </button>
                      {availableSubtitles.map((sub, idx) => (
                        <button
                          key={idx}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectSubtitle(sub.code || sub.lang);
                            resetControlTimeout();
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between hover:bg-white/10 cursor-pointer ${
                            activeSubtitleLang === (sub.code || sub.lang) ? 'text-cine-red font-bold' : 'text-zinc-300'
                          }`}
                        >
                          <span>{sub.lang}</span>
                          {activeSubtitleLang === (sub.code || sub.lang) && <Check className="w-3.5 h-3.5" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 3. Playback Speed Menu */}
              {!isLive && (
                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSpeedMenu(!showSpeedMenu);
                      setShowServerMenu(false);
                      setShowSubtitleMenu(false);
                      resetControlTimeout();
                    }}
                    className="text-xs font-bold bg-white/10 hover:bg-white/20 text-white px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                    title="Playback Speed"
                  >
                    {playbackRate}x
                  </button>
                  {showSpeedMenu && (
                    <div
                      className="absolute bottom-9 right-0 bg-cine-surface border border-cine-border rounded-xl p-1.5 shadow-2xl space-y-0.5 text-xs font-semibold min-w-[90px] z-30"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                        <button
                          key={rate}
                          onClick={(e) => {
                            e.stopPropagation();
                            changePlaybackRate(rate);
                            resetControlTimeout();
                          }}
                          className={`w-full text-left px-2.5 py-1 rounded-lg flex items-center justify-between hover:bg-white/10 cursor-pointer ${
                            playbackRate === rate ? 'text-cine-red font-bold' : 'text-zinc-300'
                          }`}
                        >
                          <span>{rate}x</span>
                          {playbackRate === rate && <Check className="w-3 h-3" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Picture-in-Picture Mode */}
              {typeof document !== 'undefined' && document.pictureInPictureEnabled && !isLive && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    togglePiP();
                    resetControlTimeout();
                  }}
                  className="text-white/80 hover:text-white transition-colors cursor-pointer p-1"
                  title="Picture in Picture"
                >
                  <PictureInPicture2 className="w-5 h-5" />
                </button>
              )}

              {/* Fullscreen Toggle */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFullscreen();
                  resetControlTimeout();
                }}
                className="text-white/80 hover:text-white transition-colors cursor-pointer p-1"
                title="Fullscreen (F)"
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
