import React from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, Film, Tv, Tag, CreditCard, Users, UserCheck, FileText, MessageSquare, Smartphone, Settings, Shield, X, ArrowLeft, Globe, Blocks } from 'lucide-react';
import BrandText from '../common/BrandText';

export default function AdminSidebar({
  settings,
  user: _user,
  isMobileSidebarOpen,
  setIsMobileSidebarOpen,
  activeTab
}) {
  const isSuper = _user?.isSuperAdmin === true || !_user?.permissions?.length || _user?.permissions?.includes('all');
  const hasPermission = (key) => {
    if (isSuper) return true;
    const perms = _user?.permissions || [];
    return (
      perms.includes(key) ||
      perms.includes('all') ||
      (key === 'mobile' && perms.includes('settings')) ||
      (key === 'settings' && perms.includes('mobile'))
    );
  };

  return (
      <aside
        className={`w-64 bg-cine-surface border-r border-cine-border flex flex-col fixed inset-y-0 left-0 z-40 transition-transform duration-300 ${
          isMobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-6 border-b border-cine-border flex items-center justify-between">
          <div>
            <Link to="/" className="flex items-center gap-2.5 text-xl font-black text-white">
              <img src="/logo-icon.svg" alt="Dramora" style={{ height: '32px', width: '32px' }} className="w-8 h-8 rounded-lg glow-sapphire" />
              <BrandText name={settings?.siteName || 'Dramora'} />
            </Link>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-bold text-amber-400 uppercase tracking-wider">
              <Shield className="w-3 h-3" />
              <span>{_user?.isSuperAdmin ? 'Super Admin CMS' : (_user?.adminTitle || 'Admin CMS')}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg bg-white/5 text-cine-muted hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="p-4 flex-1 space-y-1 text-xs md:text-sm font-semibold overflow-y-auto">
          <Link
            to="/admin/overview"
            onClick={() => setIsMobileSidebarOpen(false)}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
              activeTab === 'overview' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" /> Overview Stats
          </Link>

          {hasPermission('movies') && (
            <Link
              to="/admin/movies"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'movies' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Film className="w-4 h-4" /> Movies Catalog
            </Link>
          )}

          {hasPermission('series') && (
            <Link
              to="/admin/series"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'series' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Tv className="w-4 h-4" /> TV Shows & Series
            </Link>
          )}

          {hasPermission('series') && (
            <Link
              to="/admin/short-dramas"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'short-dramas' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3"><Smartphone className="w-4 h-4" /> <span>Short Dramas</span></div>{settings?.isShortDramasEnabled === false && (<span className="text-[10px] bg-amber-500/20 text-amber-400 font-black px-1.5 py-0.5 rounded border border-amber-500/30 uppercase">Off</span>)}
            </Link>
          )}

          {(hasPermission('actors') || hasPermission('movies') || hasPermission('series')) && (
            <Link
              to="/admin/actors"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'actors' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <UserCheck className="w-4 h-4" /> Cast & Actors
            </Link>
          )}


          {hasPermission('genres') && (
            <Link
              to="/admin/genres"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'genres' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Tag className="w-4 h-4" /> Genres & Categories
            </Link>
          )}

          {hasPermission('languages') && (
            <Link
              to="/admin/languages"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'languages' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Globe className="w-4 h-4" /> Languages
            </Link>
          )}

          

          {hasPermission('plans') && (
            <Link
              to="/admin/plans"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'plans' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <CreditCard className="w-4 h-4" /> VIP Plans & Pricing
            </Link>
          )}

          {hasPermission('users') && (
            <Link
              to="/admin/users"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'users' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" /> User Accounts
            </Link>
          )}

          {hasPermission('reviews') && (
            <Link
              to="/admin/reviews"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'reviews' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <MessageSquare className="w-4 h-4" /> Community Reviews
            </Link>
          )}

          {hasPermission('settings') && (
            <Link
              to="/admin/mobile"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'mobile' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Smartphone className="w-4 h-4" /> Mobile App & API
            </Link>
          )}

          {hasPermission('pages') && (
            <Link
              to="/admin/pages"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'pages' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <FileText className="w-4 h-4" /> Custom Pages
            </Link>
          )}

          {hasPermission('settings') && (
            <Link
              to="/admin/plugins"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'plugins' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Blocks className="w-4 h-4" /> Plugins & Security
            </Link>
          )}

          {hasPermission('settings') && (
            <Link
              to="/admin/settings/general"
              onClick={() => setIsMobileSidebarOpen(false)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                activeTab === 'settings' ? 'bg-cine-red text-white shadow-md glow-sapphire' : 'text-cine-muted hover:bg-white/5 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" /> System Settings
            </Link>
          )}
        </nav>

        <div className="p-4 border-t border-cine-border">
          <Link
            to="/"
            className="flex items-center justify-center gap-2 w-full bg-white/5 hover:bg-white/10 text-white text-xs font-semibold py-2.5 rounded-xl border border-cine-border transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Website
          </Link>
        </div>
      </aside>
  );
}
