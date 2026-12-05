import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, Bookmark, Crown, User, Smartphone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitialSettings } from '../services/api';

export default function MobileBottomNav({ onOpenPlans, settings }) {
  const effectiveSettings = settings || getInitialSettings();
  const isShortDramasEnabled = effectiveSettings ? effectiveSettings.isShortDramasEnabled !== false : false;
  const location = useLocation();
  const { user, activeProfile } = useAuth();
  
  const isActive = (path) => location.pathname === path;

  // Do not show bottom nav in admin area or shorts player (which has its own immersive UI)
  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/shorts/')) {
    return null;
  }

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0a0a0a]/95 backdrop-blur-xl border-t border-white/5 pb-safe pt-2">
      <div className="flex items-center justify-around px-2 pb-2">
        {/* 1. Home */}
        <Link 
          to="/"
          className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition-all ${
            isActive('/') ? 'text-white font-black scale-105' : 'text-cine-muted hover:text-white'
          }`}
        >
          <Home className={`w-5 h-5 ${isActive('/') ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span className="text-[10px] tracking-tight">Home</span>
        </Link>
        
        {/* 2. Explore / Browse */}
        <Link 
          to="/browse"
          className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition-all ${
            isActive('/browse') ? 'text-white font-black scale-105' : 'text-cine-muted hover:text-white'
          }`}
        >
          <Compass className={`w-5 h-5 ${isActive('/browse') ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span className="text-[10px] tracking-tight">Explore</span>
        </Link>
        
        {/* 3. Shorts (Conditional) */}
        {isShortDramasEnabled && (
          <Link
            to="/shorts"
            className={`flex flex-col items-center gap-1 py-1 px-2 rounded-xl transition-all ${
              isActive('/shorts') ? 'text-cine-red font-black scale-105' : 'text-cine-muted hover:text-white'
            }`}
          >
            <Smartphone className={`w-5 h-5 ${isActive('/shorts') ? 'stroke-[2.5]' : 'stroke-2'}`} />
            <span className="text-[10px] tracking-tight">Shorts</span>
          </Link>
        )}

      {/* 4. Watchlist */}
      <Link
        to="/watchlist"
        className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
          isActive('/watchlist') ? 'text-cine-red font-black scale-105' : 'text-cine-muted hover:text-white'
        }`}
      >
        <Bookmark className={`w-5 h-5 ${isActive('/watchlist') ? 'stroke-[2.5]' : 'stroke-2'}`} />
        <span className="text-[10px] tracking-tight">Watchlist</span>
      </Link>

      {/* 5. VIP Plans / Account */}
      {user ? (
        <button
          type="button"
          onClick={onOpenPlans}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all text-amber-400 hover:text-amber-300 cursor-pointer"
        >
          <Crown className="w-5 h-5 fill-current" />
          <span className="text-[10px] font-bold tracking-tight">VIP</span>
        </button>
      ) : (
        <Link
          to="/login"
          className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition-all ${
            isActive('/login') ? 'text-cine-red font-black scale-105' : 'text-cine-muted hover:text-white'
          }`}
        >
          <User className={`w-5 h-5 ${isActive('/login') ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span className="text-[10px] tracking-tight">Sign In</span>
        </Link>
      )}
      </div>
    </div>
  );
}
