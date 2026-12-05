import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Play, Star, Calendar, Clock, Plus, Check, Share2, Tv, Send, Trash2, MessageSquare, ArrowLeft, Film, Download, Server, ThumbsUp, Activity } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import DramoraPlayer from '../components/DramoraPlayer';
import MovieCard from '../components/MovieCard';
import ShareModal from '../components/ShareModal';

export default function SeriesDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const playerSectionRef = useRef(null);

  const [series, setSeries] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [activeEpisode, setActiveEpisode] = useState(null);
  const [selectedServerIdx, setSelectedServerIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [relatedSeries, setRelatedSeries] = useState([]);
  const [showShareModal, setShowShareModal] = useState(false);

  // Reviews State
  const [reviews, setReviews] = useState([]);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(9);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadSeriesData();
  }, [id]);

  useEffect(() => {
    if (series?.title) {
      document.title = `${series.title} - Dramora`;
    } else {
      document.title = 'Watch TV Series - Dramora';
    }
  }, [series]);

  const loadSeriesData = async () => {
    setLoading(true);
    setIsPlaying(false);
    try {
      const res = await api.getSeriesById(id);
      const s = res.data;
      setSeries(s);

      // Default to first episode if exists
      if (s.episodes?.length > 0) {
        setActiveEpisode(s.episodes[0]);
      }

      // Reviews
      api.getReviews(`seriesId=${s._id}`)
        .then((r) => setReviews(r.data || []))
        .catch(() => {});

      // Watchlist
      if (user) {
        api.getWatchlist().then((wRes) => {
          const exists = (wRes.data || []).some(
            (item) => item.series?._id === s._id || item.series === s._id
          );
          setInWatchlist(exists);
        }).catch(() => {});
      }

      // Related Series
      const genreId = s.genres?.[0]?._id || (typeof s.genres?.[0] === 'string' ? s.genres[0] : '');
      const query = genreId ? `genre=${genreId}&limit=6` : 'limit=6';
      api.getSeries(query).then((relRes) => {
        const filtered = (relRes.data || []).filter((item) => item._id !== s._id);
        setRelatedSeries(filtered.slice(0, 5));
      }).catch(() => {});
    } catch (err) {
      console.error(err);
      toast.error('Failed to load series details');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWatchlist = async () => {
    if (!user) {
      toast.error('Please sign in to add TV series to your Watchlist');
      navigate('/login');
      return;
    }

    try {
      if (inWatchlist) {
        await api.removeFromWatchlist(series._id);
        setInWatchlist(false);
        toast.success('Removed from your Watchlist');
      } else {
        await api.addToWatchlist({ itemType: 'series', seriesId: series._id });
        setInWatchlist(true);
        toast.success('Added to your Watchlist!');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleShare = () => {
    setShowShareModal(true);
  };

  const handlePlayEpisode = (ep) => {
    setActiveEpisode(ep);
    setSelectedServerIdx(0);
    setIsPlaying(true);
    setTimeout(() => {
      playerSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmittingReview(true);
    try {
      await api.addReview({
        seriesId: series._id,
        comment,
        rating: Number(rating),
      });
      setComment('');
      toast.success('Review submitted successfully!');
      const r = await api.getReviews(`seriesId=${series._id}`);
      setReviews(r.data || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (revId) => {
    try {
      await api.deleteReview(revId);
      toast.success('Review deleted');
      setReviews(reviews.filter((r) => r._id !== revId));
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cine-dark text-white">
        <div className="w-16 h-16 border-4 border-cine-red/30 border-t-cine-red rounded-full animate-spin" />
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-cine-muted">Loading TV Series...</p>
      </div>
    );
  }

  if (!series) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cine-dark text-white p-6 text-center">
        <Tv className="w-16 h-16 text-cine-red mb-4" />
        <h2 className="text-2xl font-black mb-2">Series Not Found</h2>
        <Link to="/series" className="bg-cine-red text-white px-6 py-2.5 rounded-full text-xs font-bold glow-sapphire">
          Back to Series Catalog
        </Link>
      </div>
    );
  }

  const allEpisodes = series.episodes || [];
  const seasonsList = series.seasons || [];

  // Filter episodes by selected season
  const currentSeasonDoc = seasonsList.find((s) => s.seasonNumber === selectedSeason);
  const currentSeasonEpisodes = currentSeasonDoc?.episodes && currentSeasonDoc.episodes.length > 0
    ? currentSeasonDoc.episodes
    : allEpisodes.filter((ep) => {
        const epSeasonNum = ep.season?.seasonNumber || ep.seasonNumber || (seasonsList.find((s) => String(s._id) === String(ep.season?._id || ep.season))?.seasonNumber);
        return epSeasonNum ? epSeasonNum === selectedSeason : true;
      });

  const displayedEpisodes = currentSeasonEpisodes.length > 0 ? currentSeasonEpisodes : allEpisodes;
  const currentVideoUrl = activeEpisode?.videoUrl || series.trailerUrl || 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4';

  return (
    <div className="min-h-screen bg-cine-dark text-white">
      {/* 1. HERO BACKDROP */}
      <div className="relative min-h-[75vh] md:min-h-[85vh] flex items-end pb-16 px-6 md:px-16 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105"
          style={{ backgroundImage: `url(${series.backdropUrl || series.posterUrl})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-cine-dark via-cine-dark/70 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-cine-dark via-cine-dark/80 to-transparent pointer-events-none" />

        <button
          onClick={() => navigate(-1)}
          className="absolute top-24 left-6 md:left-16 z-20 flex items-center gap-2 bg-black/60 hover:bg-white/15 text-white text-xs font-bold px-4 py-2 rounded-full backdrop-blur-md border border-white/10 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
            <span className="bg-cine-red text-white px-3 py-1 rounded-md uppercase tracking-wider text-[11px] shadow glow-sapphire">
              TV SERIES
            </span>
            <span className="text-emerald-400 font-extrabold flex items-center gap-1">
              <ThumbsUp className="w-3.5 h-3.5" /> 99% Match
            </span>
            <span className="bg-white/10 px-2.5 py-1 rounded text-white">{series.releaseYear || 2024}</span>
            <span className="bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded">{series.status || 'Ongoing'}</span>
            <span className="text-cine-muted flex items-center gap-1">
              <Tv className="w-3.5 h-3.5" /> {series.totalSeasons || 1} Season(s)
            </span>
            <span className="flex items-center gap-1 text-amber-400 font-black">
              <Star className="w-4 h-4 fill-current" /> {series.rating || 9.1}/10
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white drop-shadow-xl leading-tight">
            {series.title}
          </h1>

          <div className="flex flex-wrap gap-2">
            {series.genres?.map((g) => (
              <span
                key={g._id || g}
                className="bg-white/5 border border-cine-border text-zinc-300 text-xs px-3 py-1 rounded-full font-medium"
              >
                {g.name || g}
              </span>
            ))}
          </div>

          <p className="text-sm md:text-base text-slate-200 line-clamp-3 leading-relaxed max-w-2xl">
            {series.description}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-4">
            <button
              onClick={() => {
                if (displayedEpisodes.length > 0) handlePlayEpisode(displayedEpisodes[0]);
              }}
              className="flex items-center gap-2.5 bg-cine-red hover:bg-red-700 text-white font-extrabold px-8 py-3.5 rounded-full shadow-2xl glow-sapphire hover:scale-105 transition-all text-sm md:text-base cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" /> Start Watching E1
            </button>

            <button
              onClick={handleToggleWatchlist}
              className={`flex items-center gap-2 px-5 py-3.5 rounded-full border transition-all text-sm font-bold cursor-pointer ${
                inWatchlist
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50'
                  : 'bg-white/5 text-white hover:bg-white/15 border-white/15'
              }`}
            >
              {inWatchlist ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{inWatchlist ? 'In Watchlist' : 'Add to List'}</span>
            </button>

            <button
              onClick={handleShare}
              className="p-3.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-white transition-all cursor-pointer"
              title="Share Link"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. PRO PLAYER SECTION */}
      <div ref={playerSectionRef} className="px-6 md:px-16 max-w-6xl mx-auto py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-3 h-8 rounded-full bg-cine-red" />
            <div>
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
                {activeEpisode ? `Now Streaming: E${activeEpisode.episodeNumber} - ${activeEpisode.title}` : series.title}
              </h2>
              <p className="text-xs text-cine-muted">4K Ultra HD Dolby Stream powered by Dramora Native Player</p>
            </div>
          </div>
          {isPlaying && (
            <button
              onClick={() => setIsPlaying(false)}
              className="text-xs font-bold text-cine-muted hover:text-white transition-colors cursor-pointer"
            >
              Close Stream
            </button>
          )}
        </div>

        {/* Streaming Servers Selector Bar (Always visible outside iframe) */}
        {activeEpisode?.servers && activeEpisode.servers.length > 1 && (
          <div className="bg-cine-surface border border-cine-border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Server className="w-4 h-4 text-cine-red" />
              <span>Available Streaming Servers (E{activeEpisode.episodeNumber}):</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeEpisode.servers.map((srv, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedServerIdx(idx);
                    if (!isPlaying) setIsPlaying(true);
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedServerIdx === idx
                      ? 'bg-cine-red text-white shadow-lg glow-sapphire scale-105'
                      : 'bg-white/5 border border-cine-border text-zinc-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${selectedServerIdx === idx ? 'bg-white' : 'bg-emerald-400'}`} />
                  <span>{srv.name || `Server ${idx + 1}`}</span>
                  {srv.quality && (
                    <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-white/80">{srv.quality}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {isPlaying ? (
          <div className="rounded-3xl overflow-hidden shadow-2xl border border-cine-border shadow-cine-red/10">
            <DramoraPlayer
              src={activeEpisode?.servers?.[selectedServerIdx]?.url || currentVideoUrl}
              servers={
                activeEpisode?.servers && activeEpisode.servers.length > 0
                  ? activeEpisode.servers.map((s, idx) => idx === 0 ? { ...s, url: activeEpisode.videoUrl || s.url } : s)
                  : [{ name: 'Server 1 (Primary 4K)', url: currentVideoUrl, quality: '4K UHD' }]
              }
              subtitles={activeEpisode?.subtitles || []}
              title={`${series.title} - E${activeEpisode?.episodeNumber || 1}: ${activeEpisode?.title || 'Episode 1'}`}
              subtitle={`Season ${selectedSeason} • 4K UHD`}
              poster={activeEpisode?.thumbnailUrl || series.backdropUrl || series.posterUrl}
              introStart={activeEpisode?.introStart || series.introStart || 0}
              introEnd={activeEpisode?.introEnd || series.introEnd || 0}
              outroStart={activeEpisode?.outroStart || series.outroStart || 0}
              autoPlay={true}
              mediaId={activeEpisode?._id || series._id}
              mediaType="series"
              episodeInfo={`S${selectedSeason}:E${activeEpisode?.episodeNumber || 1}`}
              activeServerIndex={selectedServerIdx}
              onServerChange={(idx) => setSelectedServerIdx(idx)}
              onClose={() => setIsPlaying(false)}
            />
          </div>
        ) : (
          <div
            onClick={() => {
              if (displayedEpisodes.length > 0) handlePlayEpisode(displayedEpisodes[0]);
            }}
            className="relative w-full aspect-video rounded-3xl overflow-hidden border border-cine-border bg-cover bg-center cursor-pointer group shadow-2xl"
            style={{ backgroundImage: `url(${activeEpisode?.thumbnailUrl || series.backdropUrl || series.posterUrl})` }}
          >
            <div className="absolute inset-0 bg-black/60 group-hover:bg-black/40 transition-colors flex flex-col items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-cine-red text-white flex items-center justify-center shadow-2xl glow-sapphire transform group-hover:scale-110 transition-transform">
                <Play className="w-9 h-9 fill-current ml-1" />
              </div>
              <span className="mt-4 text-sm font-black uppercase tracking-wider text-white drop-shadow">
                Click to Stream Season {selectedSeason}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 3. EPISODES LIST SECTION */}
      <div className="px-6 md:px-16 max-w-6xl mx-auto py-8 border-t border-cine-border/60 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-6 rounded-full bg-cine-red" />
            <h3 className="text-xl font-black text-white tracking-tight">Episodes & Seasons</h3>
          </div>
          <span className="text-xs text-cine-muted font-bold">{displayedEpisodes.length} Episodes in Season {selectedSeason}</span>
        </div>

        {/* Season Tabs */}
        <div className="flex gap-3 border-b border-cine-border pb-3 overflow-x-auto no-scrollbar">
          {Array.from({ length: series.totalSeasons || 1 }, (_, i) => i + 1).map((sNum) => (
            <button
              key={sNum}
              onClick={() => setSelectedSeason(sNum)}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                selectedSeason === sNum
                  ? 'bg-cine-red text-white shadow glow-sapphire'
                  : 'bg-white/5 text-cine-muted hover:bg-white/10 hover:text-white'
              }`}
            >
              Season {sNum}
            </button>
          ))}
        </div>

        {/* Episodes Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedEpisodes.length === 0 ? (
            <div className="col-span-2 p-8 text-center bg-white/5 rounded-2xl border border-cine-border text-cine-muted text-xs">
              No episodes uploaded for Season {selectedSeason} yet.
            </div>
          ) : (
            displayedEpisodes.map((ep) => {
              const epThumb = ep.thumbnailUrl || series.backdropUrl || series.posterUrl;
              const isCurrentPlaying = activeEpisode?._id === ep._id && isPlaying;

              return (
                <div
                  key={ep._id}
                  onClick={() => handlePlayEpisode(ep)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                    isCurrentPlaying
                      ? 'bg-cine-red/15 border-cine-red shadow-lg glow-sapphire'
                      : 'bg-cine-surface border-cine-border hover:border-cine-red/50 hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0 w-full sm:w-auto flex-1">
                    {/* Episode Thumbnail with Overlay Play & Badges */}
                    <div className="relative w-32 sm:w-36 md:w-40 aspect-video rounded-xl overflow-hidden bg-black/40 border border-white/10 shrink-0 shadow-md">
                      <img
                        src={epThumb}
                        alt={ep.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          e.currentTarget.src = series.backdropUrl || series.posterUrl;
                        }}
                      />
                      {/* Play hover overlay */}
                      <div className={`absolute inset-0 flex items-center justify-center transition-all ${
                        isCurrentPlaying ? 'bg-black/50' : 'bg-black/30 group-hover:bg-black/50'
                      }`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform ${
                          isCurrentPlaying
                            ? 'bg-cine-red text-white scale-110 shadow-lg glow-sapphire'
                            : 'bg-black/70 text-white group-hover:bg-cine-red group-hover:scale-110'
                        }`}>
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        </div>
                      </div>
                      {/* Episode Badge */}
                      <span className="absolute top-1.5 left-1.5 bg-black/80 backdrop-blur-sm text-white px-2 py-0.5 rounded text-[10px] font-black border border-white/10">
                        E{ep.episodeNumber}
                      </span>
                      {/* Duration Badge */}
                      <span className="absolute bottom-1.5 right-1.5 bg-black/80 backdrop-blur-sm text-zinc-300 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                        {ep.duration || 45}m
                      </span>
                    </div>

                    {/* Episode Info & Synopsis */}
                    <div className="min-w-0 flex-1 space-y-1">
                      <h4 className="text-sm font-bold text-white group-hover:text-cine-red transition-colors line-clamp-1">
                        {ep.title || `Episode ${ep.episodeNumber}`}
                      </h4>
                      <p className="text-[11px] text-cine-muted flex items-center gap-2">
                        <span>Season {selectedSeason}</span>
                        <span>•</span>
                        <span className="text-emerald-400 font-bold">4K UHD</span>
                        <span>•</span>
                        <span>{ep.duration || 45} mins</span>
                      </p>
                      {ep.description && (
                        <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed pt-0.5">
                          {ep.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Play / Streaming Status Button */}
                  <div className="flex items-center gap-2 shrink-0">
                    {ep.downloadUrl && ep.downloadType !== 'disabled' && (
                      <a
                        href={ep.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={ep.downloadType === 'local' ? `Episode-${ep.episodeNumber}` : undefined}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-white hover:text-cine-red transition-all cursor-pointer shadow"
                        title={ep.downloadType === 'external' ? 'Open External Download Link' : 'Download Episode Offline'}
                      >
                        <Download className={`w-3.5 h-3.5 ${ep.downloadType === 'external' ? 'text-amber-400' : ''}`} />
                      </a>
                    )}
                    {isCurrentPlaying ? (
                      <span className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                        <Activity className="w-3 h-3 animate-pulse" /> Playing
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-cine-red text-white text-xs font-bold glow-sapphire group-hover:scale-105 transition-transform cursor-pointer shadow"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Play
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3.5 TOP CAST & ACTORS SECTION */}
      {series.cast && series.cast.length > 0 && (
        <div className="px-6 md:px-16 max-w-6xl mx-auto py-8 border-t border-cine-border/60">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-6 rounded-full bg-cine-red" />
              <h3 className="text-xl font-black text-white tracking-tight">Top Cast & Actors</h3>
            </div>
            <span className="text-xs text-cine-muted font-bold">{series.cast.length} Actors</span>
          </div>

          <div className="flex items-center gap-5 overflow-x-auto pb-4 no-scrollbar">
            {series.cast.map((actor, idx) => {
              const actorName = typeof actor === 'string' ? actor : (actor?.name || 'Actor');
              const actorRole = typeof actor === 'object' && actor?.character ? actor.character : 'Actor';
              const rawPic = typeof actor === 'object' ? actor?.profileUrl : null;
              const profileImg = rawPic
                ? (rawPic.startsWith('http') ? rawPic : `${rawPic}`)
                : '/uploads/images/avatars/avatar-1.svg';

              return (
                <Link
                  key={idx}
                  to={`/actor/${encodeURIComponent(actorName)}`}
                  className="flex-shrink-0 flex flex-col items-center text-center group cursor-pointer w-24 sm:w-28"
                >
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden border-2 border-cine-border group-hover:border-cine-red group-hover:scale-105 transition-all duration-300 shadow-lg group-hover:shadow-cine-red/20 mb-2.5 bg-zinc-800">
                    <img
                      src={profileImg}
                      alt={actorName}
                      className="w-full h-full object-cover group-hover:brightness-110 transition-all"
                      onError={(e) => {
                        e.currentTarget.src = '/uploads/images/avatars/avatar-1.svg';
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold text-white group-hover:text-cine-red transition-colors line-clamp-1">
                    {actorName}
                  </span>
                  <span className="text-[11px] text-cine-muted line-clamp-1">
                    {actorRole}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. REVIEWS */}
      <div className="px-6 md:px-16 max-w-6xl mx-auto py-10 border-t border-cine-border/60 space-y-6">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="w-5 h-5 text-cine-red" />
          <h3 className="text-xl font-black text-white tracking-tight">
            Community Reviews & Ratings ({reviews.length})
          </h3>
        </div>

        {user ? (
          <form onSubmit={handleAddReview} className="bg-cine-surface border border-cine-border rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">
                Share your review as <span className="text-cine-red">{user.name}</span>:
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-cine-muted">Rating:</span>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="bg-cine-dark border border-cine-border rounded-xl text-xs font-bold text-amber-400 px-3 py-1.5 outline-none"
                >
                  {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>★ {n}/10 Stars</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Write your review about this TV Series..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="flex-1 bg-cine-dark border border-cine-border rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-cine-red"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="bg-cine-red hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl text-xs flex items-center gap-2 shadow-lg glow-sapphire transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" /> Submit
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 text-center text-xs text-cine-muted">
            <p>Sign in to your Dramora account to rate and review this TV series.</p>
            <Link to="/login" className="inline-block mt-3 bg-white/10 hover:bg-white/20 text-white font-bold px-5 py-2 rounded-full">
              Sign In Now
            </Link>
          </div>
        )}

        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="text-xs text-cine-muted italic text-center py-6">
              No user reviews yet. Be the first to share your thoughts on this series!
            </p>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev._id}
                className="bg-cine-surface border border-cine-border/60 p-4 rounded-2xl flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5">
                  <img
                    src={rev.user?.avatar || '/uploads/images/avatars/avatar-1.svg'}
                    alt={rev.user?.name || 'User'}
                    className="w-9 h-9 rounded-full object-cover border border-white/10 mt-0.5"
                  />
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-white">{rev.user?.name || 'Dramora Fan'}</span>
                      <span className="flex items-center gap-1 text-amber-400 text-xs font-black">
                        <Star className="w-3.5 h-3.5 fill-current" /> {rev.rating}/10
                      </span>
                      <span className="text-[11px] text-cine-muted">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs md:text-sm text-slate-300 mt-1.5 leading-relaxed">{rev.comment}</p>
                  </div>
                </div>

                {(user?.id === rev.user?._id || user?.role === 'admin') && (
                  <button
                    onClick={() => handleDeleteReview(rev._id)}
                    className="text-cine-muted hover:text-cine-red p-1.5 transition-colors cursor-pointer"
                    title="Delete Review"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* 5. RELATED SERIES */}
      {relatedSeries.length > 0 && (
        <div className="px-6 md:px-16 max-w-6xl mx-auto py-12 border-t border-cine-border/60 space-y-6">
          <h3 className="text-xl font-black text-white tracking-tight">More TV Shows Like This</h3>
          <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 scrollbar-none">
            {relatedSeries.map((s) => (
              <MovieCard key={s._id} item={s} type="series" className="w-36 sm:w-44 md:w-48 flex-shrink-0" />
            ))}
          </div>
        </div>
      )}

      {/* 6. SOCIAL SHARE MODAL */}
      <ShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        title={series?.title || 'TV Series'}
        mediaType="TV Series"
        posterUrl={series?.posterUrl}
      />
    </div>
  );
}
