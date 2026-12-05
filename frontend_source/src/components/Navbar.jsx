import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Play,
  Search,
  Smartphone,
  ShieldCheck,
  LogOut,
  User as UserIcon,
  Film,
  Crown,
  Menu,
  X,
  Bookmark,
  Compass,
  Tv,
  Star,
  ArrowRight,
  Loader2,
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from '../context/LanguageContext';
import { api, getInitialSettings } from '../services/api';
import BrandText from './common/BrandText';

export default function Navbar({ onSearch, onOpenPlans, settings }) {
  const effectiveSettings = settings || getInitialSettings();
  const isShortDramasEnabled = effectiveSettings ? effectiveSettings.isShortDramasEnabled !== false : false;
  const isVipBadgeEnabled = effectiveSettings ? effectiveSettings.isVipHeaderBadgeEnabled !== false : true;
  const { user, isAdmin, logout, activeProfile, setActiveProfile } = useAuth();
  const { t, currentLang, activeLanguage, languages, setLanguage } = useTranslation();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [liveSearchResults, setLiveSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchPopover, setShowSearchPopover] = useState(false);
  const searchTimeout = useRef(null);
  const searchRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close search popover on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchPopover(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setDropdownOpen(false);
    setShowSearchPopover(false);
  }, [location.pathname]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (onSearch) onSearch(val);

    if (val.trim().length >= 2) {
      setShowSearchPopover(true);
      setIsSearching(true);
      clearTimeout(searchTimeout.current);
      searchTimeout.current = setTimeout(async () => {
        try {
          const [mRes, sRes] = await Promise.all([
            api.getMovies(`search=${encodeURIComponent(val)}&limit=4`),
            api.getSeries(`search=${encodeURIComponent(val)}&limit=4`),
          ]);
          const combined = [
            ...(mRes.data || []).map((m) => ({ ...m, mediaType: 'movie' })),
            ...(sRes.data || []).map((s) => ({ ...s, mediaType: 'series' })),
          ];
          setLiveSearchResults(combined.slice(0, 5));
        } catch (_) {
          setLiveSearchResults([]);
        } finally {
          setIsSearching(false);
        }
      }, 250);
    } else {
      setShowSearchPopover(false);
      setLiveSearchResults([]);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <>
      <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 px-3 sm:px-4 md:px-12 py-2.5 md:py-4 flex items-center justify-between ${
        scrolled || isMobileMenuOpen
          ? 'bg-cine-dark/95 backdrop-blur-md border-b border-cine-border shadow-2xl py-2.5 md:py-3'
          : 'bg-gradient-to-b from-cine-dark/90 via-cine-dark/40 to-transparent'
      }`}>
        <div className="flex items-center gap-3 sm:gap-6 md:gap-8 min-w-0">
          <Link to="/" className="flex items-center gap-1.5 sm:gap-2 text-lg sm:text-xl md:text-2xl font-black tracking-tight text-white group shrink-0">
            {effectiveSettings?.logoUrl ? (
              <img src={effectiveSettings.logoUrl} alt={effectiveSettings.siteName || 'Dramora'} style={{ maxHeight: '36px', maxWidth: '180px', objectFit: 'contain' }} className="h-7 sm:h-8 md:h-9 max-w-[140px] sm:max-w-[180px] object-contain" />
            ) : (
              <>
                <img src="/logo-icon.svg" alt="Logo" style={{ height: '32px', width: '32px', objectFit: 'contain' }} className="w-7 h-7 sm:w-8 sm:h-8 md:w-9 md:h-9 rounded-xl glow-sapphire group-hover:scale-105 transition-transform shrink-0" />
                <BrandText name={effectiveSettings?.siteName || 'Dramora'} />
              </>
            )}
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link to="/" className={`transition-colors hover:text-white ${isActive('/') ? 'text-white font-bold border-b-2 border-cine-red pb-1' : 'text-cine-muted'}`}>
              Home
            </Link>
            <Link to="/browse" className={`transition-colors hover:text-white ${isActive('/browse') ? 'text-white font-bold border-b-2 border-cine-red pb-1' : 'text-cine-muted'}`}>
              Browse Catalog
            </Link>
            <Link to="/movies" className={`transition-colors hover:text-white ${isActive('/movies') ? 'text-white font-bold border-b-2 border-cine-red pb-1' : 'text-cine-muted'}`}>
              Movies
            </Link>
            {isShortDramasEnabled && (
              <Link to="/shorts" className={`transition-colors hover:text-white ${isActive('/shorts') ? 'text-white font-bold border-b-2 border-cine-red pb-1' : 'text-cine-muted'}`}>
                Shorts
              </Link>
            )}
            <Link to="/series" className={`transition-colors hover:text-white ${isActive('/series') ? 'text-white font-bold border-b-2 border-cine-red pb-1' : 'text-cine-muted'}`}>
              TV Shows
            </Link>
            <Link to="/watchlist" className={`transition-colors hover:text-white ${isActive('/watchlist') ? 'text-white font-bold border-b-2 border-cine-red pb-1' : 'text-cine-muted'}`}>
              My Watchlist
            </Link>
            {isVipBadgeEnabled && (
              <button
                onClick={() => onOpenPlans && onOpenPlans()}
                className="flex items-center gap-1.5 text-amber-400 font-bold hover:text-amber-300 transition-colors cursor-pointer bg-amber-400/10 px-2.5 py-1 rounded-full border border-amber-400/20 text-xs"
              >
                <Crown className="w-3.5 h-3.5 fill-current" />
                <span>{t("vipPlans", "VIP Plans")}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 md:gap-4 shrink-0">
          {/* Search Input & Live Results Popover */}
          <div ref={searchRef} className="relative flex items-center">
            <Search className="w-3.5 h-3.5 md:w-4 md:h-4 text-cine-muted absolute left-2.5 sm:left-3 pointer-events-none" />
            <input
              type="text"
              placeholder={t("searchPlaceholder", "Search...")}
              value={searchTerm}
              onChange={handleSearchChange}
              onFocus={() => {
                if (searchTerm.trim().length >= 2) setShowSearchPopover(true);
              }}
              className="w-24 sm:w-36 md:w-60 focus:w-32 sm:focus:w-48 md:focus:w-72 transition-all bg-white/5 border border-cine-border focus:border-cine-red focus:bg-white/10 rounded-full pl-7 sm:pl-9 pr-2 sm:pr-3 py-1 sm:py-1.5 text-xs md:text-sm text-white outline-none focus:ring-1 focus:ring-cine-red"
            />

            {/* Live Search Floating Popover */}
            {showSearchPopover && searchTerm.trim().length >= 2 && (
              <div className="absolute top-10 md:top-11 right-0 md:left-0 w-72 sm:w-80 bg-cine-surface/95 backdrop-blur-xl border border-cine-border rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between px-2 py-1 border-b border-cine-border/50 text-[11px] font-bold text-cine-muted">
                  <span>Quick Results</span>
                  {isSearching && <Loader2 className="w-3 h-3 animate-spin text-cine-red" />}
                </div>

                <div className="space-y-1 mt-1 max-h-72 overflow-y-auto">
                  {liveSearchResults.length === 0 && !isSearching ? (
                    <div className="p-3 text-center text-xs text-cine-muted">
                      No titles found for "{searchTerm}"
                    </div>
                  ) : (
                    liveSearchResults.map((res) => (
                      <div
                        key={res._id}
                        onClick={() => {
                          setShowSearchPopover(false);
                          navigate(`/${res.mediaType === 'series' ? 'series' : 'movie'}/${res.slug || res._id}`);
                        }}
                        className="group flex items-center gap-3 p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <img
                          src={res.posterUrl}
                          alt={res.title}
                          className="w-10 h-14 object-cover rounded-lg flex-shrink-0 border border-white/10"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-white truncate group-hover:text-cine-red transition-colors">
                            {res.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 text-[10px] text-cine-muted">
                            <span className="bg-white/10 text-white font-bold px-1.5 py-0.5 rounded text-[9px] uppercase">
                              {res.mediaType}
                            </span>
                            <span>{res.releaseYear || 2024}</span>
                            <span className="flex items-center text-amber-400 font-bold">
                              ★ {res.rating ? Number(res.rating).toFixed(1) : '8.0'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-cine-border/50 pt-1 mt-1">
                  <button
                    onClick={() => {
                      setShowSearchPopover(false);
                      navigate(`/browse?search=${encodeURIComponent(searchTerm)}`);
                    }}
                    className="w-full py-1.5 px-3 text-center text-xs font-bold text-cine-red hover:bg-cine-red/10 rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>View all results in Catalog</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          
          {/* Dynamic Language Selector with SVG Flags */}
          <div className="relative shrink-0">
            <button
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="flex items-center gap-1.5 p-1 sm:p-1.5 px-2 bg-white/5 hover:bg-white/10 border border-cine-border rounded-xl text-xs font-bold text-white transition-colors cursor-pointer shrink-0"
              title="Change Language"
            >
              <div className="w-5 h-3.5 rounded overflow-hidden border border-white/20 bg-black/40 shadow-sm flex items-center justify-center shrink-0">
                <img
                  src={activeLanguage?.flag || '/uploads/images/flags/us.svg'}
                  alt={activeLanguage?.name || 'Flag'}
                  className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.src = '/uploads/images/flags/us.svg'; }}
                />
              </div>
              <span className="hidden sm:inline uppercase text-[11px] font-mono">{activeLanguage?.code || 'EN'}</span>
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-cine-surface border border-cine-border rounded-xl shadow-2xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 max-h-72 overflow-y-auto">
                <div className="px-2.5 py-1.5 border-b border-cine-border/50 text-[10px] font-black text-cine-muted uppercase tracking-wider">
                  {t('selectLanguage', 'Select Language')}
                </div>
                {languages.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setLanguage(l.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                      currentLang === l.code
                        ? 'bg-cine-red/20 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <div className="w-5 h-3.5 rounded overflow-hidden border border-white/20 shrink-0 flex items-center justify-center">
                      <img src={l.flag || '/uploads/images/flags/us.svg'} alt={l.name} className="w-full h-full object-cover" />
                    </div>
                    <span className="truncate">{l.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* User Profile / Auth */}
          {user ? (
            <div className="relative shrink-0">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1.5 sm:gap-2 bg-white/5 hover:bg-white/10 border border-cine-border rounded-full p-1 pr-1.5 sm:pr-3 transition-colors cursor-pointer shrink-0"
              >
                <img
                  src={activeProfile?.avatar || user.avatar || "/uploads/images/avatars/avatar-1.svg"}
                  alt={activeProfile?.name || user.name}
                  className="w-6 h-6 md:w-7 md:h-7 rounded-full object-cover shrink-0 ring-1 ring-cine-red/50"
                />
                <span className="hidden sm:inline text-xs font-semibold text-white max-w-[80px] truncate">{activeProfile?.name || user.name}</span>
                {isAdmin && (
                  <span className="bg-gradient-to-r from-amber-400 to-yellow-500 text-black text-[8px] md:text-[9px] font-black uppercase px-1.5 py-0.5 rounded shadow shrink-0">
                    Admin
                  </span>
                )}
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-cine-surface border border-cine-border rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-2.5 border-b border-cine-border/50 flex items-center gap-3">
                    <img
                      src={activeProfile?.avatar || user.avatar || "/uploads/images/avatars/avatar-1.svg"}
                      alt={activeProfile?.name || user.name}
                      className="w-9 h-9 rounded-full object-cover border border-white/20 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">{activeProfile?.name || user.name}</p>
                      <p className="text-[11px] text-cine-muted truncate">{user.email}</p>
                    </div>
                  </div>

                  <div className="py-1 border-b border-cine-border/40">
                    <Link
                      to="/profiles"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/5 transition-colors group"
                    >
                      <div className="flex items-center gap-2.5">
                        <Users className="w-4 h-4 text-cine-red" />
                        <span>Switch / Manage Profiles</span>
                      </div>
                      <span className="text-[10px] text-cine-muted group-hover:text-white bg-white/10 px-1.5 py-0.5 rounded font-bold">
                        {user.profiles?.length || 1}
                      </span>
                    </Link>
                  </div>

                  <Link
                    to="/profile"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/5 transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-cine-red" />
                    My Account & Profile
                  </Link>

                  {isAdmin && (
                    <Link
                      to="/admin/overview"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-amber-400 hover:bg-white/5 transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 text-amber-400" />
                      Admin Dashboard
                    </Link>
                  )}

                  <button
                    onClick={() => {
                      logout();
                      setDropdownOpen(false);
                      navigate('/');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="bg-gradient-to-r from-cine-red to-red-700 hover:from-red-600 hover:to-red-800 text-white font-semibold text-xs px-3.5 md:px-5 py-1.5 md:py-2 rounded-full shadow-lg glow-sapphire hover:scale-105 transition-all"
            >
              Sign In
            </Link>
          )}

          {/* Mobile Menu Hamburger Toggle Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-cine-border text-white transition-colors cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile Slide-Down Navigation Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-16 z-40 bg-cine-dark/98 backdrop-blur-2xl border-b border-cine-border p-5 shadow-2xl space-y-3 animate-in fade-in slide-in-from-top-4">
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <Link
              to="/"
              className={`flex items-center gap-2.5 p-3 rounded-xl transition-all ${
                isActive('/') ? 'bg-cine-red text-white glow-sapphire font-black' : 'bg-white/5 text-cine-muted hover:text-white'
              }`}
            >
              <Film className="w-4 h-4" /> Home
            </Link>

            <Link
              to="/browse"
              className={`flex items-center gap-2.5 p-3 rounded-xl transition-all ${
                isActive('/browse') ? 'bg-cine-red text-white glow-sapphire font-black' : 'bg-white/5 text-cine-muted hover:text-white'
              }`}
            >
              <Compass className="w-4 h-4" /> Browse Catalog
            </Link>

            <Link
              to="/movies"
              className={`flex items-center gap-2.5 p-3 rounded-xl transition-all ${
                isActive('/movies') ? 'bg-cine-red text-white glow-sapphire font-black' : 'bg-white/5 text-cine-muted hover:text-white'
              }`}
            >
              <Film className="w-4 h-4" /> Movies
            </Link>

            {isShortDramasEnabled && (
              <Link
                to="/shorts"
                className={`flex items-center gap-2.5 p-3 rounded-xl transition-all ${
                  isActive('/shorts') ? 'bg-cine-red text-white glow-sapphire font-black' : 'bg-white/5 text-cine-muted hover:text-white'
                }`}
              >
                <Smartphone className="w-4 h-4" /> Short Dramas
              </Link>
            )}

            <Link
              to="/series"
              className={`flex items-center gap-2.5 p-3 rounded-xl transition-all ${
                isActive('/series') ? 'bg-cine-red text-white glow-sapphire font-black' : 'bg-white/5 text-cine-muted hover:text-white'
              }`}
            >
              <Tv className="w-4 h-4" /> TV Shows
            </Link>

            <Link
              to="/watchlist"
              className={`flex items-center gap-2.5 p-3 rounded-xl transition-all ${
                isActive('/watchlist') ? 'bg-cine-red text-white glow-sapphire font-black' : 'bg-white/5 text-cine-muted hover:text-white'
              }`}
            >
              <Bookmark className="w-4 h-4" /> My Watchlist
            </Link>

            {user && (
              <>
                <Link
                  to="/profiles"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl transition-all ${
                    isActive('/profiles') ? 'bg-cine-red text-white glow-sapphire font-black' : 'bg-white/5 text-cine-muted hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4 text-cine-red" /> Switch Profile
                </Link>

                <Link
                  to="/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl transition-all ${
                    isActive('/profile') ? 'bg-cine-red text-white glow-sapphire font-black' : 'bg-white/5 text-cine-muted hover:text-white'
                  }`}
                >
                  <UserIcon className="w-4 h-4 text-cine-red" /> My Profile & Account
                </Link>
              </>
            )}
          </div>

          <div className="pt-2 border-t border-cine-border/60 flex items-center justify-between gap-3">
            {isVipBadgeEnabled && (
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (onOpenPlans) onOpenPlans();
                }}
                className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-400/40 text-amber-300 font-bold text-xs py-2.5 rounded-xl cursor-pointer"
              >
                <Crown className="w-4 h-4 fill-current" /> VIP Membership Plans
              </button>
            )}

            {isAdmin && (
              <Link
                to="/admin/overview"
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-amber-400 font-bold text-xs py-2.5 px-4 rounded-xl border border-cine-border"
              >
                <ShieldCheck className="w-4 h-4" /> Admin
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
