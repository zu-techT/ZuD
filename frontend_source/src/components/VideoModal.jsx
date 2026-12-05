import React, { useState, useEffect } from 'react';
import { X, Play, Star, Calendar, Clock, Film, Radio, Send, Trash2, MessageSquare } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import DramoraPlayer from './DramoraPlayer';

export default function VideoModal({ item, type, onClose }) {
  const { user } = useAuth();
  const [seriesData, setSeriesData] = useState(null);
  const [currentVideoUrl, setCurrentVideoUrl] = useState(item?.videoUrl || item?.streamUrl || '');
  const [currentTitle, setCurrentTitle] = useState(item?.title || '');
  const [loading, setLoading] = useState(type === 'series');

  // Reviews State
  const [reviews, setReviews] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [newRating, setNewRating] = useState(9);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!item) return;

    if (type === 'movie' && item._id) {
      api.trackMovieView(item._id).catch(err => console.log('View tracking error:', err));
    } else if (type === 'series' && item._id) {
      api.trackSeriesView(item._id).catch(err => console.log('View tracking error:', err));
    }

    if (type === 'series') {
      const fetchSeries = async () => {
        try {
          const res = await api.getSeriesById(item._id);
          setSeriesData(res.data);
          if (res.data?.episodes?.length > 0) {
            setCurrentVideoUrl(res.data.episodes[0].videoUrl);
            setCurrentTitle(`${res.data.title} - E1: ${res.data.episodes[0].title}`);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      };
      fetchSeries();
    } else {
      setCurrentVideoUrl(item.videoUrl);
      setCurrentTitle(item.title);
      setLoading(false);
    }

    // Load reviews for movies/series
    if (item._id) {
      loadReviews();
    }
  }, [item, type]);

  const loadReviews = async () => {
    try {
      const queryParam = type === 'movie' ? `movieId=${item._id}` : `seriesId=${item._id}`;
      const res = await api.getReviews(queryParam);
      setReviews(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSubmittingReview(true);
    try {
      await api.addReview({
        movieId: type === 'movie' ? item._id : undefined,
        seriesId: type === 'series' ? item._id : undefined,
        comment: newComment,
        rating: Number(newRating),
      });
      setNewComment('');
      toast.success('Review posted successfully!');
      loadReviews();
    } catch (err) {
      toast.error(err.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await api.deleteReview(reviewId);
      toast.success('Review deleted');
      loadReviews();
    } catch (err) {
      toast.error(err.message || 'Failed to delete review');
    }
  };

  const isYouTube = (url) => url?.includes('youtube.com') || url?.includes('youtu.be');
  const getEmbedUrl = (url) => {
    if (!url) return '';
    if (url.includes('watch?v=')) {
      return url.replace('watch?v=', 'embed/') + '?autoplay=1';
    }
    if (url.includes('youtu.be/')) {
      return url.replace('youtu.be/', 'youtube.com/embed/') + '?autoplay=1';
    }
    return url;
  };

  useEffect(() => {
    if (!item) return;

    // Attempt auto-fullscreen and landscape orientation on mobile devices
    const attemptFullscreen = async () => {
      try {
        const isMobile = window.innerWidth <= 768;
        if (isMobile) {
          const docEl = document.documentElement;
          if (docEl.requestFullscreen) {
            await docEl.requestFullscreen();
          } else if (docEl.webkitRequestFullscreen) {
            await docEl.webkitRequestFullscreen();
          }

          if (window.screen && window.screen.orientation && window.screen.orientation.lock) {
            await window.screen.orientation.lock('landscape');
          }
        }
      } catch (err) {
        console.log('Fullscreen/Orientation auto-lock prevented by browser', err);
      }
    };
    
    // Call it with a slight delay to allow modal rendering
    const timer = setTimeout(attemptFullscreen, 100);

    // Cleanup when closing
    return () => {
      clearTimeout(timer);
      try {
        if (document.fullscreenElement) {
          if (document.exitFullscreen) document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        }
        if (window.screen && window.screen.orientation && window.screen.orientation.unlock) {
          window.screen.orientation.unlock();
        }
      } catch (e) {
        console.log(e);
      }
    };
  }, [item]);

  if (!item) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black md:bg-black/85 backdrop-blur-xl flex items-center justify-center md:p-6 animate-in fade-in duration-200">
      <div className="relative w-full h-full md:h-auto md:max-w-4xl bg-black md:bg-cine-surface md:border border-cine-border md:rounded-2xl overflow-hidden shadow-2xl flex flex-col md:max-h-[94vh]">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-30 w-9 h-9 rounded-full bg-black/70 hover:bg-cine-red text-white flex items-center justify-center border border-white/10 transition-colors shadow-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Video Player Container */}
        <div className="relative w-full aspect-video md:aspect-video bg-black flex-shrink-0 flex items-center justify-center">
          {loading ? (
            <div className="absolute inset-0 flex items-center justify-center text-cine-muted">
              Loading Player...
            </div>
          ) : (
            <DramoraPlayer
              src={currentVideoUrl}
              servers={item?.servers?.length > 0 ? item.servers : [{ name: 'Server 1 (Primary 4K)', url: currentVideoUrl, quality: item?.quality || '4K UHD' }]}
              subtitles={item?.subtitles || []}
              title={currentTitle}
              subtitle={[item?.quality, item?.releaseYear].filter(Boolean).join(' • ')}
              poster={item?.backdropUrl || item?.posterUrl}
              autoPlay={true}
              onClose={onClose}
            />
          )}
        </div>

        {/* Info & Details */}
        <div className="p-4 md:p-6 overflow-y-auto flex-1 space-y-6 bg-cine-surface">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white mb-2">{currentTitle}</h2>
            
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-cine-muted mb-3">
              <div className="flex items-center gap-1 text-amber-400">
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>{item.rating ? item.rating.toFixed(1) : 'N/A'}</span>
              </div>
              {item.releaseYear && (
                <div className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{item.releaseYear}</span>
                </div>
              )}
              <div className="bg-white/10 text-white px-2 py-0.5 rounded text-[11px]">
                {item.quality || '4K UHD'}
              </div>
              <div className="bg-white/10 text-white px-2 py-0.5 rounded text-[11px]">
                {item.ageRating || 'PG-13'}
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {item.description}
            </p>
          </div>

          {/* Series Episodes Selection */}
          {type === 'series' && seriesData?.episodes && (
            <div className="border-t border-cine-border pt-5">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Episodes</h3>
              <div className="flex flex-col gap-2">
                {seriesData.episodes.map((ep) => (
                  <div
                    key={ep._id}
                    onClick={() => {
                      setCurrentVideoUrl(ep.videoUrl);
                      setCurrentTitle(`${seriesData.title} - E${ep.episodeNumber}: ${ep.title}`);
                    }}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                      currentVideoUrl === ep.videoUrl
                        ? 'bg-cine-red/15 border-cine-red text-white'
                        : 'bg-white/5 border-cine-border/50 text-cine-muted hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 text-center font-bold text-cine-red text-sm">
                        E{ep.episodeNumber}
                      </span>
                      <div>
                        <p className="text-xs md:text-sm font-semibold text-white">{ep.title}</p>
                        <p className="text-[11px] text-cine-muted">{ep.duration || 45} mins</p>
                      </div>
                    </div>
                    <button className="flex items-center gap-1 px-3 py-1 rounded-full bg-cine-red text-white text-xs font-semibold glow-sapphire cursor-pointer">
                      <Play className="w-3 h-3 fill-current" /> Play
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* User Reviews & Ratings Section */}
          {(
            <div className="border-t border-cine-border pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-cine-red" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Community Reviews ({reviews.length})
                  </h3>
                </div>
              </div>

              {/* Add Review Form */}
              {user ? (
                <form onSubmit={handleAddReview} className="bg-white/5 p-4 rounded-xl border border-cine-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Leave your review as <span className="text-cine-red">{user.name}</span>:</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-cine-muted">Rating:</span>
                      <select
                        value={newRating}
                        onChange={(e) => setNewRating(e.target.value)}
                        className="bg-cine-dark border border-cine-border rounded-lg text-xs text-amber-400 font-bold px-2 py-1 outline-none"
                      >
                        {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((r) => (
                          <option key={r} value={r}>★ {r}/10</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="What did you think of this title?"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      className="flex-1 bg-cine-dark border border-cine-border rounded-xl px-4 py-2 text-xs md:text-sm text-white outline-none focus:border-cine-red"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="bg-cine-red hover:bg-red-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow glow-sapphire cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Post
                    </button>
                  </div>
                </form>
              ) : (
                <div className="bg-white/5 p-3 rounded-xl border border-cine-border/60 text-xs text-cine-muted text-center">
                  Sign in to post a review and rate this title.
                </div>
              )}

              {/* Reviews List */}
              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {reviews.length === 0 ? (
                  <p className="text-xs text-cine-muted italic text-center py-2">No reviews yet. Be the first to share your thoughts!</p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev._id} className="bg-white/5 border border-cine-border/50 p-3 rounded-xl flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <img
                          src={rev.user?.avatar || '/uploads/images/avatars/avatar-1.svg'}
                          alt={rev.user?.name || 'User'}
                          className="w-8 h-8 rounded-full object-cover mt-0.5 border border-white/10"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white">{rev.user?.name || 'Dramora Fan'}</span>
                            <span className="flex items-center gap-0.5 text-amber-400 text-[10px] font-bold">
                              <Star className="w-3 h-3 fill-current" /> {rev.rating}/10
                            </span>
                            <span className="text-[10px] text-cine-muted">
                              {new Date(rev.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{rev.comment}</p>
                        </div>
                      </div>

                      {(user?.id === rev.user?._id || user?.role === 'admin') && (
                        <button
                          onClick={() => handleDeleteReview(rev._id)}
                          className="text-cine-muted hover:text-red-400 p-1 transition-colors cursor-pointer"
                          title="Delete review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
