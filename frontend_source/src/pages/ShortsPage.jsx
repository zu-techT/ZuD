import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Play } from 'lucide-react';

export default function ShortsPage() {
  const [dramas, setDramas] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDramas = async () => {
      try {
        const res = await api.getShortDramas();
        const dramasData = res.data || res || [];
        setDramas(dramasData);
      } catch (err) {
        console.error('Failed to load short dramas:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDramas();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-cine-dark">
      <main className="flex-1 pt-24 px-6 md:px-12 pb-12">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-white mb-2">Short Dramas</h1>
          <p className="text-cine-muted">Binge-watch our exclusive short-form series.</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cine-red"></div>
          </div>
        ) : dramas.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <h2 className="text-xl font-bold text-white mb-2">No Short Dramas Available</h2>
            <p className="text-cine-muted">Check back later for new exclusive content.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
            {dramas.map((drama) => (
              <div 
                key={drama._id} 
                onClick={() => navigate(`/shorts/${drama._id}`)}
                className="group relative cursor-pointer flex flex-col gap-2 rounded-xl"
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-white/10 shadow-lg">
                  <img 
                    src={drama.posterUrl} 
                    alt={drama.title} 
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    loading="lazy"
                  />
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-80 transition-opacity group-hover:opacity-100" />
                  
                  {/* Play Button overlay on hover */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="w-12 h-12 rounded-full bg-cine-red/90 flex items-center justify-center shadow-xl shadow-red-500/20 backdrop-blur-sm">
                      <Play className="w-6 h-6 text-white ml-1" />
                    </div>
                  </div>

                  {/* Badges */}
                  <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                    {drama.isPremium && (
                      <span className="bg-amber-500 text-black text-[10px] font-black px-2 py-0.5 rounded-full uppercase shadow-md">
                        Premium
                      </span>
                    )}
                    <span className="bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-2 py-0.5 rounded-md border border-white/10">
                      {drama.episodes?.length || 0} Ep
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-cine-red transition-colors line-clamp-1">
                    {drama.title}
                  </h3>
                  {drama.description && (
                    <p className="text-xs text-cine-muted line-clamp-2 mt-1">
                      {drama.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
