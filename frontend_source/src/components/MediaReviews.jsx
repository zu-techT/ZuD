import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, MessageSquare, Trash2, Send, LogIn } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function MediaReviews({ movieId, seriesId, title }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(9);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');

  const fetchReviews = async () => {
    try {
      const query = movieId ? `movieId=${movieId}` : `seriesId=${seriesId}`;
      const res = await api.getReviews(query);
      if (res.data) setReviews(res.data);
    } catch (err) {
      console.error('Failed to load reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [movieId, seriesId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      toast.error('Please write a comment before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        comment: comment.trim(),
        rating,
        ...(movieId ? { movieId } : { seriesId }),
      };
      const res = await api.addReview(payload);
      if (res.success && res.data) {
        setReviews([res.data, ...reviews]);
        setComment('');
        toast.success('Thank you! Your review has been posted.');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteReview(id);
      setReviews(reviews.filter((r) => r._id !== id));
      toast.success('Review removed.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete review.');
    }
  };

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + (r.rating || 0), 0) / reviews.length).toFixed(1)
      : null;

  return (
    <section className="mt-12 pt-8 border-t border-cine-border/60">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-cine-red" />
              Community Reviews & Discussion
            </h3>
            <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full font-bold text-slate-300">
              {reviews.length}
            </span>
          </div>
          <p className="text-xs text-cine-muted mt-1">
            Ratings and thoughts from verified Dramora members
          </p>
        </div>

        {avgRating && (
          <div className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 px-3.5 py-1.5 rounded-xl w-fit">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span className="text-sm font-black text-amber-300">{avgRating} / 10</span>
            <span className="text-[11px] text-amber-400/80 font-medium">Community Score</span>
          </div>
        )}
      </div>

      {/* Review Input Box */}
      <div className="bg-cine-surface/90 border border-cine-border rounded-2xl p-5 mb-8 shadow-xl">
        {user ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/5">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cine-red to-blue-600 flex items-center justify-center font-black text-xs text-white uppercase shadow-md">
                  {user.name ? user.name[0] : 'U'}
                </div>
                <div>
                  <span className="text-xs font-bold text-white block">{user.name}</span>
                  <span className="text-[10px] text-cine-muted">Reviewing: {title || 'this title'}</span>
                </div>
              </div>

              {/* Star Rating Selector (1-10) */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-300">Your Score:</span>
                <div className="flex items-center gap-1">
                  {[...Array(10)].map((_, i) => {
                    const starVal = i + 1;
                    const isFilled = (hoverRating || rating) >= starVal;
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setRating(starVal)}
                        onMouseEnter={() => setHoverRating(starVal)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-0.5 focus:outline-none transition-transform hover:scale-125"
                        title={`${starVal} / 10`}
                      >
                        <Star
                          className={`w-4 h-4 transition-colors ${
                            isFilled
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-600'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-black text-amber-400 min-w-[28px] text-center bg-white/5 px-2 py-0.5 rounded-md">
                  {hoverRating || rating}/10
                </span>
              </div>
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did you think of the story, cast, and direction? Keep it spoiler-free..."
              rows={3}
              maxLength={500}
              className="w-full bg-black/40 border border-cine-border rounded-xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cine-red transition-colors resize-none"
            />

            <div className="flex items-center justify-between text-xs text-cine-muted">
              <span>{comment.length} / 500 characters</span>
              <button
                type="submit"
                disabled={submitting || !comment.trim()}
                className="inline-flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold px-5 py-2 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-cine-red/20 cursor-pointer"
              >
                {submitting ? (
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Post Review
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left py-2">
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">Join the Dramora Conversation</h4>
              <p className="text-xs text-cine-muted">
                Sign in to your Dramora account to leave a score, write reviews, and share feedback.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 rounded-xl border border-white/15 transition-all shrink-0"
            >
              <LogIn className="w-3.5 h-3.5 text-cine-red" />
              Sign In to Review
            </Link>
          </div>
        )}
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <div className="w-8 h-8 border-3 border-cine-red border-t-transparent rounded-full animate-spin" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-10 bg-white/[0.02] border border-white/5 rounded-2xl space-y-2">
          <MessageSquare className="w-8 h-8 text-cine-muted/50 mx-auto" />
          <p className="text-sm font-bold text-slate-300">No reviews yet</p>
          <p className="text-xs text-cine-muted">Be the first verified viewer to share your thoughts!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => {
            const isOwner = user && (user._id === r.user?._id || user.id === r.user?._id);
            const isAdmin = user && user.role === 'admin';
            const reviewerName = r.user?.name || 'Dramora Fan';
            const initial = reviewerName[0] || 'U';
            const dateStr = new Date(r.createdAt).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            });

            return (
              <div
                key={r._id}
                className="bg-cine-surface/60 hover:bg-cine-surface border border-cine-border/70 rounded-2xl p-4 transition-colors space-y-2.5 group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    {r.user?.avatar ? (
                      <img
                        src={r.user.avatar}
                        alt={reviewerName}
                        className="w-8 h-8 rounded-full object-cover border border-white/10"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-xs font-bold text-white uppercase">
                        {initial}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{reviewerName}</span>
                        <div className="flex items-center gap-1 bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 rounded text-[10px] font-black text-amber-300">
                          <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                          <span>{r.rating || 8}/10</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-cine-muted block">{dateStr}</span>
                    </div>
                  </div>

                  {(isOwner || isAdmin) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(r._id)}
                      className="text-cine-muted hover:text-cine-red p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer opacity-80 group-hover:opacity-100"
                      title="Delete Review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line pl-10">
                  {r.comment}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
