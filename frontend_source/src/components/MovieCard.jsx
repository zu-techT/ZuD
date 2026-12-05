import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Star } from 'lucide-react';

export default function MovieCard({ item, type = 'movie', className = '', ranking = null }) {
  const navigate = useNavigate();

  const handleClick = () => {
    let slugMode = 'slug';
    try {
      const cached = localStorage.getItem('dramora_settings');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.urlSlugMode) slugMode = parsed.urlSlugMode;
      }
    } catch {
      // Fallback to default slug mode
    }

    const targetKey = slugMode === 'id' ? item._id : (item.slug || item._id);
    navigate(`/${type === 'series' ? 'series' : 'movie'}/${targetKey}`);
  };

  return (
    <div
      onClick={handleClick}
      className={`group relative w-full bg-cine-card rounded-xl overflow-hidden border border-cine-border hover:border-cine-red/50 hover:shadow-2xl hover:shadow-cine-red/20 transition-all duration-300 transform hover:-translate-y-1.5 cursor-pointer ${className}`}
    >
      {/* Poster */}
      <div className="relative aspect-[2/3] w-full bg-slate-900 overflow-hidden">
        <img
          src={item.posterUrl}
          alt={item.title}
          loading="lazy"
          decoding="async"
          width="500"
          height="750"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Rating Badge */}
        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-md px-1.5 sm:px-2 py-0.5 rounded-md flex items-center gap-1 text-[10px] sm:text-[11px] font-black text-amber-400 border border-white/10 shadow-sm">
          <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-amber-400" />
          <span>{item.rating ? Number(item.rating).toFixed(1) : 'N/A'}</span>
        </div>

        {/* Top 10 Ranking Badge */}
        {ranking && (
          <div className="absolute bottom-1 left-2 select-none pointer-events-none z-10 flex items-baseline">
            <span
              className="text-4xl sm:text-5xl font-black italic tracking-tighter drop-shadow-2xl"
              style={{
                WebkitTextStroke: '1.5px rgba(255, 255, 255, 0.8)',
                color: 'transparent',
                background: 'linear-gradient(180deg, #FFFFFF 20%, #E50914 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              #{ranking}
            </span>
          </div>
        )}

        {/* Hover Overlay with Play Button */}
        <div className="absolute inset-0 bg-gradient-to-t from-cine-dark via-cine-dark/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-cine-red text-white flex items-center justify-center shadow-lg glow-sapphire transform scale-75 group-hover:scale-100 transition-transform">
            <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current ml-0.5" />
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="p-2.5 sm:p-3">
        <h4 className="font-bold text-xs sm:text-sm truncate text-white group-hover:text-cine-red transition-colors" title={item.title}>
          {item.title}
        </h4>
        <div className="flex items-center justify-between text-[11px] sm:text-xs text-cine-muted mt-1 font-medium">
          <span>{item.releaseYear || ''}</span>
          <span className="truncate max-w-[50%] text-right">{type === 'series' ? `${item.totalSeasons || 1} Season` : (item.duration ? `${item.duration} min` : '')}</span>
        </div>
      </div>
    </div>
  );
}
