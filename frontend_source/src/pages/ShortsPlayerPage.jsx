import React, { useState, useEffect, useRef } from 'react';
import { api, getUser } from '../services/api';
import { Play, Pause, Volume2, VolumeX, Heart, Share2, MessageCircle, ChevronLeft, ListVideo, X, Lock } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import PlansModal from '../components/PlansModal';

function VideoPlayer({ episode, drama, isActive, onOpenEpisodes }) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  // Interactions
  const [isLiked, setIsLiked] = useState(() => {
    return localStorage.getItem(`liked_episode_${episode._id}`) === 'true';
  });
  const [likesCount, setLikesCount] = useState(episode.likes || 12);
  
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [watchlistId, setWatchlistId] = useState(null);

  useEffect(() => {
    if (isActive) {
      videoRef.current?.play().catch(e => console.log('Auto-play prevented:', e));
      setIsPlaying(true);
      // Check Watchlist
      api.checkInWatchlist({ shortDramaId: drama._id }).then(res => {
        setIsInWatchlist(res.data.isInWatchlist);
        setWatchlistId(res.data.watchlistId);
      }).catch(err => console.log('Watchlist check err:', err));
    } else {
      videoRef.current?.pause();
      setIsPlaying(false);
    }
  }, [isActive, drama._id]);

  const togglePlay = () => {
    if (isPlaying) {
      videoRef.current?.pause();
    } else {
      videoRef.current?.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    setIsMuted(!isMuted);
  };

  const handleLike = async (e) => {
    e.stopPropagation();
    const newLikedState = !isLiked;
    setIsLiked(newLikedState);
    setLikesCount(prev => newLikedState ? prev + 1 : prev - 1);
    localStorage.setItem(`liked_episode_${episode._id}`, newLikedState);
    try {
      await api.likeShortDramaEpisode(drama._id, episode._id, newLikedState);
    } catch (err) {
      console.log('Error liking episode:', err);
    }
  };

  const handleWatchlist = async (e) => {
    e.stopPropagation();
    try {
      if (isInWatchlist && watchlistId) {
        await api.removeFromWatchlist(watchlistId);
        setIsInWatchlist(false);
        setWatchlistId(null);
      } else {
        const res = await api.addToWatchlist({ itemType: 'short_drama', shortDramaId: drama._id });
        setIsInWatchlist(true);
        setWatchlistId(res.data.data._id);
      }
    } catch (err) {
      console.log('Error updating watchlist:', err);
    }
  };

  const handleShare = async (e) => {
    e.stopPropagation();
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${drama.title} - Ep ${episode.episodeNumber}`,
          text: `Watch ${drama.title} Episode ${episode.episodeNumber} on Dramora!`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      console.log('Error sharing:', err);
    }
  };

  const handleComment = (e) => {
    e.stopPropagation();
    alert("Comments are currently disabled.");
  };

  return (
    <div className="relative w-full h-full snap-start bg-black flex justify-center items-center overflow-hidden">
      {/* Video Element */}
      <video
        ref={videoRef}
        src={episode.videoUrl}
        loop
        muted={isMuted}
        playsInline
        onClick={togglePlay}
        className="absolute inset-0 w-full h-full object-cover cursor-pointer"
        poster={drama.posterUrl}
      />
      
      {/* Play/Pause Overlay Indicator */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-black/20">
          <Play className="w-16 h-16 text-white/70 fill-current" />
        </div>
      )}

      {/* Right Sidebar Actions */}
      <div className="absolute right-4 bottom-24 flex flex-col items-center gap-5 z-10 pointer-events-auto">
        <button onClick={handleLike} className="flex flex-col items-center gap-1 group cursor-pointer transition-transform hover:scale-110">
          <Heart className={`w-7 h-7 drop-shadow-md ${isLiked ? 'text-[#ff2a54] fill-[#ff2a54]' : 'text-white'}`} />
          <span className="text-[11px] font-bold drop-shadow-md text-white">Like</span>
        </button>
        <button onClick={handleWatchlist} className="flex flex-col items-center gap-1 group cursor-pointer transition-transform hover:scale-110">
          <Heart className={`w-7 h-7 drop-shadow-md hidden`} /> 
          {/* We'll use a Plus/Check icon for watchlist */}
          {isInWatchlist ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#ff2a54] drop-shadow-md"><polyline points="20 6 9 17 4 12"></polyline></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white drop-shadow-md"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          )}
          <span className="text-[11px] font-bold drop-shadow-md text-white">My List</span>
        </button>
        <button onClick={handleComment} className="flex flex-col items-center gap-1 group text-white cursor-pointer transition-transform hover:scale-110">
          <MessageCircle className="w-7 h-7 drop-shadow-md" />
          <span className="text-[11px] font-bold drop-shadow-md">Comment</span>
        </button>
        <button onClick={handleShare} className="flex flex-col items-center gap-1 group text-white cursor-pointer transition-transform hover:scale-110">
          <Share2 className="w-7 h-7 drop-shadow-md" />
          <span className="text-[11px] font-bold drop-shadow-md">Share</span>
        </button>
        <button onClick={(e) => { e.stopPropagation(); onOpenEpisodes(); }} className="flex flex-col items-center gap-1 group text-white mt-2 cursor-pointer transition-transform hover:scale-110">
          <ListVideo className="w-7 h-7 drop-shadow-md" />
          <span className="text-[11px] font-bold drop-shadow-md">Episodes</span>
        </button>
      </div>

      {/* Bottom Info Section */}
      <div className="absolute left-0 bottom-0 w-full p-4 pb-20 md:pb-8 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none z-10 flex items-end justify-between">
        <div className="max-w-[75%]">
          <h2 className="text-white text-[15px] font-medium drop-shadow-md">{drama.title}</h2>
          <p className="text-white font-bold text-[15px] mb-1 drop-shadow-md">
            Ep. {episode.episodeNumber}: {episode.title}
          </p>
        </div>
        <button onClick={toggleMute} className="pointer-events-auto flex items-center justify-center p-2 rounded-full bg-black/40 backdrop-blur-sm text-white cursor-pointer hover:bg-white/20 transition-colors">
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>
    </div>
  );
}

export default function ShortsPlayerPage() {
  const [feed, setFeed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isEpisodesOpen, setIsEpisodesOpen] = useState(false);
  const [episodesTab, setEpisodesTab] = useState(0);
  const [isPlansOpen, setIsPlansOpen] = useState(false);
  const scrollRef = useRef(null);
  const navigate = useNavigate();
  const { id } = useParams();
  
  const user = getUser();
  const isVip = user?.isVip;

  useEffect(() => {
    const fetchDrama = async () => {
      try {
        const res = await api.getShortDramaById(id);
        const drama = res.data || res;
        let flattened = [];
        
        if (drama && drama.episodes && drama.episodes.length > 0) {
          drama.episodes.forEach(ep => {
            flattened.push({ episode: ep, drama });
          });
        }
        
        setFeed(flattened);
      } catch (err) {
        console.error('Failed to load short drama:', err);
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchDrama();
  }, [id]);

  const handleScroll = (e) => {
    const container = e.target;
    const index = Math.round(container.scrollTop / container.clientHeight);
    if (index !== activeIndex) {
      setActiveIndex(index);
    }
  };

  const jumpToEpisode = (index) => {
    setIsEpisodesOpen(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: index * scrollRef.current.clientHeight,
        behavior: 'smooth'
      });
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cine-red"></div>
      </div>
    );
  }

  if (feed.length === 0) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50">
        <p className="text-white font-bold mb-4">No Short Dramas Available</p>
        <button onClick={() => navigate('/')} className="px-4 py-2 bg-cine-red text-white rounded-lg font-bold">
          Back to Home
        </button>
      </div>
    );
  }

  const drama = feed[0].drama;

  return (
    <div className="fixed inset-0 bg-black z-[100] flex justify-center overflow-hidden">
      <PlansModal isOpen={isPlansOpen} onClose={() => setIsPlansOpen(false)} />
      
      {/* Top Navigation Overlay */}
      <div className="absolute top-4 left-4 z-20 flex items-center gap-2">
        <button 
          onClick={() => navigate(-1)} 
          className="p-2 bg-black/30 text-white rounded-full backdrop-blur-sm hover:bg-white/20 transition cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      </div>

      {/* Video Feed Container */}
      <div 
        ref={scrollRef}
        className="relative w-full h-[100dvh] md:max-w-[450px] overflow-y-scroll snap-y snap-mandatory scroll-smooth hide-scrollbar bg-black"
        onScroll={handleScroll}
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <style>{`
          .hide-scrollbar::-webkit-scrollbar {
            display: none;
          }
          @keyframes slideUp {
            from { transform: translateY(100%); }
            to { transform: translateY(0); }
          }
          .animate-slide-up {
            animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
        `}</style>
        
        {feed.map((item, idx) => (
          <VideoPlayer 
            key={`${item.drama._id}-${item.episode._id}`} 
            episode={item.episode} 
            drama={item.drama} 
            isActive={idx === activeIndex}
            onOpenEpisodes={() => setIsEpisodesOpen(true)}
          />
        ))}
      </div>

      {/* Episodes Drawer Overlay */}
      {isEpisodesOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-black/60 z-30 transition-opacity" 
            onClick={() => setIsEpisodesOpen(false)}
          />
          {/* Drawer */}
          <div className="absolute inset-x-0 bottom-0 h-[65dvh] bg-[#111115] rounded-t-3xl z-40 flex flex-col overflow-hidden animate-slide-up shadow-[0_-10px_40px_rgba(0,0,0,0.5)] md:max-w-[450px] md:mx-auto border-t border-white/5">
            <div className="w-12 h-1.5 bg-white/20 rounded-full mx-auto mt-3 mb-2" />
            
            <div className="flex items-center justify-between px-5 py-3">
              <h3 className="text-white font-black text-lg tracking-wide uppercase">Episodes</h3>
              <button onClick={() => setIsEpisodesOpen(false)} className="text-white hover:text-cine-red p-1 cursor-pointer transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Pagination Tabs */}
            {Math.ceil(feed.length / 30) > 1 && (
              <div className="px-5 pb-4 flex flex-wrap gap-2">
                {Array.from({ length: Math.ceil(feed.length / 30) }).map((_, i) => {
                  const startEp = i * 30 + 1;
                  const endEp = Math.min((i + 1) * 30, feed.length);
                  const isActive = episodesTab === i;
                  return (
                    <button
                      key={i}
                      onClick={() => setEpisodesTab(i)}
                      className={`px-4 py-1.5 rounded-lg text-[13px] font-black cursor-pointer transition-colors ${
                        isActive 
                          ? 'bg-[#ff2a54] text-white shadow-md' 
                          : 'bg-[#2a2a36] text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {startEp}/{endEp}
                    </button>
                  );
                })}
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto px-5 pb-8">
              <div className="grid grid-cols-5 gap-3">
                {feed.slice(episodesTab * 30, (episodesTab + 1) * 30).map((item, localIdx) => {
                  const globalIdx = (episodesTab * 30) + localIdx;
                  const epNum = item.episode.episodeNumber;
                  // If freeEpisodesCount is defined, use it, else default to 3. (0 means all locked)
                  const freeCount = item.drama.freeEpisodesCount !== undefined ? item.drama.freeEpisodesCount : 3;
                  const isLocked = !isVip && epNum > freeCount;
                  const isCurrent = globalIdx === activeIndex;
                  
                  return (
                    <button 
                      key={globalIdx} 
                      onClick={() => {
                        if (isLocked) {
                          setIsPlansOpen(true);
                          return;
                        }
                        jumpToEpisode(globalIdx);
                      }}
                      className={`relative flex flex-col items-center justify-center aspect-square rounded-2xl transition-all cursor-pointer ${
                        isCurrent 
                          ? 'bg-[#ff2a54] text-white shadow-md' 
                          : 'bg-[#21212b] text-slate-300 hover:bg-white/10'
                      } ${isLocked && !isCurrent ? 'opacity-80' : ''}`}
                    >
                      {isLocked ? (
                        <>
                          <Lock className="w-3.5 h-3.5 mb-0.5" />
                          <span className="text-[12px] font-black leading-none">{epNum}</span>
                        </>
                      ) : (
                        <span className="text-[15px] font-black">{epNum}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
