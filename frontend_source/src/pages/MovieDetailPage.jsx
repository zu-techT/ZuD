import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Play, Star, Calendar, Clock, Plus, Check, Share2, Film, Send, Trash2, MessageSquare, ArrowLeft, Tv, Eye, Info, Download, Server, X, ThumbsUp } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import DramoraPlayer from '../components/DramoraPlayer';
import MovieCard from '../components/MovieCard';
import ShareModal from '../components/ShareModal';

export default function MovieDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const playerSectionRef = useRef(null);

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTrailer, setIsTrailer] = useState(false);
  const [selectedServerIdx, setSelectedServerIdx] = useState(0);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [relatedMovies, setRelatedMovies] = useState([]);

  // Reviews State
  const [reviews, setReviews] = useState([]);
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(9);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    loadMovieData();
  }, [id]);

  useEffect(() => {
    if (movie?.title) {
      const year = movie.releaseYear ? ` (${movie.releaseYear})` : '';
      document.title = `${movie.title}${year} - Dramora`;
    } else {
      document.title = 'Watch Movie - Dramora';
    }
  }, [movie]);

  const loadMovieData = async () => {
    setLoading(true);
    setIsPlaying(false);
    setIsTrailer(false);
    try {
      const res = await api.getMovie(id);
      const m = res.data;
      setMovie(m);

      // Load Reviews
      api.getReviews(`movieId=${m._id}`)
        .then((r) => setReviews(r.data || []))
        .catch(() => {});

      // Check Watchlist
      if (user) {
        api.getWatchlist().then((wRes) => {
          const exists = (wRes.data || []).some(
            (item) => item.movie?._id === m._id || item.movie === m._id
          );
          setInWatchlist(exists);
        }).catch(() => {});
      }

      // Load Related Movies
      const genreId = m.genres?.[0]?._id || (typeof m.genres?.[0] === 'string' ? m.genres[0] : '');
      const query = genreId ? `genre=${genreId}&limit=6` : 'limit=6';
      api.getMovies(query).then((relRes) => {
        const filtered = (relRes.data || []).filter((item) => item._id !== m._id);
        setRelatedMovies(filtered.slice(0, 5));
      }).catch(() => {});
    } catch (err) {
      console.error(err);
      toast.error('Failed to load movie details');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWatchlist = async () => {
    if (!user) {
      toast.error('Please sign in to add movies to your Watchlist');
      navigate('/login');
      return;
    }

    try {
      if (inWatchlist) {
        await api.removeFromWatchlist(movie._id);
        setInWatchlist(false);
        toast.success('Removed from your Watchlist');
      } else {
        await api.addToWatchlist({ itemType: 'movie', movieId: movie._id });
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

  const handleStartWatch = (trailer = false) => {
    setIsTrailer(trailer);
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
        movieId: movie._id,
        comment,
        rating: Number(rating),
      });
      setComment('');
      toast.success('Thank you! Review published.');
      // Refresh reviews
      const r = await api.getReviews(`movieId=${movie._id}`);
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
      toast.success('Review removed');
      setReviews(reviews.filter((r) => r._id !== revId));
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cine-dark text-white">
        <div className="w-16 h-16 border-4 border-cine-red/30 border-t-cine-red rounded-full animate-spin" />
        <p className="mt-4 text-xs font-bold uppercase tracking-wider text-cine-muted">Loading Dramora Title...</p>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-cine-dark text-white p-6 text-center">
        <Film className="w-16 h-16 text-cine-red mb-4" />
        <h2 className="text-2xl font-black mb-2">Movie Not Found</h2>
        <p className="text-sm text-cine-muted mb-6">The title you are looking for does not exist or has been removed.</p>
        <Link to="/" className="bg-cine-red text-white px-6 py-2.5 rounded-full text-xs font-bold glow-sapphire">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const activeVideoUrl = isTrailer ? (movie.trailerUrl || movie.videoUrl) : movie.videoUrl;

  return (
    <div className="min-h-screen bg-cine-dark text-white">
      {/* 1. CINEMATIC HERO BACKDROP BANNER */}
      <div className="relative min-h-[75vh] md:min-h-[85vh] flex items-end pb-16 px-6 md:px-16 overflow-hidden">
        {/* Backdrop Image */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105"
          style={{ backgroundImage: `url(${movie.backdropUrl || movie.posterUrl})` }}
        />

        {/* Dynamic Gradient Masks */}
        <div className="absolute inset-0 bg-gradient-to-t from-cine-dark via-cine-dark/70 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-r from-cine-dark via-cine-dark/80 to-transparent pointer-events-none" />

        {/* Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-24 left-6 md:left-16 z-20 flex items-center gap-2 bg-black/60 hover:bg-white/15 text-white text-xs font-bold px-4 py-2 rounded-full backdrop-blur-md border border-white/10 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        {/* Hero Title & Metadata */}
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
            <span className="bg-cine-red text-white px-3 py-1 rounded-md uppercase tracking-wider text-[11px] shadow glow-sapphire">
              {movie.quality || '4K Ultra HD'}
            </span>
            <span className="text-emerald-400 font-extrabold flex items-center gap-1">
              <ThumbsUp className="w-3.5 h-3.5" /> 98% Match
            </span>
            <span className="bg-white/10 px-2.5 py-1 rounded text-white">{movie.releaseYear || 2024}</span>
            <span className="bg-white/10 px-2.5 py-1 rounded text-white">{movie.ageRating || 'PG-13'}</span>
            <span className="text-cine-muted flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {movie.duration || 120} min
            </span>
            <span className="flex items-center gap-1 text-amber-400 font-black">
              <Star className="w-4 h-4 fill-current" /> {movie.rating || 8.9}/10
            </span>
          </div>

          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white drop-shadow-xl leading-tight">
            {movie.title}
          </h1>

          {/* Genres Tags */}
          <div className="flex flex-wrap gap-2">
            {movie.genres?.map((g) => (
              <span
                key={g._id || g}
                className="bg-white/5 border border-cine-border text-zinc-300 text-xs px-3 py-1 rounded-full font-medium"
              >
                {g.name || g}
              </span>
            ))}
          </div>

          <p className="text-sm md:text-base text-slate-200 line-clamp-3 md:line-clamp-4 leading-relaxed max-w-2xl">
            {movie.description}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-4 pt-4">
            <button
              onClick={() => handleStartWatch(false)}
              className="flex items-center gap-2.5 bg-cine-red hover:bg-red-700 text-white font-extrabold px-8 py-3.5 rounded-full shadow-2xl glow-sapphire hover:scale-105 transition-all text-sm md:text-base cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" /> Watch Movie
            </button>

            {movie.trailerUrl && (
              <button
                onClick={() => handleStartWatch(true)}
                className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold px-6 py-3.5 rounded-full border border-white/15 backdrop-blur-md transition-all text-sm cursor-pointer"
              >
                <Info className="w-4 h-4" /> Watch Trailer
              </button>
            )}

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

            {movie.downloadUrl && movie.downloadType !== 'disabled' && (
              <a
                href={movie.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                download={movie.downloadType === 'local' ? (movie.title || 'movie') : undefined}
                className="flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/15 text-white transition-all text-sm font-bold cursor-pointer"
                title={movie.downloadType === 'external' ? 'Open External Download Link' : 'Download Movie Offline'}
              >
                <Download className={`w-4 h-4 ${movie.downloadType === 'external' ? 'text-amber-400' : 'text-cine-red'}`} />
                <span>Download</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* 2. EMBEDDED PRO Dramora STREAMING PLAYER */}
      <div ref={playerSectionRef} className="px-6 md:px-16 max-w-6xl mx-auto py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-3 h-8 rounded-full bg-cine-red" />
            <div>
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
                {isTrailer ? `Trailer: ${movie.title}` : `Stream 4K: ${movie.title}`}
              </h2>
              <p className="text-xs text-cine-muted">High-bitrate ultra streaming powered by Dramora Native Player</p>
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
        {!isTrailer && movie.servers && movie.servers.length > 1 && (
          <div className="bg-cine-surface border border-cine-border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Server className="w-4 h-4 text-cine-red" />
              <span>Available Streaming Servers:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {movie.servers.map((srv, idx) => (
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
              src={!isTrailer && movie.servers?.[selectedServerIdx]?.url ? movie.servers[selectedServerIdx].url : activeVideoUrl}
              servers={!isTrailer && movie.servers?.length > 0 ? movie.servers : [{ name: 'Server 1 (Primary 4K)', url: activeVideoUrl, quality: movie.quality || '4K UHD' }]}
              subtitles={movie.subtitles || []}
              title={movie.title}
              subtitle={isTrailer ? 'Official Trailer' : `${movie.quality || '4K UHD'} • Ultra HD`}
              poster={movie.backdropUrl || movie.posterUrl}
              introStart={movie.introStart}
              introEnd={movie.introEnd}
              outroStart={movie.outroStart}
              autoPlay={true}
              mediaId={!isTrailer ? movie._id : null}
              mediaType="movie"
              activeServerIndex={selectedServerIdx}
              onServerChange={(idx) => setSelectedServerIdx(idx)}
              onClose={() => setIsPlaying(false)}
            />
          </div>
        ) : (
          <div
            onClick={() => handleStartWatch(false)}
            className="relative w-full aspect-video rounded-3xl overflow-hidden border border-cine-border bg-cover bg-center cursor-pointer group shadow-2xl"
            style={{ backgroundImage: `url(${movie.backdropUrl || movie.posterUrl})` }}
          >
            <div className="absolute inset-0 bg-black/60 group-hover:bg-black/40 transition-colors flex flex-col items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-cine-red text-white flex items-center justify-center shadow-2xl glow-sapphire transform group-hover:scale-110 transition-transform">
                <Play className="w-9 h-9 fill-current ml-1" />
              </div>
              <span className="mt-4 text-sm font-black uppercase tracking-wider text-white drop-shadow">
                Click to Stream Now in 4K
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 3. SYNOPSIS & METADATA SECTION */}
      <div className="px-6 md:px-16 max-w-6xl mx-auto py-8 grid grid-cols-1 md:grid-cols-3 gap-10 border-t border-cine-border/60">
        {/* Left 2 Cols: Storyline */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-lg font-black uppercase tracking-wider text-white">Storyline</h3>
          <p className="text-sm md:text-base text-slate-300 leading-relaxed font-normal">
            {movie.description}
          </p>

          <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs font-semibold">
            <div className="bg-white/5 border border-cine-border/50 p-3 rounded-xl">
              <span className="text-cine-muted block mb-1">Release Year</span>
              <span className="text-white text-sm font-bold">{movie.releaseYear || 2024}</span>
            </div>
            <div className="bg-white/5 border border-cine-border/50 p-3 rounded-xl">
              <span className="text-cine-muted block mb-1">Total Views</span>
              <span className="text-white text-sm font-bold">{(movie.views || 1250).toLocaleString()}</span>
            </div>
            <div className="bg-white/5 border border-cine-border/50 p-3 rounded-xl">
              <span className="text-cine-muted block mb-1">Audio & Subtitles</span>
              <span className="text-white text-sm font-bold">Dolby Atmos • 5.1</span>
            </div>
          </div>
        </div>

        {/* Right Col: Poster Card preview */}
        <div className="bg-cine-surface border border-cine-border rounded-2xl p-4 flex flex-col items-center text-center">
          <img
            src={movie.posterUrl}
            alt={movie.title}
            className="w-44 aspect-[2/3] object-cover rounded-xl shadow-lg border border-white/10 mb-4"
          />
          <h4 className="text-base font-bold text-white">{movie.title}</h4>
          <span className="text-xs text-amber-400 font-bold mt-1">★ {movie.rating || 8.9} Rating</span>
        </div>
      </div>

      {/* 3.5 TOP CAST & ACTORS SECTION */}
      {movie.cast && movie.cast.length > 0 && (
        <div className="px-6 md:px-16 max-w-6xl mx-auto py-8 border-t border-cine-border/60">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-2.5 h-6 rounded-full bg-cine-red" />
              <h3 className="text-xl font-black text-white tracking-tight">Top Cast & Actors</h3>
            </div>
            <span className="text-xs text-cine-muted font-bold">{movie.cast.length} Actors</span>
          </div>

          <div className="flex items-center gap-5 overflow-x-auto pb-4 no-scrollbar">
            {movie.cast.map((actor, idx) => {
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

      {/* 4. COMMUNITY REVIEWS & RATINGS */}
      <div className="px-6 md:px-16 max-w-6xl mx-auto py-10 border-t border-cine-border/60 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-cine-red" />
            <h3 className="text-xl font-black text-white tracking-tight">
              Community Reviews & Ratings ({reviews.length})
            </h3>
          </div>
        </div>

        {/* Add Review Form */}
        {user ? (
          <form onSubmit={handleAddReview} className="bg-cine-surface border border-cine-border rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">
                Share your verdict as <span className="text-cine-red">{user.name}</span>:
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
                placeholder="Write your review or thoughts about this movie..."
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
            <p>Sign in to your Dramora account to rate and review this movie.</p>
            <Link to="/login" className="inline-block mt-3 bg-white/10 hover:bg-white/20 text-white font-bold px-5 py-2 rounded-full">
              Sign In Now
            </Link>
          </div>
        )}

        {/* Reviews Feed */}
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="text-xs text-cine-muted italic text-center py-6">
              No user reviews yet. Be the first to share your thoughts on this title!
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

      {/* 5. "MORE LIKE THIS" RECOMMENDATIONS */}
      {relatedMovies.length > 0 && (
        <div className="px-6 md:px-16 max-w-6xl mx-auto py-12 border-t border-cine-border/60 space-y-6">
          <h3 className="text-xl font-black text-white tracking-tight">More Like This</h3>
          <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 scrollbar-none">
            {relatedMovies.map((m) => (
              <MovieCard key={m._id} item={m} type="movie" className="w-36 sm:w-44 md:w-48 flex-shrink-0" />
            ))}
          </div>
        </div>
      )}

      {/* 6. SMART DOWNLOAD MODAL */}
      {showDownloadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-cine-surface border border-cine-border rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setShowDownloadModal(false)}
              className="absolute top-5 right-5 p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-cine-muted hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cine-red/20 border border-cine-red/40 flex items-center justify-center text-cine-red">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Download Movie</h3>
                <p className="text-xs text-cine-muted">Choose streaming quality for offline playback</p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                { name: '4K Ultra HD', resolution: '3840 x 2160', size: '~3.8 GB', quality: '4K' },
                { name: 'Full HD 1080p', resolution: '1920 x 1080', size: '~1.6 GB', quality: '1080p' },
                { name: 'Standard HD 720p', resolution: '1280 x 720', size: '~750 MB', quality: '720p' },
              ].map((opt, i) => (
                <div
                  key={i}
                  onClick={() => {
                    toast.success(`Starting download in ${opt.quality}...`, { icon: '📥' });
                    setShowDownloadModal(false);
                    const link = document.createElement('a');
                    link.href = movie.videoUrl;
                    link.download = `${movie.title}-${opt.quality}.mp4`;
                    link.target = '_blank';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="group p-3.5 rounded-2xl bg-white/5 hover:bg-cine-red/10 border border-white/10 hover:border-cine-red/50 transition-all flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black px-2 py-1 rounded bg-white/10 group-hover:bg-cine-red text-white transition-colors">
                      {opt.quality}
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-white group-hover:text-cine-red transition-colors">
                        {opt.name}
                      </h4>
                      <span className="text-[11px] text-cine-muted">{opt.resolution}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-white block">{opt.size}</span>
                    <span className="text-[10px] text-emerald-400 font-bold">Fast Speed</span>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-center text-cine-muted pt-1">
              Encrypted direct streams supported by Dramora High-Speed CDN
            </p>
          </div>
        </div>
      )}

      {/* 7. SOCIAL SHARE MODAL */}
      <ShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        title={movie?.title || 'Movie'}
        mediaType="Movie"
        posterUrl={movie?.posterUrl}
      />
    </div>
  );
}
