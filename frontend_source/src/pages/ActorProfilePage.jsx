import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Film, Tv, User, Clapperboard, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import MovieCard from '../components/MovieCard';

export default function ActorProfilePage() {
  const { name } = useParams();
  const decodedName = decodeURIComponent(name || '');
  const navigate = useNavigate();

  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [actorAvatar, setActorAvatar] = useState('');

  const fetchActorWorks = async () => {
    try {
      setLoading(true);
      const [moviesRes, seriesRes] = await Promise.all([
        api.getMovies(`actor=${encodeURIComponent(decodedName)}`).catch(() => ({ data: [] })),
        api.getSeries(`actor=${encodeURIComponent(decodedName)}`).catch(() => ({ data: [] })),
      ]);

      const foundMovies = moviesRes.data || [];
      const foundSeries = seriesRes.data || [];

      setMovies(foundMovies);
      setSeries(foundSeries);

      let avatar = '';
      for (const m of [...foundMovies, ...foundSeries]) {
        if (Array.isArray(m.cast)) {
          const matched = m.cast.find(
            (c) => c.name && c.name.toLowerCase() === decodedName.toLowerCase()
          );
          if (matched && matched.profileUrl) {
            avatar = matched.profileUrl;
            break;
          }
        }
      }
      setActorAvatar(avatar);
    } catch (err) {
      console.error('Error fetching actor works:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = `${decodedName} - Dramora Cast`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    fetchActorWorks();
  }, [decodedName]);

  const totalTitles = movies.length + series.length;
  const filteredItems = [
    ...(activeTab === 'all' || activeTab === 'movies' ? movies.map((m) => ({ ...m, _type: 'movie' })) : []),
    ...(activeTab === 'all' || activeTab === 'series' ? series.map((s) => ({ ...s, _type: 'series' })) : []),
  ];

  return (
    <div className="min-h-screen bg-cine-dark text-white pt-24 pb-16 px-4 md:px-12">
      <div className="max-w-7xl mx-auto mb-8">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white text-xs font-bold px-4 py-2 rounded-full border border-white/10 backdrop-blur-md transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      </div>

      <div className="max-w-7xl mx-auto bg-gradient-to-br from-cine-surface/90 via-cine-surface to-black border border-cine-border rounded-3xl p-6 md:p-10 shadow-2xl relative overflow-hidden mb-12">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-cine-red/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8">
          <div className="relative w-36 h-36 md:w-44 md:h-44 rounded-full overflow-hidden border-4 border-cine-red shadow-2xl glow-sapphire flex-shrink-0 bg-zinc-800">
            {actorAvatar ? (
              <img
                src={actorAvatar}
                alt={decodedName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src =
                    '/uploads/images/avatars/avatar-1.svg';
                }}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-zinc-800 text-cine-muted">
                <User className="w-16 h-16" />
              </div>
            )}
          </div>

          <div className="flex-1 text-center md:text-left space-y-4">
            <div className="inline-flex items-center gap-1.5 bg-cine-red/20 border border-cine-red/30 text-cine-red px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider">
              <CheckCircle2 className="w-3 h-3" /> Dramora Verified Artist
            </div>

            <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">
              {decodedName}
            </h1>

            <p className="text-sm md:text-base text-zinc-400 max-w-2xl leading-relaxed">
              Explore the complete filmography and catalog of <strong className="text-white">{decodedName}</strong> streaming on Dramora in Ultra HD.
            </p>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
              <div className="bg-white/5 border border-cine-border px-4 py-2 rounded-xl flex items-center gap-2">
                <Clapperboard className="w-4 h-4 text-cine-red" />
                <span className="text-xs font-bold text-white">{totalTitles} Titles Available</span>
              </div>
              <div className="bg-white/5 border border-cine-border px-4 py-2 rounded-xl flex items-center gap-2">
                <Film className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-white">{movies.length} Movies</span>
              </div>
              <div className="bg-white/5 border border-cine-border px-4 py-2 rounded-xl flex items-center gap-2">
                <Tv className="w-4 h-4 text-blue-400" />
                <span className="text-xs font-bold text-white">{series.length} TV Series</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-cine-border/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-8 rounded-full bg-cine-red" />
            <h2 className="text-2xl font-black text-white tracking-tight">
              Filmography ({filteredItems.length})
            </h2>
          </div>

          <div className="flex items-center bg-white/5 p-1 rounded-xl border border-cine-border">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-cine-red text-white shadow glow-sapphire'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              All ({totalTitles})
            </button>
            <button
              onClick={() => setActiveTab('movies')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'movies'
                  ? 'bg-cine-red text-white shadow glow-sapphire'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Movies ({movies.length})
            </button>
            <button
              onClick={() => setActiveTab('series')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'series'
                  ? 'bg-cine-red text-white shadow glow-sapphire'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              TV Shows ({series.length})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-12 h-12 border-4 border-cine-red/30 border-t-cine-red rounded-full animate-spin mb-4" />
            <span className="text-sm font-bold text-zinc-400">Loading {decodedName}'s Filmography...</span>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-cine-surface border border-cine-border rounded-3xl p-12 text-center space-y-4">
            <Film className="w-12 h-12 text-cine-muted mx-auto" />
            <h3 className="text-lg font-bold text-white">No titles found for {decodedName}</h3>
            <p className="text-xs text-cine-muted max-w-md mx-auto">
              We couldn't find any additional titles starring this artist in the current catalog.
            </p>
            <Link
              to="/"
              className="inline-block bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-6 py-2.5 rounded-full shadow glow-sapphire transition-all"
            >
              Browse Full Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {filteredItems.map((item) => (
              <MovieCard
                key={item._id}
                item={item}
                type={item._type}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
